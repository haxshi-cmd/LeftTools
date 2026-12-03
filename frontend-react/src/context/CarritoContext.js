import { createContext, useContext } from "react";

/**
 * Carrito de compras. Valor que ofrece <CarritoProvider>:
 *  items                 líneas { id, nombre, precio, imagen, cantidad }
 *  articulos             total de piezas (suma de cantidades)
 *  subtotal, envio, total  montos en MXN
 *  agregar(producto, n)  suma n piezas (1 por defecto)
 *  cambiarCantidad(id, n) fija la cantidad; con 0 quita la línea
 *  quitar(id)            quita la línea
 *  vaciar()              deja el carrito sin productos
 *  enCarrito(id)         cantidad actual de ese producto (0 si no está)
 */
export const CarritoContext = createContext(null);

export function useCarrito() {
  const contexto = useContext(CarritoContext);
  if (!contexto) throw new Error("useCarrito debe usarse dentro de <CarritoProvider>");
  return contexto;
}
