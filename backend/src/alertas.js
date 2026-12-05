"use strict";
/**
 * Alertas de nuevos productos (F08 · HU08.1).
 *
 * Cuando el administrador registra un producto ACTIVO, se manda un correo a
 * las cuentas que activaron "Alertas de nuevos productos" en su perfil
 * (usuarios.alertas_nuevos_productos = TRUE). Quien las tiene desactivadas
 * NUNCA recibe el correo: la preferencia se respeta en la propia consulta.
 */
const { plantillaNuevoProducto } = require("./plantillaNuevoProducto");

const MAX_DESTINATARIOS = 200; // tope por producto, para no saturar el servidor de correo

function crearAlertas({ db, correo, urlTienda = "" }) {
  /** Devuelve { destinatarios, enviados }. Nunca lanza por un correo que falle. */
  async function notificarNuevoProducto(producto) {
    if (!producto || producto.estado !== "activo") return { destinatarios: 0, enviados: 0 };
    if (!correo.configurado) {
      console.warn("[alertas] SMTP sin configurar: no se avisó del producto «%s».", producto.nombre);
      return { destinatarios: 0, enviados: 0 };
    }

    const { rows } = await db.query(
      `SELECT nombre, correo
         FROM usuarios
        WHERE alertas_nuevos_productos = TRUE AND correo IS NOT NULL
        ORDER BY id_usuario
        LIMIT $1`,
      [MAX_DESTINATARIOS]
    );

    let enviados = 0;
    for (const persona of rows) {
      const { asunto, html, texto } = plantillaNuevoProducto({ producto, cliente: persona.nombre, urlTienda });
      const resultado = await correo.enviar({ para: persona.correo, asunto, html, texto });
      if (resultado.enviado) enviados += 1;
    }
    return { destinatarios: rows.length, enviados };
  }

  return { notificarNuevoProducto };
}

module.exports = { crearAlertas, MAX_DESTINATARIOS };
