/**
 * Reglas de validación de cuentas y perfil (F03).
 * Son las mismas que aplica el servidor (backend/Usuarios/validaciones.js):
 * aquí se avisa rápido al escribir, pero el servidor SIEMPRE vuelve a validar.
 * Cada función devuelve el mensaje de error, o "" si el dato es correcto.
 */

export const OPCIONES_MANO = [
  { valor: "izquierda", etiqueta: "Izquierda (zurda)" },
  { valor: "derecha", etiqueta: "Derecha (diestra)" },
  { valor: "ambidiestra", etiqueta: "Ambidiestra" },
  { valor: "", etiqueta: "Prefiero no indicarlo" }
];

export const OPCIONES_NIVEL = [
  { valor: "preescolar", etiqueta: "Preescolar" },
  { valor: "primaria", etiqueta: "Primaria" },
  { valor: "secundaria", etiqueta: "Secundaria" },
  { valor: "preparatoria", etiqueta: "Preparatoria / bachillerato" },
  { valor: "universidad", etiqueta: "Universidad / licenciatura" },
  { valor: "posgrado", etiqueta: "Posgrado" },
  { valor: "otro", etiqueta: "Otro" }
];

export const MENSAJES = {
  nombre: "Escribe tu nombre (mínimo 2 letras).",
  correo: "Escribe un correo válido, por ejemplo nombre@correo.com.",
  contrasena: "La contraseña debe tener de 8 a 72 caracteres, con al menos una letra y un número.",
  confirmacion: "Las contraseñas no coinciden.",
  telefono: "El teléfono debe tener entre 10 y 15 dígitos.",
  rfc: "El RFC debe tener 12 o 13 caracteres (letras y números).",
  rfcObligatorio: "Los proveedores deben indicar su RFC empresarial.",
  zona: "La zona no puede pasar de 100 caracteres."
};

const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RE_TELEFONO = /^\+?\d{10,15}$/;
const RE_RFC = /^[A-Z&Ñ0-9]{12,13}$/;

export const limpiarNombre = (v) => (v ?? "").trim().replace(/\s+/g, " ");
// "998 123-4567" -> "9981234567"
export const normalizarTelefono = (v) => (v ?? "").trim().replace(/[\s\-().]/g, "");

export function validarNombre(v) {
  const n = limpiarNombre(v);
  return n.length >= 2 && n.length <= 150 && /\p{L}/u.test(n) ? "" : MENSAJES.nombre;
}

export function validarCorreo(v) {
  const c = (v ?? "").trim();
  return c.length <= 150 && RE_CORREO.test(c) ? "" : MENSAJES.correo;
}

// El servidor cuenta BYTES (bcrypt solo lee 72): se cuentan igual para que coincidan.
export function validarContrasena(v) {
  const clave = v ?? "";
  const bytes = new TextEncoder().encode(clave).length;
  if (clave.length < 8 || bytes > 72) return MENSAJES.contrasena;
  if (!/\p{L}/u.test(clave) || !/\d/.test(clave)) return MENSAJES.contrasena;
  return "";
}

export function validarConfirmacion(clave, confirmacion) {
  return clave === confirmacion ? "" : MENSAJES.confirmacion;
}

// Opcional: vacío es válido.
export function validarTelefono(v) {
  const t = normalizarTelefono(v);
  return t === "" || RE_TELEFONO.test(t) ? "" : MENSAJES.telefono;
}

export function validarRfc(v) {
  const rfc = (v ?? "").trim().toUpperCase();
  if (!rfc) return MENSAJES.rfcObligatorio;
  return RE_RFC.test(rfc) ? "" : MENSAJES.rfc;
}

export function validarZona(v) {
  return (v ?? "").trim().length <= 100 ? "" : MENSAJES.zona;
}

const sinVacios = (errores) =>
  Object.fromEntries(Object.entries(errores).filter(([, mensaje]) => mensaje));

/** Inicio de sesión: solo se exige que no estén vacíos (no se revela ninguna regla). */
export function validarAcceso(v) {
  return sinVacios({
    correo: v.correo.trim() ? "" : "Escribe tu correo.",
    contrasena: v.contrasena ? "" : "Escribe tu contraseña."
  });
}

/** Registro: devuelve { campo: mensaje } solo con los campos que fallan. */
export function validarRegistro(v) {
  return sinVacios({
    nombre: validarNombre(v.nombre),
    correo: validarCorreo(v.correo),
    contrasena: validarContrasena(v.contrasena),
    confirmacion: validarConfirmacion(v.contrasena, v.confirmacion),
    telefono: validarTelefono(v.telefono),
    rfcempresarial: v.proveedor ? validarRfc(v.rfcempresarial) : ""
  });
}

/** Perfil: nombre obligatorio; teléfono y zona opcionales. */
export function validarPerfil(v) {
  return sinVacios({
    nombre: validarNombre(v.nombre),
    telefono: validarTelefono(v.telefono),
    zona: validarZona(v.zona)
  });
}
