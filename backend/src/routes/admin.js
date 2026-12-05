"use strict";
/**
 * Panel de administración (F04). Todas las rutas exigen un administrador.
 *   HU04.1 / HU04.2  /api/admin/productos
 *   HU04.3           /api/admin/categorias
 *   HU04.4           /api/admin/tiendas
 *   HU04.5           PATCH /api/admin/productos/:id/disponibilidad
 * Respuestas: { datos, mensaje } o { error, campos } (igual que el servicio de cuentas).
 */
const express = require("express");
const db = require("../db");
const { requiereAdmin } = require("../auth");
const v = require("../validaciones");
const { crearCorreo } = require("../correo");
const { crearAlertas } = require("../alertas");

const router = express.Router();
router.use(requiereAdmin);

// F08: alertas por correo de nuevos productos (solo a quienes las activaron en su perfil).
const alertas = crearAlertas({ db, correo: crearCorreo(), urlTienda: process.env.FRONTEND_URL || "http://localhost:5173" });

/** Error esperado: se responde con su código y mensaje. */
class ErrorNegocio extends Error {
  constructor(status, mensaje, campos = {}) {
    super(mensaje);
    this.status = status;
    this.campos = campos;
  }
}

const noEncontrado = (res, que) => res.status(404).json({ error: `${que} no encontrado.` });

function responderError(res, err, contexto) {
  if (err instanceof ErrorNegocio) {
    return res.status(err.status).json({ error: err.message, campos: err.campos });
  }
  console.error(`Error en ${contexto}:`, err.message);
  res.status(500).json({ error: "Error del servidor." });
}

/** Ejecuta `fn(client)` dentro de una transacción (todo o nada). */
async function transaccion(fn) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const resultado = await fn(client);
    await client.query("COMMIT");
    return resultado;
  } catch (err) {
    try { await client.query("ROLLBACK"); } catch { /* la conexión ya se perdió */ }
    throw err;
  } finally {
    client.release();
  }
}

const idOError = (req, res, que) => {
  const id = v.idDeRuta(req.params.id);
  if (id === null) noEncontrado(res, que);
  return id;
};

const hayErrores = (res, errores) => {
  if (Object.keys(errores).length === 0) return false;
  res.status(400).json({ error: v.primerMensaje(errores), campos: errores });
  return true;
};

/* ==================================================================== */
/* Relaciones                                                           */
/* ==================================================================== */

async function guardarEtiquetas(client, idProducto, nombres) {
  await client.query("DELETE FROM producto_etiqueta WHERE id_producto = $1", [idProducto]);
  for (const nombre of nombres) {
    const { rows: existe } = await client.query(
      "SELECT id_etiqueta FROM etiquetas WHERE lower(nombre) = lower($1) LIMIT 1",
      [nombre]
    );
    let idEtiqueta = existe[0]?.id_etiqueta;
    if (idEtiqueta === undefined) {
      const { rows } = await client.query(
        "INSERT INTO etiquetas (nombre) VALUES ($1) RETURNING id_etiqueta",
        [nombre]
      );
      idEtiqueta = rows[0].id_etiqueta;
    }
    await client.query(
      "INSERT INTO producto_etiqueta (id_producto, id_etiqueta) VALUES ($1, $2)",
      [idProducto, idEtiqueta]
    );
  }
}

/** Reemplaza las tiendas de un producto. `lista`: [{ id, disponible }] (id = id_tienda). */
async function guardarTiendasDeProducto(client, idProducto, lista) {
  const ids = lista.map((r) => r.id);
  if (ids.length > 0) {
    const { rows } = await client.query(
      "SELECT id_tienda FROM tiendas WHERE id_tienda = ANY($1::int[])",
      [ids]
    );
    if (rows.length !== ids.length) {
      throw new ErrorNegocio(400, "Alguna de las tiendas elegidas ya no existe.", {
        tiendas: "Alguna de las tiendas elegidas ya no existe."
      });
    }
  }
  await client.query("DELETE FROM producto_tienda WHERE id_producto = $1", [idProducto]);
  if (ids.length > 0) {
    await client.query(
      `INSERT INTO producto_tienda (id_producto, id_tienda, disponible)
       SELECT $1, t.id, t.d FROM unnest($2::int[], $3::boolean[]) AS t(id, d)`,
      [idProducto, ids, lista.map((r) => r.disponible)]
    );
  }
}

