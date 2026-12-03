/**
 * Validaciones del panel de administración (F04), del lado del navegador.
 * Avisan rápido; el servidor (backend/src/validaciones.js) SIEMPRE vuelve a validar.
 * Reciben los valores del formulario (todo texto) y devuelven { campo: mensaje }.
 */
export const ESTADOS = [
  { valor: "activo", etiqueta: "Activo" },
  { valor: "agotado", etiqueta: "Agotado" },
  { valor: "inactivo", etiqueta: "Inactivo (oculto)" }
];

const PRECIO_MAX = 99999999.99;
const sinEspacios = (t) => String(t ?? "").trim();

export function errorPrecio(valor) {
  const t = sinEspacios(valor);
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(t)) return "El precio debe ser mayor a 0, con máximo 2 decimales (ej. 149.90).";
  const n = Number(t);
  return n > 0 && n <= PRECIO_MAX ? "" : "El precio debe ser mayor a 0, con máximo 2 decimales (ej. 149.90).";
}

export function errorStock(valor) {
  const t = sinEspacios(valor);
  return /^\d{1,9}$/.test(t) && Number(t) <= 2147483647
    ? ""
    : "Las existencias deben ser un número entero igual o mayor a 0.";
}

/** Combinación de existencias y estado (misma regla que el servidor). */
export function errorDisponibilidad(estado, stock) {
  const n = Number(sinEspacios(stock));
  if (estado === "activo" && n === 0) {
    return "Un producto activo necesita existencias. Súbele el stock o márcalo como agotado.";
  }
  if (estado === "agotado" && n > 0) {
    return "Un producto agotado debe tener 0 existencias. Pon el stock en 0 o márcalo como activo.";
  }
  return "";
}

const esUrlHttp = (t) => {
  try {
    const u = new URL(t);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

export function validarProducto(v) {
  const e = {};
  const nombre = sinEspacios(v.nombre);
  if (nombre.length < 2 || nombre.length > 150) e.nombre = "Escribe el nombre del producto (de 2 a 150 caracteres).";
  if (!sinEspacios(v.id_categoria)) e.id_categoria = "Elige una categoría.";
  const p = errorPrecio(v.precio);
  if (p) e.precio = p;
  const s = errorStock(v.stock);
  if (s) e.stock = s;
  if (!ESTADOS.some((x) => x.valor === v.estado)) e.estado = "Elige un estado válido.";
  if (!e.stock && !e.estado) {
    const d = errorDisponibilidad(v.estado, v.stock);
    if (d) e.estado = d;
  }
  if (sinEspacios(v.marca).length > 100) e.marca = "La marca no puede pasar de 100 caracteres.";
  if (sinEspacios(v.descripcion).length > 2000) e.descripcion = "No puede pasar de 2000 caracteres.";
  if (sinEspacios(v.utilidad_zurdos).length > 2000) e.utilidad_zurdos = "No puede pasar de 2000 caracteres.";
  const url = sinEspacios(v.imagen_url);
  if (url && (url.length > 500 || !esUrlHttp(url))) {
    e.imagen_url = "Escribe una dirección de imagen válida que empiece con http:// o https://.";
  }
  if (separarEtiquetas(v.etiquetas).some((t) => t.length > 60)) e.etiquetas = "Cada etiqueta puede tener hasta 60 caracteres.";
  return e;
}

export function validarCategoria(v) {
  const e = {};
  const nombre = sinEspacios(v.nombre);
  if (nombre.length < 2 || nombre.length > 100) e.nombre = "Escribe el nombre de la categoría (de 2 a 100 caracteres).";
  if (sinEspacios(v.descripcion).length > 255) e.descripcion = "No puede pasar de 255 caracteres.";
  return e;
}

export function validarTienda(v) {
  const e = {};
  const nombre = sinEspacios(v.nombre);
  if (nombre.length < 2 || nombre.length > 150) e.nombre = "Escribe el nombre de la tienda (de 2 a 150 caracteres).";
  if (sinEspacios(v.direccion).length > 255) e.direccion = "No puede pasar de 255 caracteres.";
  if (sinEspacios(v.ciudad).length > 100) e.ciudad = "No puede pasar de 100 caracteres.";
  if (sinEspacios(v.horario).length > 255) e.horario = "No puede pasar de 255 caracteres.";
  const tel = sinEspacios(v.telefono).replace(/[\s\-().]/g, "");
  if (tel && !/^\+?\d{8,15}$/.test(tel)) e.telefono = "El teléfono debe tener entre 8 y 15 dígitos.";

  const lat = sinEspacios(v.latitud);
  const lon = sinEspacios(v.longitud);
  const numero = (t) => (/^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN);
  if (lat && !(numero(lat) >= -90 && numero(lat) <= 90)) e.latitud = "La latitud debe estar entre -90 y 90.";
  if (lon && !(numero(lon) >= -180 && numero(lon) <= 180)) e.longitud = "La longitud debe estar entre -180 y 180.";
  if (!e.latitud && !e.longitud && Boolean(lat) !== Boolean(lon)) {
    e[lat ? "longitud" : "latitud"] = "Para fijar la ubicación escribe latitud y longitud.";
  }
  return e;
}

/** "Corte, Escuela , corte" -> ["Corte", "Escuela"] (sin vacías ni repetidas). */
export function separarEtiquetas(texto) {
  const vistas = new Set();
  const lista = [];
  for (const parte of String(texto ?? "").split(",")) {
    const t = parte.trim().replace(/\s+/g, " ");
    if (t && !vistas.has(t.toLowerCase())) {
      vistas.add(t.toLowerCase());
      lista.push(t);
    }
  }
  return lista;
}
