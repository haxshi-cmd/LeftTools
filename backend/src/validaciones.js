"use strict";
/**
 * Validaciones del panel de administración (F04).
 * Son funciones puras: reciben el cuerpo de la petición y devuelven
 * { valores, errores }. El servidor SIEMPRE valida, aunque el formulario
 * del navegador ya lo haya hecho.
 */

const ESTADOS = ["activo", "inactivo", "agotado"];
const INT_MAX = 2147483647;
const PRECIO_MAX = 99999999.99; // NUMERIC(10,2)

const esTexto = (v) => typeof v === "string";
const limpiar = (v) => (esTexto(v) ? v.trim().replace(/[ \t]+/g, " ") : "");
const sinControl = (v) => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const vacio = (v) => v === undefined || v === null || (esTexto(v) && v.trim() === "");
const llega = (b, campo) => Object.prototype.hasOwnProperty.call(b, campo);
const objeto = (b) => (b && typeof b === "object" && !Array.isArray(b) ? b : {});

/** Entero positivo (id) o null. Acepta número o texto con solo dígitos. */
function entero(v, { min = 1, max = INT_MAX } = {}) {
  if (typeof v === "number" && Number.isInteger(v)) return v >= min && v <= max ? v : null;
  if (esTexto(v) && /^\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
  }
  return null;
}

/** Precio con máximo 2 decimales, mayor que 0. Devuelve número o null. */
function precio(v) {
  let texto;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return null;
    texto = String(v);
  } else if (esTexto(v)) texto = v.trim();
  else return null;
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(texto)) return null;
  const n = Number(texto);
  return n > 0 && n <= PRECIO_MAX ? n : null;
}

/** Booleano estricto: true/false (también 1/0 y "true"/"false"). */
function booleano(v) {
  if (v === true || v === 1 || v === "true" || v === "1") return true;
  if (v === false || v === 0 || v === "false" || v === "0") return false;
  return null;
}

/** Texto opcional con largo máximo. Devuelve { valor, error }. */
function textoOpcional(v, max, { saltos = false } = {}) {
  if (vacio(v)) return { valor: null, error: "" };
  if (!esTexto(v)) return { valor: null, error: "Dato no válido." };
  const t = saltos ? v.trim() : limpiar(v);
  if (!sinControl(saltos ? t.replace(/[\r\n]/g, " ") : t)) return { valor: null, error: "Contiene caracteres no permitidos." };
  if (t.length > max) return { valor: null, error: `No puede pasar de ${max} caracteres.` };
  return { valor: t, error: "" };
}

function urlHttp(v) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const primerMensaje = (errores) => Object.values(errores)[0] ?? "";

/* ------------------------------------------------------------------ */
/* Relaciones producto <-> tienda: [{ id, disponible }]                */
/* ------------------------------------------------------------------ */
function relaciones(lista, nombreId) {
  if (!Array.isArray(lista)) return { error: "La lista de relaciones no es válida." };
  if (lista.length > 500) return { error: "Hay demasiadas relaciones (máximo 500)." };
  const vistos = new Set();
  const resultado = [];
  for (const item of lista) {
    const it = objeto(item);
    const id = entero(it[nombreId]);
    const disponible = it.disponible === undefined ? true : booleano(it.disponible);
    if (id === null || disponible === null) return { error: "Hay una relación con datos no válidos." };
    if (vistos.has(id)) continue; // un mismo id solo cuenta una vez
    vistos.add(id);
    resultado.push({ id, disponible });
  }
  return { valor: resultado };
}

/* ------------------------------------------------------------------ */
/* Reglas de precio / existencias / estado (HU04.5, T04.5.3)           */
/* ------------------------------------------------------------------ */
function reglaDisponibilidad(estado, stock) {
  if (estado === "activo" && stock === 0) {
    return "Un producto activo necesita existencias. Súbele el stock o márcalo como agotado.";
  }
  if (estado === "agotado" && stock > 0) {
    return "Un producto agotado debe tener 0 existencias. Pon el stock en 0 o márcalo como activo.";
  }
  return "";
}