/** Reemplaza los productos de una tienda. `lista`: [{ id, disponible }] (id = id_producto). */
async function guardarProductosDeTienda(client, idTienda, lista) {
  const ids = lista.map((r) => r.id);
  if (ids.length > 0) {
    const { rows } = await client.query(
      "SELECT id_producto FROM productos WHERE id_producto = ANY($1::int[])",
      [ids]
    );
    if (rows.length !== ids.length) {
      throw new ErrorNegocio(400, "Alguno de los productos elegidos ya no existe.", {
        productos: "Alguno de los productos elegidos ya no existe."
      });
    }
  }
  await client.query("DELETE FROM producto_tienda WHERE id_tienda = $1", [idTienda]);
  if (ids.length > 0) {
    await client.query(
      `INSERT INTO producto_tienda (id_producto, id_tienda, disponible)
       SELECT t.id, $1, t.d FROM unnest($2::int[], $3::boolean[]) AS t(id, d)`,
      [idTienda, ids, lista.map((r) => r.disponible)]
    );
  }
}

async function categoriaExiste(client, id) {
  const { rows } = await client.query("SELECT 1 FROM categorias WHERE id_categoria = $1", [id]);
  return rows.length > 0;
}

/* ==================================================================== */
/* PRODUCTOS (HU04.1, HU04.2, HU04.5)                                   */
/* ==================================================================== */

const SELECT_PRODUCTO = `
  SELECT p.id_producto, p.id_categoria, c.nombre AS categoria,
         p.nombre, p.descripcion, p.utilidad_zurdos, p.marca, p.precio, p.stock,
         p.imagen_url, p.es_zurdo, p.estado, p.fecha_creacion
  FROM productos AS p
  INNER JOIN categorias AS c ON c.id_categoria = p.id_categoria`;

