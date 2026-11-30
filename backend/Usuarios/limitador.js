"use strict";
/**
 * Limitador de intentos de inicio de sesión (en memoria).
 * Tras `max` fallos seguidos de la misma clave (IP + correo) se bloquea esa
 * clave durante `bloqueoMs`. Un inicio de sesión correcto reinicia la cuenta.
 * Los fallos viejos (más de `ventanaMs` sin nuevos intentos) se olvidan.
 */
function crearLimitador({
  max = 5,
  bloqueoMs = 5 * 60 * 1000,
  ventanaMs = 15 * 60 * 1000,
  ahora = Date.now
} = {}) {
  const registro = new Map(); // clave -> { cuenta, ultimo, hasta }

  function podar() {
    const t = ahora();
    for (const [clave, r] of registro) {
      if (r.hasta <= t && t - r.ultimo > ventanaMs) registro.delete(clave);
    }
  }

  return {
    /** Segundos que faltan para poder reintentar (0 = no está bloqueada). */
    segundosRestantes(clave) {
      const r = registro.get(clave);
      if (!r || r.hasta <= ahora()) return 0;
      return Math.ceil((r.hasta - ahora()) / 1000);
    },

    registrarFallo(clave) {
      if (registro.size > 10000) podar();
      const t = ahora();
      const r = registro.get(clave) ?? { cuenta: 0, ultimo: t, hasta: 0 };
      if (t - r.ultimo > ventanaMs) r.cuenta = 0;
      r.cuenta += 1;
      r.ultimo = t;
      if (r.cuenta >= max) {
        r.hasta = t + bloqueoMs;
        r.cuenta = 0;
      }
      registro.set(clave, r);
    },

    reiniciar(clave) {
      registro.delete(clave);
    }
  };
}

module.exports = { crearLimitador };
