"use strict";
/**
 * Envío de correos por SMTP (F08 · T08.2.1).
 *
 * Se configura con variables de entorno (.env):
 *   SMTP_HOST, SMTP_PORT (587 por defecto), SMTP_USER, SMTP_PASS,
 *   SMTP_SECURE ("true" para el puerto 465) y CORREO_REMITENTE (opcional,
 *   ej. "LeftTools <no-responder@tudominio.com>").
 *
 * Si falta alguna, el correo simplemente NO se envía (se avisa en la consola)
 * y la aplicación sigue funcionando. Enviar nunca lanza errores: devuelve
 * { enviado, motivo }. Se puede probar sin servidor pasando `crearTransporte`.
 */
function crearCorreo(env = process.env, { crearTransporte } = {}) {
  const host = env.SMTP_HOST;
  const usuario = env.SMTP_USER;
  const clave = env.SMTP_PASS;
  const configurado = Boolean(host && usuario && clave);
  const puerto = Number(env.SMTP_PORT || 587);
  const seguro = String(env.SMTP_SECURE || "").toLowerCase() === "true" || puerto === 465;
  const remitente = env.CORREO_REMITENTE || `LeftTools <${usuario}>`;

  let transporte = null;
  const obtenerTransporte = () => {
    if (!transporte) {
      const fabrica = crearTransporte ?? ((opciones) => require("nodemailer").createTransport(opciones));
      transporte = fabrica({
        host,
        port: puerto,
        secure: seguro,
        auth: { user: usuario, pass: clave },
        // Sin esperas largas: un servidor de correo caído no debe colgar la tienda.
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000
      });
    }
    return transporte;
  };

  async function enviar({ para, asunto, html, texto }) {
    if (!configurado) {
      console.warn("[correo] SMTP sin configurar: no se envió «%s».", asunto);
      return { enviado: false, motivo: "no_configurado" };
    }
    try {
      const info = await obtenerTransporte().sendMail({ from: remitente, to: para, subject: asunto, html, text: texto });
      return { enviado: true, id: info?.messageId ?? null };
    } catch (err) {
      console.error("[correo] No se pudo enviar «%s»: %s", asunto, err.message);
      return { enviado: false, motivo: "error" };
    }
  }

  return { configurado, remitente, enviar };
}

module.exports = { crearCorreo };
