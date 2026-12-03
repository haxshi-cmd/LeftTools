import { useState } from "react";
import { Link } from "react-router-dom";
import FavoritoBoton from "./FavoritoBoton";
import AgregarCarritoBoton from "./AgregarCarritoBoton";
import { ENVIO_GRATIS_DESDE } from "../utils/carrito";
import { dinero, partirPrecio } from "../utils/dinero";

/**
 * Tarjeta de producto: foto, nombre, precio y botón de carrito. El nombre abre
 * la ficha del producto (#/producto/:id).
 * Acepta { nombre, precio, imagen } (catálogo) o { name, price, icon }
 * (datos de ejemplo).
 */
function ProductCard({ product }) {
  const [imagenFalla, setImagenFalla] = useState(false);

  const id = product.id ?? product.id_producto;
  const nombre = product.nombre || product.name;
  const precio = Number(product.precio ?? product.price) || 0;
  const imagen = product.imagen || product.imagen_url;
  const { pesos, centavos } = partirPrecio(precio);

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

        <strong className="card__price" aria-label={dinero(precio)}>
          <span aria-hidden="true">
            <span className="precio__signo">$</span>
            <span className="precio__pesos">{pesos}</span>
            <span className="precio__centavos">{centavos}</span>
          </span>
        </strong>

        {precio >= ENVIO_GRATIS_DESDE && <span className="card__envio">Envío gratis</span>}

        <AgregarCarritoBoton producto={{ ...product, id, nombre, precio, imagen }} />
      </div>
    </li>
  );
}

export default ProductCard;
