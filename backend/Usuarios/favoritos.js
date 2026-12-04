"use strict";
/**
 * Favoritos de la cuenta (F09): guardar, consultar y quitar productos.
 *
 * Son funciones de Express (req, res) que se conectan en server.js detrás de
 * `requiereSesion`, así que siempre llegan con `req.usuario` ya verificado:
 * cada persona solo puede ver y cambiar SUS favoritos.
 *
 *   GET    /api/favoritos               -> { ids }   (del más antiguo al más reciente)
 *   PUT    /api/favoritos/:id           -> guarda el producto (201 si es nuevo, 200 si ya estaba)
 *   DELETE /api/favoritos/:id           -> lo quita (200 aunque ya no estuviera)
 *   POST   /api/favoritos/sincronizar   -> { ids } agrega varios (para pasar a la cuenta los
 *                                          favoritos que se guardaron antes solo en el navegador)
 *
 * La tabla se crea con database/005_favoritos.sql.
 */
const MAX_ID = 2147483647;   // el tope de un INTEGER en PostgreSQL
const MAX_SINCRONIZAR = 200; // productos por solicitud de sincronización

/** Devuelve el id como número entero positivo, o null si no es válido. */
function idProductoValido(valor) {
  if (typeof valor !== "number" && typeof valor !== "string") return null;
  const n = typeof valor === "number" ? valor : /^\d{1,10}$/.test(valor) ? Number(valor) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= MAX_ID ? n : null;
}

const errorServidor = (res, err) => {
  console.error(err);
  res.status(500).json({ error: "Error del servidor." });
};

/** @param db  conexión con método query(sql, parametros) (el Pool de pg) */
function crearFavoritos(db) {
  async function leerIds(idUsuario) {
    const { rows } = await db.query(
      "SELECT id_producto FROM favoritos WHERE id_usuario = $1 ORDER BY fecha_creacion, id_producto",
      [idUsuario]
    );
    return rows.map((fila) => Number(fila.id_producto));
  }

  async function listar(req, res) {
    try {
      res.set("Cache-Control", "no-store"); // es información de una sola persona
      res.json({ ids: await leerIds(req.usuario.id_usuario) });
    } catch (err) {
      errorServidor(res, err);
    }
  }

  async function agregar(req, res) {
    const id = idProductoValido(req.params.id);
    if (id === null) return res.status(400).json({ error: "Producto no válido." });

    try {
      const resultado = await db.query(
        `INSERT INTO favoritos (id_usuario, id_producto)
         VALUES ($1, $2)
         ON CONFLICT (id_usuario, id_producto) DO NOTHING`,
        [req.usuario.id_usuario, id]
      );
      // rowCount 0 = ya estaba guardado: no es un error, el resultado es el mismo.
      res.status(resultado.rowCount === 1 ? 201 : 200).json({ id_producto: id, favorito: true });
    } catch (err) {
      // 23503 = violación de llave foránea: ese producto no existe.
      if (err && err.code === "23503") return res.status(404).json({ error: "Ese producto no existe." });
      errorServidor(res, err);
    }
  }

  async function quitar(req, res) {
    const id = idProductoValido(req.params.id);
    if (id === null) return res.status(400).json({ error: "Producto no válido." });

    try {
      await db.query("DELETE FROM favoritos WHERE id_usuario = $1 AND id_producto = $2", [
        req.usuario.id_usuario,
        id
      ]);
      res.json({ id_producto: id, favorito: false });
    } catch (err) {
      errorServidor(res, err);
    }
  }

  async function sincronizar(req, res) {
    const ids = req.body?.ids;
    if (!Array.isArray(ids)) {
      return res.status(400).json({ error: "Envía la lista de productos en «ids»." });
    }
    if (ids.length > MAX_SINCRONIZAR) {
      return res.status(400).json({ error: `Máximo ${MAX_SINCRONIZAR} productos por solicitud.` });
    }

    // Se descartan ids no válidos y repetidos; los que no existen en el catálogo
    // simplemente no se agregan (el SELECT solo encuentra productos reales).
    const validos = [...new Set(ids.map(idProductoValido).filter((n) => n !== null))];

    try {
      if (validos.length > 0) {
        await db.query(
          `INSERT INTO favoritos (id_usuario, id_producto)
           SELECT $1::int, p.id_producto
             FROM productos AS p
            WHERE p.id_producto = ANY($2::int[])
           ON CONFLICT (id_usuario, id_producto) DO NOTHING`,
          [req.usuario.id_usuario, validos]
        );
      }
      res.set("Cache-Control", "no-store");
      res.json({ ids: await leerIds(req.usuario.id_usuario) });
    } catch (err) {
      errorServidor(res, err);
    }
  }

  return { listar, agregar, quitar, sincronizar };
}

module.exports = { crearFavoritos, idProductoValido, MAX_SINCRONIZAR };
