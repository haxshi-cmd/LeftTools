import { createContext, useContext } from "react";

/**
 * Favoritos de la cuenta. Valor que ofrece <FavoritosProvider>:
 *  ids                ids de producto favoritos (el más reciente al final)
 *  total              cuántos hay
 *  esFavorito(id)     ¿este producto está en favoritos?
 *  alternar(producto) lo agrega o lo quita; sin cuenta abre la ventana
 *                     de acceso y, al entrar, lo agrega
 */
export const FavoritosContext = createContext(null);

export function useFavoritos() {
  const contexto = useContext(FavoritosContext);
  if (!contexto) throw new Error("useFavoritos debe usarse dentro de <FavoritosProvider>");
  return contexto;
}