/* ------------------------------------------------------------------ */
/* Producto (HU04.1 / HU04.2)                                          */
/* ------------------------------------------------------------------ */
function validarProducto(body) {
  const b = objeto(body);
  const errores = {};
  const valores = {};

  const nombre = limpiar(b.nombre);
  if (!esTexto(b.nombre) || nombre.length < 2 || nombre.length > 150 || !/\p{L}/u.test(nombre) || !sinControl(nombre)) {
    errores.nombre = "Escribe el nombre del producto (de 2 a 150 caracteres).";
  } else valores.nombre = nombre;

  const idCategoria = entero(b.id_categoria);
  if (idCategoria === null) errores.id_categoria = "Elige una categoría.";
  else valores.id_categoria = idCategoria;

  const p = precio(b.precio);
  if (p === null) errores.precio = "El precio debe ser mayor a 0, con máximo 2 decimales (ej. 149.90).";
  else valores.precio = p;

  const s = vacio(b.stock) ? 0 : entero(b.stock, { min: 0 });
  if (s === null) errores.stock = "Las existencias deben ser un número entero igual o mayor a 0.";
  else valores.stock = s;

  const estado = vacio(b.estado) ? "activo" : b.estado;
  if (!ESTADOS.includes(estado)) errores.estado = "Elige un estado válido: activo, inactivo o agotado.";
  else valores.estado = estado;

  const marca = textoOpcional(b.marca, 100);
  if (marca.error) errores.marca = marca.error; else valores.marca = marca.valor;

  const descripcion = textoOpcional(b.descripcion, 2000, { saltos: true });
  if (descripcion.error) errores.descripcion = descripcion.error; else valores.descripcion = descripcion.valor;

  const utilidad = textoOpcional(b.utilidad_zurdos, 2000, { saltos: true });
  if (utilidad.error) errores.utilidad_zurdos = utilidad.error; else valores.utilidad_zurdos = utilidad.valor;

  if (vacio(b.imagen_url)) valores.imagen_url = null;
  else {
    const url = esTexto(b.imagen_url) ? b.imagen_url.trim() : "";
    if (url.length > 500 || !urlHttp(url)) errores.imagen_url = "Escribe una dirección de imagen válida que empiece con http:// o https://.";
    else valores.imagen_url = url;
  }

  const zurdo = b.es_zurdo === undefined ? true : booleano(b.es_zurdo);
  if (zurdo === null) errores.es_zurdo = "Dato no válido.";
  else valores.es_zurdo = zurdo;

  // Etiquetas: lista de textos (1-60 caracteres), sin repetir.
  if (b.etiquetas !== undefined) {
    if (!Array.isArray(b.etiquetas) || b.etiquetas.length > 30) errores.etiquetas = "Máximo 30 etiquetas.";
    else {
      const vistas = new Set();
      const lista = [];
      let malas = false;
      for (const e of b.etiquetas) {
        const t = limpiar(e);
        if (!t) continue;
        if (t.length > 60 || !sinControl(t)) { malas = true; break; }
        if (!vistas.has(t.toLowerCase())) { vistas.add(t.toLowerCase()); lista.push(t); }
      }
      if (malas) errores.etiquetas = "Cada etiqueta puede tener hasta 60 caracteres.";
      else valores.etiquetas = lista;
    }
  }

  // Tiendas donde se consigue: [{ id_tienda, disponible }]
  if (b.tiendas !== undefined) {
    const r = relaciones(b.tiendas, "id_tienda");
    if (r.error) errores.tiendas = r.error;
    else valores.tiendas = r.valor;
  }

  if (!errores.estado && !errores.stock) {
    const msg = reglaDisponibilidad(valores.estado, valores.stock);
    if (msg) errores.estado = msg;
  }

  return { valores, errores };
}

/* ------------------------------------------------------------------ */
/* Precio y disponibilidad (HU04.5): solo los campos que lleguen        */
/* ------------------------------------------------------------------ */
function validarPrecioDisponibilidad(body, actual) {
  const b = objeto(body);
  const errores = {};
  const valores = {};

  if (llega(b, "precio")) {
    const p = precio(b.precio);
    if (p === null) errores.precio = "El precio debe ser mayor a 0, con máximo 2 decimales (ej. 149.90).";
    else valores.precio = p;
  }
  if (llega(b, "stock")) {
    const s = entero(b.stock, { min: 0 });
    if (s === null) errores.stock = "Las existencias deben ser un número entero igual o mayor a 0.";
    else valores.stock = s;
  }
  if (llega(b, "estado")) {
    if (!ESTADOS.includes(b.estado)) errores.estado = "Elige un estado válido: activo, inactivo o agotado.";
    else valores.estado = b.estado;
  }

  if (Object.keys(valores).length === 0 && Object.keys(errores).length === 0) {
    errores.general = "No hay datos para actualizar.";
  }

  // Se evalúa la combinación final (lo que llega + lo que ya estaba guardado).
  if (!errores.stock && !errores.estado && actual) {
    const stock = valores.stock ?? Number(actual.stock);
    const estado = valores.estado ?? actual.estado;
    const msg = reglaDisponibilidad(estado, stock);
    if (msg) errores[llega(b, "stock") && !llega(b, "estado") ? "stock" : "estado"] = msg;
  }

  return { valores, errores };
}

