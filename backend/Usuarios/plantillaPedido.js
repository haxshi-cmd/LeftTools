"use strict";
/**
 * Correo de confirmación de compra (F08 · HU08.2 · T08.2.2).
 *
 * Devuelve { asunto, html, texto }. El HTML usa tablas y estilos "en línea"
 * porque es lo que entienden bien Gmail, Outlook y los celulares, y lleva
 * una versión en texto plano para los programas de correo que no muestran HTML.
 *
 * Todo lo que escribió la persona (nombre, dirección…) pasa por esc() para
 * que nunca se interprete como HTML.
 */
const esc = (valor) =>
  String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatoMoneda = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const dinero = (n) => formatoMoneda.format(Number(n) || 0);
const formatoFecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeStyle: "short", timeZone: "America/Cancun" });
const totalLinea = (precio, cantidad) => (Math.round(Number(precio) * 100) * cantidad) / 100;

// Colores de la tienda (versión clara, mejor para correo).
const C = {
  oscuro: "#1a1330", morado: "#6d3fd8", claro: "#a78bfa", texto: "#2b2540",
  suave: "#6b6485", fondo: "#f4f1fb", linea: "#e6e0f5", verde: "#166534", verdeFondo: "#e8f8ee", nota: "#fff7d6", notaTexto: "#854d0e"
};
const FUENTE = "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

const tipoTarjeta = (tipo) => (tipo === "debito" ? "débito" : "crédito");

