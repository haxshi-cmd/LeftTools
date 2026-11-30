/**
 * Sesión guardada en el navegador.
 *  - localStorage: token y datos del usuario (sobreviven al cerrar la pestaña).
 *  - sessionStorage: marca de "invitado" (solo dura mientras la pestaña esté abierta).
 * Todo va dentro de try/catch porque el almacenamiento puede estar bloqueado.
 */
const TOKEN = "token";
const USUARIO = "usuario";
const INVITADO = "invitado";

function leer(almacen, clave) {
  try {
    return almacen.getItem(clave);
  } catch {
    return null;
  }
}

function escribir(almacen, clave, valor) {
  try {
    almacen.setItem(clave, valor);
  } catch {
    // sin almacenamiento: la sesión dura solo mientras la página siga abierta
  }
}

function borrar(almacen, clave) {
  try {
    almacen.removeItem(clave);
  } catch {
    // nada que borrar
  }
}

/** ¿El token (JWT) todavía no caduca? Solo lee la fecha; el servidor es quien lo valida. */
export function tokenVigente(token) {
  try {
    const parte = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(parte));
    return typeof exp !== "number" || exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/** Devuelve { token, usuario } o null si no hay sesión (o ya caducó). */
export function leerSesion() {
  const token = leer(localStorage, TOKEN);
  const crudo = leer(localStorage, USUARIO);
  if (!token || !crudo) return null;

  try {
    const usuario = JSON.parse(crudo);
    if (usuario && tokenVigente(token)) return { token, usuario };
  } catch {
    // datos dañados: se descartan abajo
  }
  limpiarSesion();
  return null;
}

export function guardarSesion(token, usuario) {
  escribir(localStorage, TOKEN, token);
  escribir(localStorage, USUARIO, JSON.stringify(usuario));
}

export function guardarUsuario(usuario) {
  escribir(localStorage, USUARIO, JSON.stringify(usuario));
}

export function limpiarSesion() {
  borrar(localStorage, TOKEN);
  borrar(localStorage, USUARIO);
}

export const leerInvitado = () => leer(sessionStorage, INVITADO) === "1";
export const marcarInvitado = () => escribir(sessionStorage, INVITADO, "1");
export const borrarInvitado = () => borrar(sessionStorage, INVITADO);
