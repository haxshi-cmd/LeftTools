import { useCarrito } from "../context/CarritoContext";

/**
 * Botón "Agregar al carrito".
 *  variante "tarjeta": ancho completo, pequeño (tarjetas del catálogo).
 *  variante "ficha":   grande, para la ficha del producto.
 * Si el producto ya está en el carrito muestra cuántas piezas lleva.
 */
function AgregarCarritoBoton({ producto, variante = "tarjeta", cantidad = 1, deshabilitado = false, children }) {
  const { agregar, enCarrito } = useCarrito();

  const id = producto.id ?? producto.id_producto;
  if (id == null) return null; // datos de ejemplo sin id: no se pueden comprar

  const nombre = producto.nombre || producto.name;
  const yaLleva = enCarrito(id);

  return (
    <button
      type="button"
      className={`btn-carrito btn-carrito--${variante}`}
      disabled={deshabilitado}
      aria-label={`Agregar al carrito: ${nombre}`}
      onClick={() => agregar(producto, cantidad)}
    >
      {children ?? "Agregar al carrito"}
      {yaLleva > 0 && <span className="btn-carrito__lleva"> · {yaLleva} en el carrito</span>}
    </button>
  );
}

export default AgregarCarritoBoton;