/* ------------------------------------------------------------------ */
/* Categoría (HU04.3)                                                  */
/* ------------------------------------------------------------------ */
function validarCategoria(body) {
  const b = objeto(body);
  const errores = {};
  const valores = {};

  const nombre = limpiar(b.nombre);
  if (!esTexto(b.nombre) || nombre.length < 2 || nombre.length > 100 || !/\p{L}/u.test(nombre) || !sinControl(nombre)) {
    errores.nombre = "Escribe el nombre de la categoría (de 2 a 100 caracteres).";
  } else valores.nombre = nombre;

  const d = textoOpcional(b.descripcion, 255);
  if (d.error) errores.descripcion = d.error; else valores.descripcion = d.valor;

  const activa = b.activa === undefined ? true : booleano(b.activa);
  if (activa === null) errores.activa = "Dato no válido.";
  else valores.activa = activa;

  return { valores, errores };
}

/* ------------------------------------------------------------------ */
/* Tienda (HU04.4)                                                     */
/* ------------------------------------------------------------------ */
const RE_TELEFONO = /^\+?\d{8,15}$/;

function coordenada(v, min, max) {
  if (vacio(v)) return { valor: null };
  const n = typeof v === "number" ? v : esTexto(v) && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) return { error: true };
  return { valor: Math.round(n * 1e6) / 1e6 }; // DECIMAL(9,6)
}

function validarTienda(body) {
  const b = objeto(body);
  const errores = {};
  const valores = {};

  const nombre = limpiar(b.nombre);
  if (!esTexto(b.nombre) || nombre.length < 2 || nombre.length > 150 || !sinControl(nombre)) {
    errores.nombre = "Escribe el nombre de la tienda (de 2 a 150 caracteres).";
  } else valores.nombre = nombre;

  const dir = textoOpcional(b.direccion, 255);
  if (dir.error) errores.direccion = dir.error; else valores.direccion = dir.valor;

  const ciudad = textoOpcional(b.ciudad, 100);
  if (ciudad.error) errores.ciudad = ciudad.error; else valores.ciudad = ciudad.valor;

  const horario = textoOpcional(b.horario, 255);
  if (horario.error) errores.horario = horario.error; else valores.horario = horario.valor;

  if (vacio(b.telefono)) valores.telefono = null;
  else {
    const tel = esTexto(b.telefono) ? b.telefono.trim().replace(/[\s\-().]/g, "") : "";
    if (!RE_TELEFONO.test(tel)) errores.telefono = "El teléfono debe tener entre 8 y 15 dígitos.";
    else valores.telefono = esTexto(b.telefono) ? limpiar(b.telefono).slice(0, 30) : tel;
  }

  const lat = coordenada(b.latitud, -90, 90);
  const lon = coordenada(b.longitud, -180, 180);
  if (lat.error) errores.latitud = "La latitud debe estar entre -90 y 90.";
  else valores.latitud = lat.valor;
  if (lon.error) errores.longitud = "La longitud debe estar entre -180 y 180.";
  else valores.longitud = lon.valor;
  // La ubicación necesita las dos coordenadas o ninguna.
  if (!errores.latitud && !errores.longitud && (valores.latitud === null) !== (valores.longitud === null)) {
    errores[valores.latitud === null ? "latitud" : "longitud"] = "Para fijar la ubicación escribe latitud y longitud.";
  }

  const activa = b.activa === undefined ? true : booleano(b.activa);
  if (activa === null) errores.activa = "Dato no válido.";
  else valores.activa = activa;

  // Productos disponibles en la tienda: [{ id_producto, disponible }]
  if (b.productos !== undefined) {
    const r = relaciones(b.productos, "id_producto");
    if (r.error) errores.productos = r.error;
    else valores.productos = r.valor;
  }

  return { valores, errores };
}

/** Id de la URL (/:id): entero positivo o null. */
const idDeRuta = (texto) => entero(texto);

module.exports = {
  ESTADOS, entero, precio, reglaDisponibilidad, primerMensaje, idDeRuta,
  validarProducto, validarPrecioDisponibilidad, validarCategoria, validarTienda
};
