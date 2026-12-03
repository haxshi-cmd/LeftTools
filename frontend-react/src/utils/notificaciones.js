/**
 * Lógica pura de las notificaciones (sin React), para poder probarla aparte.
 *
 * Una notificación es:
 *  { id, tipo, titulo, texto, accion, clave, duracion }
 *   tipo      "exito" | "info" | "aviso" | "error"
 *   accion    { texto, a } (enlace a otra página) o { texto, alHacerClic } (botón)
 *   clave     si ya hay una con la misma clave, la nueva la reemplaza (evita pilas repetidas)
 *   duracion  milisegundos; 0 = se queda hasta que la cierren
 */
export const EVENTO_AVISO = "lefttools:notificar";
export const MAX_VISIBLES = 4;
export const TIPOS = ["exito", "info", "aviso", "error"];

// Cuánto dura cada tipo en pantalla. Los avisos y errores duran más.
const DURACION = { exito: 4000, info: 5000, aviso: 8000, error: 9000 };
// Si trae un botón (p. ej. «Deshacer») se deja más tiempo para alcanzarlo.
const DURACION_CON_ACCION = 7000;

/** Deja cualquier entrada (texto suelto u objeto) como notificación completa. */
export function normalizar(opciones, id) {
  const o = typeof opciones === "string" ? { texto: opciones } : opciones ?? {};
  const tipo = TIPOS.includes(o.tipo) ? o.tipo : "info";
  const base = DURACION[tipo];
  const pedida = Number(o.duracion);
  const duracion =
    o.duracion != null && Number.isFinite(pedida) && pedida >= 0
      ? pedida
      : o.accion
        ? Math.max(base, DURACION_CON_ACCION)
        : base;

  return {
    id,
    tipo,
    titulo: o.titulo ? String(o.titulo) : "",
    texto: o.texto ? String(o.texto) : "",
    accion: o.accion?.texto ? o.accion : null,
    clave: o.clave ?? null,
    duracion
  };
}

/** Agrega una notificación: reemplaza la de su misma clave y conserva solo las últimas. */
export function agregarNotificacion(lista, nueva) {
  const sinRepetida = nueva.clave ? lista.filter((n) => n.clave !== nueva.clave) : lista;
  return [...sinRepetida, nueva].slice(-MAX_VISIBLES);
}

export const quitarNotificacion = (lista, id) => lista.filter((n) => n.id !== id);

/**
 * Pide una notificación desde código que no es React (servicios, utilidades).
 * El <NotificacionesProvider> la recibe y la muestra. Solo datos simples
 * (sin funciones): usa accion.a para enlazar a una página.
 */
export function avisar(opciones) {
  try {
    window.dispatchEvent(new CustomEvent(EVENTO_AVISO, { detail: opciones }));
  } catch {
    // sin ventana (pruebas, servidor): no hay a quién avisar
  }
}
