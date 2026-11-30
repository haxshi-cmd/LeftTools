/**
 * Favoritos guardados en el navegador (localStorage), uno por cuenta:
 * la clave lleva el id del usuario, así cada persona ve solo su lista.
 * La lista guarda los ids de producto en el orden en que se agregaron
 * (el más reciente al final). Todo va dentro de try/catch porque el
 * almacenamiento puede estar bloqueado.
 */
const PREFIJO = "favoritos:";

export const claveFavoritos = (usuarioId) => `${PREFIJO}${usuarioId}`;

/** Deja solo ids enteros positivos y sin repetir. */
function limpiar(lista) {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set();
  for (const valor of lista) {
    const id = Number(valor);
    if (Number.isInteger(id) && id > 0) vistos.add(id);
  }
  return [...vistos];
}

/** Ids de producto favoritos de una cuenta ([] si no hay cuenta o datos). */
export function leerFavoritos(usuarioId) {
  if (usuarioId == null) return [];
  try {
    return limpiar(JSON.parse(localStorage.getItem(claveFavoritos(usuarioId))));
  } catch {
    return [];
  }
}

export function guardarFavoritos(usuarioId, ids) {
  if (usuarioId == null) return;
  try {
    localStorage.setItem(claveFavoritos(usuarioId), JSON.stringify(limpiar(ids)));
  } catch {
    // sin almacenamiento: la lista dura solo mientras la página siga abierta
  }
}
