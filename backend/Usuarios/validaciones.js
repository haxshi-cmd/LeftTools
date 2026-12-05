"use strict";
/**
 * Reglas de validación de cuentas y perfil (F03).
 * Son las mismas que usa el frontend (frontend-react/src/utils/validaciones.js):
 * el navegador avisa rápido, pero el servidor SIEMPRE vuelve a validar.
 */

const MANOS = ["izquierda", "derecha", "ambidiestra"];
const NIVELES = [
  "preescolar", "primaria", "secundaria", "preparatoria",
  "universidad", "posgrado", "otro"
];

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RE_TELEFONO = /^\+?\d{10,15}$/;
const RE_RFC = /^[A-Z&Ñ0-9]{12,13}$/;

const MSG = {
  nombre: "Escribe tu nombre (mínimo 2 letras).",
  correo: "Escribe un correo válido, por ejemplo nombre@correo.com.",
  contrasena: "La contraseña debe tener de 8 a 72 caracteres, con al menos una letra y un número.",
  telefono: "El teléfono debe tener entre 10 y 15 dígitos.",
  rfc: "El RFC debe tener 12 o 13 caracteres (letras y números).",
  rfcObligatorio: "Los proveedores deben indicar su RFC empresarial.",
  zona: "La zona no puede pasar de 100 caracteres.",
  mano: "Elige una mano dominante válida.",
  nivel: "Elige un nivel escolar válido.",
  alertas: "Indica si quieres recibir las alertas (sí o no).",
  dato: "Dato no válido."
};

const esTexto = (v) => typeof v === "string";
const limpiar = (v) => (esTexto(v) ? v.trim() : "");
const sinControl = (v) => !/[\u0000-\u001f\u007f]/.test(v);

function normalizarCorreo(v) {
  return limpiar(v).toLowerCase();
}

function normalizarNombre(v) {
  return limpiar(v).replace(/\s+/g, " ");
}

// Quita espacios, guiones, puntos y paréntesis: "998 123-4567" -> "9981234567"
function normalizarTelefono(v) {
  return limpiar(v).replace(/[\s\-().]/g, "");
}

function errorNombre(nombre) {
  if (nombre.length < 2 || nombre.length > 150) return MSG.nombre;
  if (!/\p{L}/u.test(nombre) || !sinControl(nombre)) return MSG.nombre;
  return "";
}

function errorCorreo(correo) {
  return correo.length > 150 || !RE_CORREO.test(correo) ? MSG.correo : "";
}

// bcrypt solo lee los primeros 72 BYTES: más largo se recortaría en silencio.
function errorContrasena(clave) {
  if (!esTexto(clave)) return MSG.contrasena;
  const bytes = Buffer.byteLength(clave, "utf8");
  if (clave.length < 8 || bytes > 72) return MSG.contrasena;
  if (!/\p{L}/u.test(clave) || !/\d/.test(clave)) return MSG.contrasena;
  return "";
}

const primerMensaje = (errores) => Object.values(errores)[0] ?? "";

/** Valida el cuerpo de POST /api/registro. Devuelve { valores, errores }. */
function validarRegistro(body) {
  const b = body && typeof body === "object" ? body : {};
  const errores = {};

  const nombre = normalizarNombre(b.nombre);
  const correo = normalizarCorreo(b.correo);
  const telefono = normalizarTelefono(b.telefono);
  const proveedor = b.proveedor === true || b.proveedor === 1;
  const rfc = limpiar(b.rfcempresarial).toUpperCase();

  if (!esTexto(b.nombre) || errorNombre(nombre)) errores.nombre = MSG.nombre;
  if (!esTexto(b.correo) || errorCorreo(correo)) errores.correo = MSG.correo;
  if (errorContrasena(b.contrasena)) errores.contrasena = MSG.contrasena;
  if (b.telefono != null && b.telefono !== "" && (!esTexto(b.telefono) || !RE_TELEFONO.test(telefono))) {
    errores.telefono = MSG.telefono;
  }
  if (proveedor) {
    if (!rfc) errores.rfcempresarial = MSG.rfcObligatorio;
    else if (!RE_RFC.test(rfc)) errores.rfcempresarial = MSG.rfc;
  }

  return {
    errores,
    valores: {
      nombre,
      correo,
      contrasena: b.contrasena,
      telefono: telefono || null,
      proveedor,
      rfcempresarial: proveedor ? rfc : null
    }
  };
}

/**
 * Valida el cuerpo de PUT /api/perfil. Solo se actualizan los campos que
 * llegan; "" o null borran el valor (excepto el nombre, que es obligatorio).
 */
function validarPerfil(body) {
  const b = body && typeof body === "object" ? body : {};
  const errores = {};
  const valores = {};
  const llega = (campo) => Object.prototype.hasOwnProperty.call(b, campo);

  if (llega("nombre")) {
    const nombre = normalizarNombre(b.nombre);
    if (!esTexto(b.nombre) || errorNombre(nombre)) errores.nombre = MSG.nombre;
    else valores.nombre = nombre;
  }

  if (llega("telefono")) {
    if (b.telefono == null || b.telefono === "") valores.telefono = null;
    else {
      const telefono = normalizarTelefono(b.telefono);
      if (!esTexto(b.telefono) || !RE_TELEFONO.test(telefono)) errores.telefono = MSG.telefono;
      else valores.telefono = telefono;
    }
  }

  if (llega("zona")) {
    if (b.zona == null || b.zona === "") valores.zona = null;
    else {
      const zona = limpiar(b.zona).replace(/\s+/g, " ");
      if (!esTexto(b.zona) || !sinControl(zona)) errores.zona = MSG.dato;
      else if (zona.length > 100) errores.zona = MSG.zona;
      else valores.zona = zona || null;
    }
  }

  if (llega("mano_dominante")) {
    if (b.mano_dominante == null || b.mano_dominante === "") valores.mano_dominante = null;
    else if (!MANOS.includes(b.mano_dominante)) errores.mano_dominante = MSG.mano;
    else valores.mano_dominante = b.mano_dominante;
  }

  if (llega("nivel_escolar")) {
    if (b.nivel_escolar == null || b.nivel_escolar === "") valores.nivel_escolar = null;
    else if (!NIVELES.includes(b.nivel_escolar)) errores.nivel_escolar = MSG.nivel;
    else valores.nivel_escolar = b.nivel_escolar;
  }

  // HU08.1 · alertas de nuevos productos: solo acepta true o false.
  if (llega("alertas_nuevos_productos")) {
    if (typeof b.alertas_nuevos_productos !== "boolean") errores.alertas_nuevos_productos = MSG.alertas;
    else valores.alertas_nuevos_productos = b.alertas_nuevos_productos;
  }

  return { valores, errores };
}

module.exports = {
  MANOS, NIVELES, MSG,
  normalizarCorreo, validarRegistro, validarPerfil, primerMensaje
};
