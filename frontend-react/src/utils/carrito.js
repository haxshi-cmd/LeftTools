/**
 * Carrito guardado en el navegador (localStorage).
 * - Sin cuenta (anónimo o invitado) se usa la clave "carrito:invitado".
 * - Con cuenta se usa "carrito:<id del usuario>".
 * Al iniciar sesión, lo que había en el carrito de invitado se pasa a la cuenta.
 * Todo va dentro de try/catch porque el almacenamiento puede estar bloqueado.
 */
export const MAX_POR_PRODUCTO = 10;
export const ENVIO_GRATIS_DESDE = 499; // MXN
export const COSTO_ENVIO = 59;         // MXN

export const claveCarrito = (usuarioId) => `carrito:${usuarioId ?? "invitado"}`;

/** Deja solo líneas válidas: id entero, precio >= 0 y cantidad entre 1 y el máximo. */
function limpiar(lista) {
  if (!Array.isArray(lista)) return [];
  const vistos = new Map();
  for (const x of lista) {
    const id = Number(x?.id);
    const precio = Number(x?.precio);
    const cantidad = Math.floor(Number(x?.cantidad));
    if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(precio) || precio < 0) continue;
    if (!Number.isFinite(cantidad) || cantidad < 1) continue;
    const previa = vistos.get(id);
    vistos.set(id, {
      id,
      nombre: String(x.nombre ?? "Producto"),
      precio,
      imagen: String(x.imagen ?? ""),
      cantidad: Math.min(MAX_POR_PRODUCTO, (previa?.cantidad ?? 0) + cantidad)
    });
  }
  return [...vistos.values()];
}

export function leerCarrito(usuarioId) {
  try {
    return limpiar(JSON.parse(localStorage.getItem(claveCarrito(usuarioId))));
  } catch {
    return [];
  }
}

export function guardarCarrito(usuarioId, items) {
  try {
    const limpio = limpiar(items);
    if (limpio.length === 0) localStorage.removeItem(claveCarrito(usuarioId));
    else localStorage.setItem(claveCarrito(usuarioId), JSON.stringify(limpio));
  } catch {
    // sin almacenamiento: el carrito dura solo mientras la página siga abierta
  }
}

/** Junta dos carritos sumando cantidades de los productos repetidos. */
export function fusionar(a, b) {
  return limpiar([...a, ...b]);
}

/** Montos del carrito. Los precios ya incluyen impuestos. */
export function calcularTotales(items) {
  const articulos = items.reduce((n, i) => n + i.cantidad, 0);
  const centavos = items.reduce((s, i) => s + Math.round(i.precio * 100) * i.cantidad, 0);
  const subtotal = centavos / 100; // se suma en centavos para evitar errores de decimales
  const envio = items.length === 0 || subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;
  return { articulos, subtotal, envio, total: (centavos + envio * 100) / 100 };
}