// Lista de TODOS los productos (activos, agotados e inactivos), con su categoría.
router.get("/productos", async (_req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT p.id_producto, p.id_categoria, c.nombre AS categoria, c.activa AS categoria_activa,
              p.nombre, p.marca, p.precio, p.stock, p.imagen_url, p.estado,
              (SELECT COUNT(*)::int FROM producto_tienda AS pt WHERE pt.id_producto = p.id_producto) AS total_tiendas
       FROM productos AS p
       INNER JOIN categorias AS c ON c.id_categoria = p.id_categoria
       ORDER BY p.id_producto DESC`
    );
    res.json({ datos: rows });
  } catch (err) {
    responderError(res, err, "GET /admin/productos");
  }
});

// Un producto completo para el formulario de edición.
router.get("/productos/:id", async (req, res) => {
  const id = idOError(req, res, "Producto");
  if (id === null) return;
  try {
    const { rows } = await db.query(`${SELECT_PRODUCTO} WHERE p.id_producto = $1`, [id]);
    if (rows.length === 0) return noEncontrado(res, "Producto");

    const [etiquetas, tiendas] = await Promise.all([
      db.query(
        `SELECT e.nombre FROM producto_etiqueta AS pe
         INNER JOIN etiquetas AS e ON e.id_etiqueta = pe.id_etiqueta
         WHERE pe.id_producto = $1 ORDER BY e.nombre`,
        [id]
      ),
      db.query(
        "SELECT id_tienda, disponible FROM producto_tienda WHERE id_producto = $1 ORDER BY id_tienda",
        [id]
      )
    ]);

    res.json({
      datos: {
        ...rows[0],
        etiquetas: etiquetas.rows.map((f) => f.nombre),
        tiendas: tiendas.rows.map((f) => ({ id_tienda: f.id_tienda, disponible: Boolean(f.disponible) }))
      }
    });
  } catch (err) {
    responderError(res, err, "GET /admin/productos/:id");
  }
});

// HU04.1 · Registrar producto
router.post("/productos", async (req, res) => {
  const { valores, errores } = v.validarProducto(req.body);
  if (hayErrores(res, errores)) return;

  try {
    const id = await transaccion(async (client) => {
      if (!(await categoriaExiste(client, valores.id_categoria))) {
        throw new ErrorNegocio(400, "La categoría elegida no existe.", { id_categoria: "La categoría elegida no existe." });
      }
      const { rows } = await client.query(
        `INSERT INTO productos
           (id_categoria, nombre, descripcion, utilidad_zurdos, marca, precio, stock, imagen_url, es_zurdo, estado)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id_producto`,
        [valores.id_categoria, valores.nombre, valores.descripcion, valores.utilidad_zurdos, valores.marca,
         valores.precio, valores.stock, valores.imagen_url, valores.es_zurdo, valores.estado]
      );
      const nuevo = rows[0].id_producto;
      if (valores.etiquetas) await guardarEtiquetas(client, nuevo, valores.etiquetas);
      if (valores.tiendas) await guardarTiendasDeProducto(client, nuevo, valores.tiendas);
      return nuevo;
    });

    const { rows } = await db.query(`${SELECT_PRODUCTO} WHERE p.id_producto = $1`, [id]);
    res.status(201).json({ mensaje: "Producto registrado.", datos: rows[0] });

    // HU08.1: aviso a quienes activaron las alertas. Va aparte: no retrasa ni rompe el registro.
    alertas.notificarNuevoProducto(rows[0]).catch((err) => console.error("[alertas]", err.message));
  } catch (err) {
    responderError(res, err, "POST /admin/productos");
  }
});

// HU04.2 · Editar producto
router.put("/productos/:id", async (req, res) => {
  const id = idOError(req, res, "Producto");
  if (id === null) return;
  const { valores, errores } = v.validarProducto(req.body);
  if (hayErrores(res, errores)) return;

  try {
    const actualizado = await transaccion(async (client) => {
      if (!(await categoriaExiste(client, valores.id_categoria))) {
        throw new ErrorNegocio(400, "La categoría elegida no existe.", { id_categoria: "La categoría elegida no existe." });
      }
      const { rowCount } = await client.query(
        `UPDATE productos SET
           id_categoria = $1, nombre = $2, descripcion = $3, utilidad_zurdos = $4, marca = $5,
           precio = $6, stock = $7, imagen_url = $8, es_zurdo = $9, estado = $10
         WHERE id_producto = $11`,
        [valores.id_categoria, valores.nombre, valores.descripcion, valores.utilidad_zurdos, valores.marca,
         valores.precio, valores.stock, valores.imagen_url, valores.es_zurdo, valores.estado, id]
      );
      if (rowCount === 0) return false;
      if (valores.etiquetas) await guardarEtiquetas(client, id, valores.etiquetas);
      if (valores.tiendas) await guardarTiendasDeProducto(client, id, valores.tiendas);
      return true;
    });

    if (!actualizado) return noEncontrado(res, "Producto");
    const { rows } = await db.query(`${SELECT_PRODUCTO} WHERE p.id_producto = $1`, [id]);
    res.json({ mensaje: "Producto actualizado.", datos: rows[0] });
  } catch (err) {
    responderError(res, err, "PUT /admin/productos/:id");
  }
});

// HU04.5 · Precio, existencias y estado (solo los campos que lleguen)
router.patch("/productos/:id/disponibilidad", async (req, res) => {
  const id = idOError(req, res, "Producto");
  if (id === null) return;

  try {
    const resultado = await transaccion(async (client) => {
      const { rows: actual } = await client.query(
        "SELECT precio, stock, estado FROM productos WHERE id_producto = $1 FOR UPDATE",
        [id]
      );
      if (actual.length === 0) return null;

      const { valores, errores } = v.validarPrecioDisponibilidad(req.body, actual[0]);
      if (Object.keys(errores).length > 0) {
        throw new ErrorNegocio(400, v.primerMensaje(errores), errores);
      }

      const columnas = Object.keys(valores); // solo precio / stock / estado (lista blanca de validarPrecioDisponibilidad)
      const { rows } = await client.query(
        `UPDATE productos SET ${columnas.map((c, i) => `${c} = $${i + 1}`).join(", ")}
         WHERE id_producto = $${columnas.length + 1}
         RETURNING id_producto, precio, stock, estado`,
        [...columnas.map((c) => valores[c]), id]
      );
      return rows[0];
    });

    if (!resultado) return noEncontrado(res, "Producto");
    res.json({ mensaje: "Precio y disponibilidad actualizados.", datos: resultado });
  } catch (err) {
    responderError(res, err, "PATCH /admin/productos/:id/disponibilidad");
  }
});

// HU04.2 · Eliminar producto (sus etiquetas, fotos y tiendas se borran en cascada)
router.delete("/productos/:id", async (req, res) => {
  const id = idOError(req, res, "Producto");
  if (id === null) return;
  try {
    const { rowCount } = await db.query("DELETE FROM productos WHERE id_producto = $1", [id]);
    if (rowCount === 0) return noEncontrado(res, "Producto");
    res.json({ mensaje: "Producto eliminado." });
  } catch (err) {
    if (err && err.code === "23503") {
      return res.status(409).json({
        error: "Este producto está en uso y no se puede eliminar. Márcalo como inactivo para ocultarlo del catálogo."
      });
    }
    responderError(res, err, "DELETE /admin/productos/:id");
  }
});

/* ==================================================================== */
/* CATEGORÍAS (HU04.3)                                                  */
/* ==================================================================== */

const SELECT_CATEGORIA = `
  SELECT c.id_categoria, c.nombre, c.descripcion, c.activa,
         COUNT(p.id_producto)::int AS total_productos
  FROM categorias AS c
  LEFT JOIN productos AS p ON p.id_categoria = c.id_categoria`;
const GRUPO_CATEGORIA = "GROUP BY c.id_categoria, c.nombre, c.descripcion, c.activa";

router.get("/categorias", async (_req, res) => {
  try {
    const { rows } = await db.query(`${SELECT_CATEGORIA} ${GRUPO_CATEGORIA} ORDER BY c.nombre`);
    res.json({ datos: rows });
  } catch (err) {
    responderError(res, err, "GET /admin/categorias");
  }
});

const duplicadaCategoria = (res) =>
  res.status(409).json({
    error: "Ya existe una categoría con ese nombre.",
    campos: { nombre: "Ya existe una categoría con ese nombre." }
  });

router.post("/categorias", async (req, res) => {
  const { valores, errores } = v.validarCategoria(req.body);
  if (hayErrores(res, errores)) return;
  try {
    const { rows: igual } = await db.query("SELECT 1 FROM categorias WHERE lower(nombre) = lower($1)", [valores.nombre]);
    if (igual.length > 0) return duplicadaCategoria(res);

    const { rows } = await db.query(
      "INSERT INTO categorias (nombre, descripcion, activa) VALUES ($1, $2, $3) RETURNING id_categoria",
      [valores.nombre, valores.descripcion, valores.activa]
    );
    const { rows: fila } = await db.query(
      `${SELECT_CATEGORIA} WHERE c.id_categoria = $1 ${GRUPO_CATEGORIA}`,
      [rows[0].id_categoria]
    );
    res.status(201).json({ mensaje: "Categoría creada.", datos: fila[0] });
  } catch (err) {
    if (err && err.code === "23505") return duplicadaCategoria(res);
    responderError(res, err, "POST /admin/categorias");
  }
});

router.put("/categorias/:id", async (req, res) => {
  const id = idOError(req, res, "Categoría");
  if (id === null) return;
  const { valores, errores } = v.validarCategoria(req.body);
  if (hayErrores(res, errores)) return;
  try {
    const { rows: igual } = await db.query(
      "SELECT 1 FROM categorias WHERE lower(nombre) = lower($1) AND id_categoria <> $2",
      [valores.nombre, id]
    );
    if (igual.length > 0) return duplicadaCategoria(res);

    const { rowCount } = await db.query(
      "UPDATE categorias SET nombre = $1, descripcion = $2, activa = $3 WHERE id_categoria = $4",
      [valores.nombre, valores.descripcion, valores.activa, id]
    );
    if (rowCount === 0) return noEncontrado(res, "Categoría");

    const { rows: fila } = await db.query(`${SELECT_CATEGORIA} WHERE c.id_categoria = $1 ${GRUPO_CATEGORIA}`, [id]);
    res.json({ mensaje: "Categoría actualizada.", datos: fila[0] });
  } catch (err) {
    if (err && err.code === "23505") return duplicadaCategoria(res);
    responderError(res, err, "PUT /admin/categorias/:id");
  }
});

// T04.3.4 · Una categoría con productos NO se elimina: los productos quedarían sin categoría.
router.delete("/categorias/:id", async (req, res) => {
  const id = idOError(req, res, "Categoría");
  if (id === null) return;
  try {
    const { rows } = await db.query(
      "SELECT COUNT(*)::int AS total FROM productos WHERE id_categoria = $1",
      [id]
    );
    if (rows[0].total > 0) {
      const n = rows[0].total;
      return res.status(409).json({
        error: `No se puede eliminar: tiene ${n} producto${n === 1 ? "" : "s"}. Cámbialos a otra categoría o desactiva esta categoría.`
      });
    }
    const { rowCount } = await db.query("DELETE FROM categorias WHERE id_categoria = $1", [id]);
    if (rowCount === 0) return noEncontrado(res, "Categoría");
    res.json({ mensaje: "Categoría eliminada." });
  } catch (err) {
    if (err && err.code === "23503") {
      return res.status(409).json({ error: "La categoría todavía tiene productos y no se puede eliminar." });
    }
    responderError(res, err, "DELETE /admin/categorias/:id");
  }
});

/* ==================================================================== */
/* TIENDAS (HU04.4)                                                     */
/* ==================================================================== */

const CAMPOS_TIENDA = "t.id_tienda, t.nombre, t.direccion, t.ciudad, t.telefono, t.horario, t.latitud, t.longitud, t.activa";

router.get("/tiendas", async (_req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT ${CAMPOS_TIENDA},
              (SELECT COUNT(*)::int FROM producto_tienda AS pt WHERE pt.id_tienda = t.id_tienda) AS total_productos
       FROM tiendas AS t
       ORDER BY t.nombre`
    );
    res.json({ datos: rows });
  } catch (err) {
    responderError(res, err, "GET /admin/tiendas");
  }
});