function plantillaPedido({ pedido, cliente, urlTienda, demo = true }) {
  const primerNombre = String(cliente ?? "").trim().split(/\s+/)[0] || "";
  const saludo = primerNombre ? `¡Gracias por tu compra, ${primerNombre}!` : "¡Gracias por tu compra!";
  const asunto = `Confirmación de tu pedido ${pedido.numero} · LeftTools`;
  const preheader = `Pedido ${pedido.numero} por ${dinero(pedido.montos.total)}. Ya lo recibimos.`;
  const fecha = pedido.fecha ? formatoFecha.format(new Date(pedido.fecha)) : "";
  const envioTexto = pedido.montos.envio === 0 ? "Gratis" : dinero(pedido.montos.envio);
  const e = pedido.envio;
  const p = pedido.pago;
  const tienda = String(urlTienda || "").replace(/\/+$/, "");

  const filas = pedido.items
    .map(
      (i) => `
        <tr>
          <td style="padding:14px 0;border-bottom:1px solid ${C.linea};${FUENTE}font-size:15px;color:${C.texto};line-height:1.4;">
            <strong>${esc(i.nombre)}</strong><br>
            <span style="font-size:13px;color:${C.suave};">${i.cantidad} × ${dinero(i.precio)}</span>
          </td>
          <td align="right" valign="top" style="padding:14px 0 14px 12px;border-bottom:1px solid ${C.linea};${FUENTE}font-size:15px;font-weight:600;color:${C.texto};white-space:nowrap;">
            ${dinero(totalLinea(i.precio, i.cantidad))}
          </td>
        </tr>`
    )
    .join("");

  const filaMonto = (etiqueta, valor, fuerte = false) => `
        <tr>
          <td style="padding:${fuerte ? "12px" : "4px"} 0 ${fuerte ? "0" : "4px"};${FUENTE}font-size:${fuerte ? "18px" : "15px"};${fuerte ? "font-weight:700;" : ""}color:${fuerte ? C.texto : C.suave};">${etiqueta}</td>
          <td align="right" style="padding:${fuerte ? "12px" : "4px"} 0 ${fuerte ? "0" : "4px"};${FUENTE}font-size:${fuerte ? "18px" : "15px"};${fuerte ? "font-weight:700;" : ""}color:${C.texto};">${valor}</td>
        </tr>`;

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${esc(asunto)}</title>
  <style>
    @media only screen and (max-width: 520px) {
      .pad { padding: 22px 18px !important; }
      .col { display: block !important; width: 100% !important; padding: 0 0 18px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:${C.fondo};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.fondo};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

        <tr><td class="pad" style="background:${C.oscuro};padding:26px 36px;border-radius:14px 14px 0 0;">
          <span style="${FUENTE}font-size:26px;font-weight:800;letter-spacing:.5px;color:${C.claro};">LeftTools</span><br>
          <span style="${FUENTE}font-size:13px;color:#b8aedc;">Tu tienda para zurdos</span>
        </td></tr>

        <tr><td class="pad" style="background:#ffffff;padding:36px 36px 8px;" align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td align="center" valign="middle" width="60" height="60" style="width:60px;height:60px;border-radius:30px;background:${C.verdeFondo};color:${C.verde};${FUENTE}font-size:30px;font-weight:700;line-height:60px;">&#10003;</td>
          </tr></table>
          <h1 style="margin:18px 0 8px;${FUENTE}font-size:26px;line-height:1.25;color:${C.texto};">${esc(saludo)}</h1>
          <p style="margin:0;${FUENTE}font-size:16px;line-height:1.5;color:${C.suave};">Recibimos tu pedido. Aquí tienes el resumen de tu compra.</p>
        </td></tr>

        <tr><td class="pad" style="background:#ffffff;padding:24px 36px 8px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.fondo};border-radius:10px;">
            <tr><td style="padding:16px 20px;${FUENTE}">
              <span style="font-size:12px;letter-spacing:.8px;text-transform:uppercase;color:${C.suave};">Número de pedido</span><br>
              <span style="font-size:22px;font-weight:800;letter-spacing:.5px;color:${C.morado};">${esc(pedido.numero)}</span>
              ${fecha ? `<br><span style="font-size:13px;color:${C.suave};">${esc(fecha)}</span>` : ""}
            </td></tr>
          </table>
        </td></tr>

        <tr><td class="pad" style="background:#ffffff;padding:20px 36px 4px;">
          <h2 style="margin:0 0 4px;${FUENTE}font-size:17px;color:${C.texto};">Tu pedido</h2>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${filas}
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;">${filaMonto(
            `Subtotal (${pedido.montos.articulos} ${pedido.montos.articulos === 1 ? "artículo" : "artículos"})`,
            dinero(pedido.montos.subtotal)
          )}${filaMonto("Envío", envioTexto)}${filaMonto("Total", dinero(pedido.montos.total), true)}
          </table>
        </td></tr>

        <tr><td class="pad" style="background:#ffffff;padding:26px 36px 8px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td class="col" width="50%" valign="top" style="padding-right:12px;${FUENTE}font-size:14px;line-height:1.55;color:${C.texto};">
              <strong style="font-size:13px;letter-spacing:.6px;text-transform:uppercase;color:${C.suave};">Envío a</strong><br>
              ${esc(e.nombre)}<br>
              ${esc(e.calle)}, ${esc(e.colonia)}<br>
              ${esc(e.ciudad)}, ${esc(e.estado)} · CP ${esc(e.cp)}<br>
              Tel. ${esc(e.telefono)}
            </td>
            <td class="col" width="50%" valign="top" style="padding-left:12px;${FUENTE}font-size:14px;line-height:1.55;color:${C.texto};">
              <strong style="font-size:13px;letter-spacing:.6px;text-transform:uppercase;color:${C.suave};">Pagado con</strong><br>
              ${esc(p.marca)} ${tipoTarjeta(p.tipo)}<br>
              terminación ${esc(p.ultimos4)}
            </td>
          </tr></table>
        </td></tr>

        ${
          demo
            ? `<tr><td class="pad" style="background:#ffffff;padding:18px 36px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="padding:12px 16px;border-radius:8px;background:${C.nota};${FUENTE}font-size:13px;line-height:1.45;color:${C.notaTexto};">
              Pago de demostración: no se hizo ningún cargo a tu tarjeta.
            </td>
          </tr></table>
        </td></tr>`
            : ""
        }

        ${
          tienda
            ? `<tr><td class="pad" align="center" style="background:#ffffff;padding:30px 36px 38px;">
          <a href="${esc(tienda)}" style="display:inline-block;padding:14px 32px;border-radius:10px;background:${C.morado};${FUENTE}font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;">Seguir comprando</a>
        </td></tr>`
            : `<tr><td style="background:#ffffff;padding:20px;border-radius:0;"></td></tr>`
        }

        <tr><td class="pad" align="center" style="padding:22px 36px;background:${C.oscuro};border-radius:0 0 14px 14px;${FUENTE}font-size:12px;line-height:1.6;color:#b8aedc;">
          Recibes este correo porque hiciste una compra en LeftTools.<br>
          Es un mensaje automático; por favor no respondas a este correo.
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  // Versión en texto plano (para programas de correo que no muestran HTML).
  const si = (condicion, ...lineasOpcionales) => (condicion ? lineasOpcionales : []);
  const lineas = [
    saludo,
    "Recibimos tu pedido. Aquí tienes el resumen de tu compra.",
    "",
    `Número de pedido: ${pedido.numero}`,
    ...si(fecha, `Fecha: ${fecha}`),
    "",
    "TU PEDIDO",
    ...pedido.items.map((i) => `- ${i.cantidad} × ${i.nombre}: ${dinero(totalLinea(i.precio, i.cantidad))}`),
    "",
    `Subtotal: ${dinero(pedido.montos.subtotal)}`,
    `Envío: ${envioTexto}`,
    `TOTAL: ${dinero(pedido.montos.total)}`,
    "",
    "ENVÍO A",
    e.nombre,
    `${e.calle}, ${e.colonia}`,
    `${e.ciudad}, ${e.estado} · CP ${e.cp}`,
    `Tel. ${e.telefono}`,
    "",
    `PAGADO CON: ${p.marca} ${tipoTarjeta(p.tipo)}, terminación ${p.ultimos4}`,
    ...si(demo, "", "Pago de demostración: no se hizo ningún cargo a tu tarjeta."),
    ...si(tienda, "", `Seguir comprando: ${tienda}`),
    "",
    "Es un mensaje automático; por favor no respondas a este correo."
  ];

  return { asunto, html, texto: lineas.join("\n") };
}

module.exports = { plantillaPedido, esc, dinero };
