/** Agrupa el catálogo por categoría: [{ nombre, productos }], la más grande primero. */
export function agruparPorCategoria(productos) {
  const mapa = new Map();
  for (const p of productos) {
    const nombre = (p.categoria ?? "").trim();
    if (!nombre) continue;
    if (!mapa.has(nombre)) mapa.set(nombre, []);
    mapa.get(nombre).push(p);
  }
  return [...mapa.entries()]
    .map(([nombre, lista]) => ({ nombre, productos: lista }))
    .sort((a, b) => b.productos.length - a.productos.length || a.nombre.localeCompare(b.nombre, "es"));
}

/** Enlace a los productos de una categoría (página de resultados). */
export const enlaceCategoria = (nombre) => `/buscar?categoria=${encodeURIComponent(nombre)}`;
