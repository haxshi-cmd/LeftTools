"use strict";
/**
 * Pedidos (F08 · HU08.2 · T08.2.3): registra la compra en la base de datos y
 * manda el correo de confirmación.
 *
 *   POST /api/pedidos   (requiere sesión)
 *     { items: [{ id, cantidad }], envio: {...}, pago: { marca, tipo, ultimos4 } }
 *
 * El navegador solo manda QUÉ se compró y cuántos: nombres y precios se
 * toman SIEMPRE de la base de datos, así nadie puede cambiar el total desde
 * la consola. Los datos de la tarjeta nunca llegan aquí (solo marca, tipo y
 * últimos 4 dígitos). La tabla se crea con database/006_pedidos_y_alertas.sql.
 *
 * El correo se envía en segundo plano: la respuesta no espera al servidor de
 * correo, y si el envío falla el pedido ya quedó registrado.
 */
const crypto = require("crypto");
const { idProductoValido } = require("./favoritos");
const { plantillaPedido } = require("./plantillaPedido");

// Deben coincidir con frontend-react/src/utils/carrito.js
const MAX_POR_PRODUCTO = 10;
const ENVIO_GRATIS_DESDE = 499; // MXN
const COSTO_ENVIO = 59;         // MXN
const MAX_LINEAS = 50;

const MARCAS = ["Visa", "Mastercard", "American Express"];
const TIPOS = ["credito", "debito"];
const ESTADOS = [
  "Aguascalientes", "Baja California", "Baja California Sur", "Campeche", "Chiapas", "Chihuahua",
  "Ciudad de México", "Coahuila", "Colima", "Durango", "Estado de México", "Guanajuato", "Guerrero",
  "Hidalgo", "Jalisco", "Michoacán", "Morelos", "Nayarit", "Nuevo León", "Oaxaca", "Puebla",
  "Querétaro", "Quintana Roo", "San Luis Potosí", "Sinaloa", "Sonora", "Tabasco", "Tamaulipas",
  "Tlaxcala", "Veracruz", "Yucatán", "Zacatecas"
];

const sinControl = (v) => !/[\u0000-\u001f\u007f]/.test(v);

/** Texto limpio (espacios repetidos fuera) con largo entre min y max, o null. */
function texto(valor, min, max) {
  if (typeof valor !== "string") return null;
  const limpio = valor.trim().replace(/\s+/g, " ");
  return limpio.length >= min && limpio.length <= max && sinControl(limpio) ? limpio : null;
}

/** Valida el cuerpo de POST /api/pedidos. Devuelve { valores, errores }. */
function validarPedido(body) {
  const b = body && typeof body === "object" ? body : {};
  const errores = {};

  // --- productos ---
  const items = [];
  if (!Array.isArray(b.items) || b.items.length === 0) {
    errores.items = "Tu carrito está vacío.";
  } else if (b.items.length > MAX_LINEAS) {
    errores.items = `Máximo ${MAX_LINEAS} productos por pedido.`;
  } else {
    const vistos = new Set();
    for (const it of b.items) {
      const id = idProductoValido(it?.id);
      const cantidad = it?.cantidad;
      const mal =
        id === null || vistos.has(id) ||
        !Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_POR_PRODUCTO;
      if (mal) {
        errores.items = "Hay un producto no válido en tu carrito.";
        break;
      }
      vistos.add(id);
      items.push({ id, cantidad });
    }
  }

  // --- dirección de envío ---
  const s = b.envio && typeof b.envio === "object" ? b.envio : {};
  const envio = {
    nombre: texto(s.nombre, 3, 150),
    calle: texto(s.calle, 3, 150),
    colonia: texto(s.colonia, 2, 100),
    ciudad: texto(s.ciudad, 2, 100)
  };
  const telefono = typeof s.telefono === "string" ? s.telefono.replace(/\D/g, "") : "";
  envio.telefono = /^\d{10}$/.test(telefono) ? telefono : null;
  envio.cp = typeof s.cp === "string" && /^\d{5}$/.test(s.cp.trim()) ? s.cp.trim() : null;
  envio.estado = typeof s.estado === "string" && ESTADOS.includes(s.estado) ? s.estado : null;
  const mensajes = {
    nombre: "Escribe el nombre de quien recibe.", telefono: "Escribe un teléfono de 10 dígitos.",
    calle: "Escribe la calle y el número.", colonia: "Escribe la colonia.", cp: "El código postal tiene 5 dígitos.",
    ciudad: "Escribe la ciudad o municipio.", estado: "Elige el estado."
  };
  for (const campo of Object.keys(mensajes)) {
    if (envio[campo] === null) errores[`envio.${campo}`] = mensajes[campo];
  }

  // --- pago (solo lo mínimo del comprobante) ---
  const g = b.pago && typeof b.pago === "object" ? b.pago : {};
  const pago = {
    marca: MARCAS.includes(g.marca) ? g.marca : null,
    tipo: TIPOS.includes(g.tipo) ? g.tipo : null,
    ultimos4: typeof g.ultimos4 === "string" && /^\d{4}$/.test(g.ultimos4) ? g.ultimos4 : null
  };
  if (pago.marca === null || pago.tipo === null || pago.ultimos4 === null) errores.pago = "Los datos de pago no son válidos.";

  return { valores: { items, envio, pago }, errores };
}

/** Montos del pedido (en centavos para evitar errores de decimales). */
function calcularMontos(lineas) {
  const articulos = lineas.reduce((n, l) => n + l.cantidad, 0);
  const centavos = lineas.reduce((sum, l) => sum + Math.round(l.precio * 100) * l.cantidad, 0);
  const subtotal = centavos / 100;
  const envio = lineas.length === 0 || subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;
  return { articulos, subtotal, envio, total: (centavos + envio * 100) / 100 };
}

