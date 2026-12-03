/**
 * Permisos de navegación (HU03.3).
 * Qué puede hacer cada tipo de visitante:
 *  - anonimo / invitado: explorar LeftTools sin cuenta.
 *  - usuario: lo anterior + perfil, compras y favoritos (acciones de cuenta).
 * Para dar o quitar acceso a algo, solo hay que editar esta tabla.
 */
const EXPLORAR = [
  "ver_catalogo", // catálogo y destacados
  "buscar",       // buscador y resultados
  "ver_ficha",    // ficha de producto, fotos y tiendas
  "ver_tiendas",
  "compartir",
  "carrito"       // agregar productos al carrito (pagar sí requiere cuenta: "comprar")
];

export const PERMISOS = {
  anonimo: EXPLORAR,
  invitado: EXPLORAR,
  usuario: [...EXPLORAR, "ver_perfil", "editar_perfil", "comprar", "favoritos"]
};

export function puede(estado, permiso) {
  return (PERMISOS[estado] ?? PERMISOS.anonimo).includes(permiso);
}
