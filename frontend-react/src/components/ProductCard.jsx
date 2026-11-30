import { useState } from "react";
import { Link } from "react-router-dom";
import FavoritoBoton from "./FavoritoBoton";

const dinero = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN"
});

/**
 * Tarjeta de producto: foto, nombre y precio. Toda la tarjeta abre la
 * ficha del producto (#/producto/:id).
 * Acepta { nombre, precio, imagen } (catálogo) o { name, price, icon }
 * (datos de ejemplo de la página de inicio).
 */
function ProductCard({ product }) {
  const [imagenFalla, setImagenFalla] = useState(false);

  const id = product.id ?? product.id_producto;
  const nombre = product.nombre || product.name;
  const precio = Number(product.precio ?? product.price) || 0;
  const imagen = product.imagen || product.imagen_url;

  return (
    <li className="card">
      <div className="thumb">
        {imagen && !imagenFalla ? (
          <img
            src={imagen}
            alt={nombre}
            loading="lazy"
            onError={() => setImagenFalla(true)}
          />
        ) : (
          <span className="thumb__fallback" aria-hidden="true">
            {product.icon || "✦"}
          </span>
        )}
        <FavoritoBoton producto={product} />
      </div>

      <div className="body">
        <h3 className="card__name" title={nombre}>
          {id != null ? (
            <Link className="card__link" to={`/producto/${id}`}>
              {nombre}
            </Link>
          ) : (
            nombre
          )}
        </h3>
        <strong className="card__price">{dinero.format(precio)}</strong>
      </div>
    </li>
  );
}

export default ProductCard;