router.get("/tiendas/:id", async (req, res) => {
  const id = idOError(req, res, "Tienda");
  if (id === null) return;
  try {
    const { rows } = await db.query(`SELECT ${CAMPOS_TIENDA} FROM tiendas AS t WHERE t.id_tienda = $1`, [id]);
    if (rows.length === 0) return noEncontrado(res, "Tienda");
    const { rows: productos } = await db.query(
      "SELECT id_producto, disponible FROM producto_tienda WHERE id_tienda = $1 ORDER BY id_producto",
      [id]
    );
    res.json({
      datos: {
        ...rows[0],
        productos: productos.map((f) => ({ id_producto: f.id_producto, disponible: Boolean(f.disponible) }))
      }
    });
  } catch (err) {
    responderError(res, err, "GET /admin/tiendas/:id");
  }
});

const COLUMNAS_TIENDA = ["nombre", "direccion", "ciudad", "telefono", "horario", "latitud", "longitud", "activa"];

router.post("/tiendas", async (req, res) => {
  const { valores, errores } = v.validarTienda(req.body);
  if (hayErrores(res, errores)) return;
  try {
    const id = await transaccion(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO tiendas (${COLUMNAS_TIENDA.join(", ")})
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id_tienda`,
        COLUMNAS_TIENDA.map((c) => valores[c])
      );
      if (valores.productos) await guardarProductosDeTienda(client, rows[0].id_tienda, valores.productos);
      return rows[0].id_tienda;
    });
    const { rows } = await db.query(`SELECT ${CAMPOS_TIENDA} FROM tiendas AS t WHERE t.id_tienda = $1`, [id]);
    res.status(201).json({ mensaje: "Tienda registrada.", datos: rows[0] });
  } catch (err) {
    responderError(res, err, "POST /admin/tiendas");
  }
});

router.put("/tiendas/:id", async (req, res) => {
  const id = idOError(req, res, "Tienda");
  if (id === null) return;
  const { valores, errores } = v.validarTienda(req.body);
  if (hayErrores(res, errores)) return;
  try {
    const existe = await transaccion(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE tiendas SET ${COLUMNAS_TIENDA.map((c, i) => `${c} = $${i + 1}`).join(", ")}
         WHERE id_tienda = $${COLUMNAS_TIENDA.length + 1}`,
        [...COLUMNAS_TIENDA.map((c) => valores[c]), id]
      );
      if (rowCount === 0) return false;
      if (valores.productos) await guardarProductosDeTienda(client, id, valores.productos);
      return true;
    });
    if (!existe) return noEncontrado(res, "Tienda");
    const { rows } = await db.query(`SELECT ${CAMPOS_TIENDA} FROM tiendas AS t WHERE t.id_tienda = $1`, [id]);
    res.json({ mensaje: "Tienda actualizada.", datos: rows[0] });
  } catch (err) {
    responderError(res, err, "PUT /admin/tiendas/:id");
  }
});

// Al eliminar una tienda se quitan también sus relaciones con productos (cascada).
router.delete("/tiendas/:id", async (req, res) => {
  const id = idOError(req, res, "Tienda");
  if (id === null) return;
  try {
    const { rowCount } = await db.query("DELETE FROM tiendas WHERE id_tienda = $1", [id]);
    if (rowCount === 0) return noEncontrado(res, "Tienda");
    res.json({ mensaje: "Tienda eliminada." });
  } catch (err) {
    if (err && err.code === "23503") {
      return res.status(409).json({ error: "Esta tienda está en uso y no se puede eliminar. Desactívala para ocultarla." });
    }
    responderError(res, err, "DELETE /admin/tiendas/:id");
  }
});

module.exports = router;