/** LT-AAMMDD-XXXXXX */
function numeroDePedido(ahora = new Date()) {
  const fecha = ahora.toISOString().slice(2, 10).replace(/-/g, "");
  return `LT-${fecha}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

const errorServidor = (res, err) => {
  console.error(err);
  res.status(500).json({ error: "Error del servidor." });
};

/**
 * @param db        Pool de pg (query y connect)
 * @param correo    módulo ./correo (configurado, enviar)
 * @param urlTienda dirección de la tienda para el botón del correo
 * @param demo      true mientras el pago sea de demostración (sin cobro real)
 */
function crearPedidos({ db, correo, urlTienda = "", demo = true }) {
  async function leerProductos(ids) {
    const { rows } = await db.query(
      "SELECT id_producto, nombre, precio, stock, estado FROM productos WHERE id_producto = ANY($1::int[])",
      [ids]
    );
    return new Map(rows.map((p) => [Number(p.id_producto), p]));
  }

  /** Guarda el pedido y sus productos en una sola transacción. */
  async function guardar({ usuario, valores, lineas, montos }) {
    for (let intento = 1; intento <= 3; intento++) {
      const numero = numeroDePedido();
      const cliente = await db.connect();
      try {
        await cliente.query("BEGIN");
        const { rows } = await cliente.query(
          `INSERT INTO pedidos
             (numero, id_usuario, correo, nombre_envio, telefono, calle, colonia, cp, ciudad, estado_envio,
              subtotal, costo_envio, total, pago_marca, pago_tipo, pago_ultimos4)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
           RETURNING id_pedido, fecha_creacion`,
          [numero, usuario.id_usuario, usuario.correo, valores.envio.nombre, valores.envio.telefono,
           valores.envio.calle, valores.envio.colonia, valores.envio.cp, valores.envio.ciudad, valores.envio.estado,
           montos.subtotal, montos.envio, montos.total, valores.pago.marca, valores.pago.tipo, valores.pago.ultimos4]
        );
        for (const l of lineas) {
          await cliente.query(
            `INSERT INTO pedido_items (id_pedido, id_producto, nombre, precio_unitario, cantidad)
             VALUES ($1, $2, $3, $4, $5)`,
            [rows[0].id_pedido, l.id, l.nombre, l.precio, l.cantidad]
          );
        }
        await cliente.query("COMMIT");
        return { numero, idPedido: rows[0].id_pedido, fecha: rows[0].fecha_creacion };
      } catch (err) {
        await cliente.query("ROLLBACK").catch(() => {});
        if (err?.code === "23505" && intento < 3) continue; // número repetido (muy raro): se genera otro
        throw err;
      } finally {
        cliente.release();
      }
    }
    return null; // no se alcanza
  }

  /** Manda el correo sin hacer esperar la respuesta; nunca lanza errores. */
  function enviarConfirmacion({ usuario, pedido, idPedido }) {
    setImmediate(async () => {
      try {
        const { asunto, html, texto: cuerpo } = plantillaPedido({ pedido, cliente: usuario.nombre, urlTienda, demo });
        const resultado = await correo.enviar({ para: usuario.correo, asunto, html, texto: cuerpo });
        if (resultado.enviado) {
          await db.query("UPDATE pedidos SET correo_enviado_en = now() WHERE id_pedido = $1", [idPedido]);
        }
      } catch (err) {
        console.error("[pedidos] No se pudo enviar la confirmación del pedido %s: %s", pedido.numero, err.message);
      }
    });
  }

  async function crear(req, res) {
    const { valores, errores } = validarPedido(req.body);
    if (Object.keys(errores).length > 0) {
      return res.status(400).json({ error: Object.values(errores)[0], campos: errores });
    }

    try {
      // Nombres y precios salen de la base de datos, no del navegador.
      const productos = await leerProductos(valores.items.map((i) => i.id));
      const lineas = [];
      for (const { id, cantidad } of valores.items) {
        const p = productos.get(id);
        if (!p || p.estado !== "activo") {
          return res.status(409).json({
            error: p ? `«${p.nombre}» ya no está disponible. Quítalo de tu carrito para continuar.` : "Un producto de tu carrito ya no existe."
          });
        }
        if (Number(p.stock) < cantidad) {
          return res.status(409).json({ error: `No hay suficientes existencias de «${p.nombre}» (quedan ${Number(p.stock)}).` });
        }
        lineas.push({ id, nombre: p.nombre, precio: Number(p.precio), cantidad });
      }

      const montos = calcularMontos(lineas);
      const usuario = req.usuario;
      const { numero, idPedido, fecha } = await guardar({ usuario, valores, lineas, montos });

      const pedido = {
        numero,
        fecha: new Date(fecha).toISOString(),
        items: lineas,
        montos,
        envio: valores.envio,
        pago: valores.pago
      };

      if (correo.configurado) enviarConfirmacion({ usuario, pedido, idPedido });
      res.status(201).json({ pedido, correo: { para: usuario.correo, programado: correo.configurado } });
    } catch (err) {
      errorServidor(res, err);
    }
  }

  return { crear };
}

module.exports = {
  crearPedidos, validarPedido, calcularMontos, numeroDePedido,
  MAX_POR_PRODUCTO, ENVIO_GRATIS_DESDE, COSTO_ENVIO, ESTADOS, MARCAS
};
