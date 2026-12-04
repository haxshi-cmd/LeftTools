/**
 * Apoyo para los favoritos (F09).
 *
 * Los favoritos viven en la CUENTA (base de datos, vía backend/Usuarios): así
 * te siguen a cualquier navegador o dispositivo. Aquí queda:
 *  - una COPIA en el navegador (localStorage, una por cuenta) para mostrar los
 *    corazones y el contador al instante mientras llega la lista del servidor;
 *  - la migración, una sola vez por cuenta, de los favoritos que se guardaron
 *    solo en este navegador antes de que existiera el guardado en la cuenta;
 *  - una cola para que los cambios lleguen al servidor en el mismo orden en
 *    que se hicieron, y funciones pequeñas para manejar la lista.
 *
 * La lista guarda los ids de producto en el orden en que se agregaron
 * (el más reciente al final). Todo el almacenamiento va dentro de try/catch
 * porque puede estar bloqueado.
 */
const PREFIJO = "favoritos:";

export const claveFavoritos = (usuarioId) => `${PREFIJO}${usuarioId}`;
const claveMigrado = (usuarioId) => `favoritos-migrado:${usuarioId}`;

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

/** Copia local de los favoritos de una cuenta ([] si no hay cuenta o datos). */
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

/** ¿Ya se pasaron a la cuenta los favoritos que esta cuenta tenía solo en el navegador? */
export function yaMigrados(usuarioId) {
  try {
    return localStorage.getItem(claveMigrado(usuarioId)) === "1";
  } catch {
    return false;
  }
}

export function marcarMigrados(usuarioId) {
  try {
    localStorage.setItem(claveMigrado(usuarioId), "1");
  } catch {
    // sin almacenamiento: solo se repetiría la comprobación
  }
}

export const agregarId = (ids, id) => (ids.includes(id) ? ids : [...ids, id]);
export const quitarId = (ids, id) => ids.filter((x) => x !== id);

/**
 * Cola de tareas: se ejecutan una tras otra, en el orden en que llegaron.
 * Evita que dos clics rápidos (guardar y quitar) lleguen al servidor al revés.
 * Cada llamada devuelve la promesa de SU tarea; si una falla, las siguientes siguen.
 */
export function crearCola() {
  let ultima = Promise.resolve();
  return (tarea) => {
    const corrida = ultima.then(tarea);
    ultima = corrida.catch(() => {});
    return corrida;
  };
}

/**
 * Trae la lista de favoritos de la cuenta desde el servidor.
 * Solo la PRIMERA vez que una cuenta entra en un navegador que tenía favoritos
 * guardados localmente, se envían al servidor para no perderlos (migración).
 * Después el servidor manda siempre: así un favorito quitado en otro dispositivo
 * no "revive" por una copia local vieja.
 *
 * @param api  { listar(), sincronizar(ids) }; cada una devuelve { ids }
 */
export async function cargarDeCuenta(usuarioId, api) {
  const locales = leerFavoritos(usuarioId);
  const migrar = !yaMigrados(usuarioId) && locales.length > 0;
  const { ids } = migrar ? await api.sincronizar(locales) : await api.listar();
  marcarMigrados(usuarioId); // solo se llega aquí si el servidor respondió bien
  return limpiar(ids);
}
