/**
 * Filtros (HU02.2: estatus, precio y categoría) y orden (HU02.3) del panel.
 * Todo viaja en la dirección de la página de resultados:
 *   #/buscar?f=1&existencia=0&min=100&max=500&cat=Cocina&cat=Oficina
 * Lo que no aparece en la dirección usa su valor por defecto
 * (por ejemplo, "En existencia" está marcada si no dice lo contrario).
 */

// Claves que maneja el panel; las demás (q, categoria…) no se tocan.
export const CLAVES_FILTRO = ["f", "existencia", "min", "max", "cat", "orden"];

// Formas de ordenar (HU02.3). "" = como llegan del catálogo.
export const ORDENES = [
  { valor: "", etiqueta: "Predeterminado" },
  { valor: "precio-asc", etiqueta: "Precio: menor a mayor" },
  { valor: "precio-desc", etiqueta: "Precio: mayor a menor" },
  { valor: "populares", etiqueta: "Más populares" },
  { valor: "recientes", etiqueta: "Más recientes" },
  { valor: "antiguos", etiqueta: "Más antiguos" }
];

export const FILTROS_INICIALES = { existencia: true, min: null, max: null, categorias: [], orden: "" };

/** ¿Hay existencias? Con stock numérico se exige 1 o más; sin dato se usa el estado. */
export function enExistencia(producto) {
  return typeof producto.stock === "number"
    ? producto.stock >= 1
    : producto.estado !== "agotado";
}

function numeroODefecto(texto) {
  if (texto == null || texto.trim() === "") return null;
  const n = Number(texto);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Lee los filtros de la dirección (URLSearchParams). */
export function leerFiltros(params) {
  const categorias = params.getAll("cat").map((c) => c.trim()).filter(Boolean);
  // Una página de categoría (?categoria=Cocina) llega con esa categoría ya elegida.
  const unica = (params.get("categoria") ?? "").trim();
  const orden = params.get("orden") ?? "";
  return {
    orden: ORDENES.some((o) => o.valor === orden) ? orden : "",
    existencia: params.get("existencia") !== "0",
    min: numeroODefecto(params.get("min")),
    max: numeroODefecto(params.get("max")),
    categorias: categorias.length === 0 && unica ? [unica] : categorias
  };
}

/** Pone los filtros en una dirección nueva, conservando lo demás (el texto de búsqueda). */
export function escribirFiltros(paramsActuales, filtros) {
  const params = new URLSearchParams(paramsActuales);
  for (const clave of CLAVES_FILTRO) params.delete(clave);
  params.delete("categoria"); // la elección del panel reemplaza a la de la página de categoría

  params.set("f", "1");
  if (!filtros.existencia) params.set("existencia", "0");
  if (filtros.min != null) params.set("min", String(filtros.min));
  if (filtros.max != null) params.set("max", String(filtros.max));
  for (const categoria of filtros.categorias) params.append("cat", categoria);
  if (filtros.orden) params.set("orden", filtros.orden);
  return params;
}

/** ¿Algún filtro se aparta de lo que se ve por defecto? */
export function hayFiltrosActivos(filtros) {
  return (
    filtros.orden !== "" ||
    !filtros.existencia ||
    filtros.min != null ||
    filtros.max != null ||
    filtros.categorias.length > 0
  );
}

/** Aplica los filtros. Las categorías suman (basta con estar en una de ellas). */
export function aplicarFiltros(productos, filtros) {
  return productos.filter((producto) => {
    if (filtros.existencia && !enExistencia(producto)) return false;
    if (filtros.min != null && producto.precio < filtros.min) return false;
    if (filtros.max != null && producto.precio > filtros.max) return false;
    if (filtros.categorias.length > 0 && !filtros.categorias.includes(producto.categoria)) {
      return false;
    }
    return true;
  });
}

// Antigüedad: la fecha de creación; si no hay, el id (los más nuevos tienen id más alto).
const fechaDe = (p) => {
  const tiempo = Date.parse(p.fecha ?? "");
  return Number.isNaN(tiempo) ? null : tiempo;
};
function porRecientes(a, b) {
  const fa = fechaDe(a);
  const fb = fechaDe(b);
  if (fa !== null && fb !== null && fa !== fb) return fb - fa;
  return b.id - a.id;
}

// Mayor popularidad primero; los que no tienen valor (null) al final.
function porPopulares(a, b) {
  if (a.popularidad === null && b.popularidad !== null) return 1;
  if (a.popularidad !== null && b.popularidad === null) return -1;
  if (a.popularidad !== b.popularidad) return b.popularidad - a.popularidad;
  return b.id - a.id;
}

/** Devuelve una copia ordenada según el criterio de ORDENES ("" = sin cambios). */
export function ordenarProductos(productos, orden) {
  const lista = [...productos];
  switch (orden) {
    case "precio-asc": return lista.sort((a, b) => a.precio - b.precio || a.id - b.id);
    case "precio-desc": return lista.sort((a, b) => b.precio - a.precio || a.id - b.id);
    case "populares": return lista.sort(porPopulares);
    case "recientes": return lista.sort(porRecientes);
    case "antiguos": return lista.sort((a, b) => porRecientes(b, a));
    default: return lista;
  }
}

/** Precio más bajo y más alto del catálogo, redondeados hacia afuera. */
export function limitesPrecio(productos) {
  if (productos.length === 0) return { min: 0, max: 0 };
  const precios = productos.map((p) => p.precio);
  return { min: Math.floor(Math.min(...precios)), max: Math.ceil(Math.max(...precios)) };
}
