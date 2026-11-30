import { useFavoritos } from "../context/FavoritosContext";
import "../styles/favoritos.css";

/**
 * Botón de corazón para guardar o quitar un producto de favoritos.
 *  variante "icono": círculo sobre la foto de la tarjeta.
 *  variante "texto": botón con texto para la ficha del producto.
 * El estado lo comunica aria-pressed; la etiqueta no cambia.
 */
function FavoritoBoton({ producto, variante = "icono" }) {
  const { esFavorito, alternar } = useFavoritos();

  const id = producto.id ?? producto.id_producto;
  if (id == null) return null; // datos de ejemplo sin id: no se pueden guardar

  const nombre = producto.nombre || producto.name;
  const activo = esFavorito(id);
  const corazon = (
    <span className="fav__corazon" aria-hidden="true">
      {activo ? "♥" : "♡"}
    </span>
  );

  if (variante === "texto") {
    return (
      <button
        type="button"
        className="btn fav-texto"
        aria-pressed={activo}
        onClick={() => alternar(producto)}
      >
        {corazon}
        Guardar en favoritos
      </button>
    );
  }

  return (
    <button
      type="button"
      className="fav"
      aria-pressed={activo}
      aria-label={`Guardar en favoritos: ${nombre}`}
      title={activo ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={() => alternar(producto)}
    >
      {corazon}
    </button>
  );
}

export default FavoritoBoton;
