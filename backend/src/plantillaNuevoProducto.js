"use strict";
/**
 * Correo de alerta de producto nuevo (F08 · HU08.1).
 * Devuelve { asunto, html, texto }. Mismo estilo que la confirmación de compra.
 * Todo texto variable pasa por esc() para que nunca se interprete como HTML.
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

const C = { oscuro: "#1a1330", morado: "#6d3fd8", claro: "#a78bfa", texto: "#2b2540", suave: "#6b6485", fondo: "#f4f1fb", linea: "#e6e0f5" };
const FUENTE = "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

/** Recorta la descripción a unas pocas palabras, sin cortar a media palabra. */
function resumir(descripcion, max = 160) {
  const limpio = String(descripcion ?? "").replace(/\s+/g, " ").trim();
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(" "), 40))}…`;
}

function plantillaNuevoProducto({ producto, cliente, urlTienda }) {
  const primerNombre = String(cliente ?? "").trim().split(/\s+/)[0];
  const saludo = primerNombre ? `Hola, ${primerNombre}` : "Hola";
  const tienda = String(urlTienda || "").replace(/\/+$/, "");
  const enlace = tienda ? `${tienda}/#/producto/${encodeURIComponent(producto.id_producto)}` : "";
  const enlacePerfil = tienda ? `${tienda}/#/perfil` : "";
  const asunto = `Nuevo en LeftTools: ${producto.nombre}`;
  const resumen = resumir(producto.descripcion);

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${esc(asunto)}</title>
  <style>@media only screen and (max-width: 520px) { .pad { padding: 22px 18px !important; } }</style>
</head>
<body style="margin:0;padding:0;background:${C.fondo};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Ya está en el catálogo: ${esc(producto.nombre)}.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.fondo};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

        <tr><td class="pad" style="background:${C.oscuro};padding:26px 36px;border-radius:14px 14px 0 0;">
          <span style="${FUENTE}font-size:26px;font-weight:800;letter-spacing:.5px;color:${C.claro};">LeftTools</span><br>
          <span style="${FUENTE}font-size:13px;color:#b8aedc;">Tu tienda para zurdos</span>
        </td></tr>

        <tr><td class="pad" style="background:#ffffff;padding:36px 36px 8px;">
          <p style="margin:0 0 6px;${FUENTE}font-size:13px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:${C.morado};">Nuevo en el catálogo</p>
          <h1 style="margin:0 0 10px;${FUENTE}font-size:26px;line-height:1.25;color:${C.texto};">${esc(producto.nombre)}</h1>
          <p style="margin:0 0 4px;${FUENTE}font-size:16px;color:${C.suave};">${esc(saludo)}, acabamos de agregar un producto que puede interesarte.</p>
        </td></tr>

        <tr><td class="pad" style="background:#ffffff;padding:18px 36px 8px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.fondo};border-radius:10px;">
            <tr><td style="padding:18px 22px;${FUENTE}">
              <span style="font-size:28px;font-weight:800;color:${C.morado};">${dinero(producto.precio)}</span>
              ${producto.marca ? `<br><span style="font-size:14px;color:${C.suave};">Marca: ${esc(producto.marca)}</span>` : ""}
              ${resumen ? `<p style="margin:12px 0 0;font-size:15px;line-height:1.55;color:${C.texto};">${esc(resumen)}</p>` : ""}
            </td></tr>
          </table>
        </td></tr>

        ${
          enlace
            ? `<tr><td class="pad" align="center" style="background:#ffffff;padding:28px 36px 38px;">
          <a href="${esc(enlace)}" style="display:inline-block;padding:14px 32px;border-radius:10px;background:${C.morado};${FUENTE}font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;">Ver el producto</a>
        </td></tr>`
            : `<tr><td style="background:#ffffff;padding:20px;"></td></tr>`
        }

        <tr><td class="pad" align="center" style="padding:22px 36px;background:${C.oscuro};border-radius:0 0 14px 14px;${FUENTE}font-size:12px;line-height:1.6;color:#b8aedc;">
          Recibes este correo porque activaste las alertas de nuevos productos.<br>
          ${enlacePerfil ? `Puedes desactivarlas cuando quieras en <a href="${esc(enlacePerfil)}" style="color:${C.claro};">Mi perfil</a>.` : "Puedes desactivarlas cuando quieras en Mi perfil."}
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const texto = [
    `${saludo}, acabamos de agregar un producto que puede interesarte.`,
    "",
    producto.nombre,
    dinero(producto.precio),
    ...(producto.marca ? [`Marca: ${producto.marca}`] : []),
    ...(resumen ? ["", resumen] : []),
    ...(enlace ? ["", `Verlo en la tienda: ${enlace}`] : []),
    "",
    "Recibes este correo porque activaste las alertas de nuevos productos.",
    `Puedes desactivarlas cuando quieras en Mi perfil${enlacePerfil ? `: ${enlacePerfil}` : "."}`
  ].join("\n");

  return { asunto, html, texto };
}

module.exports = { plantillaNuevoProducto, resumir, esc, dinero };
