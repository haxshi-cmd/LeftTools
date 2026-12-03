import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { obtenerProductos } from "../services/productosService";
import { agruparPorCategoria, enlaceCategoria } from "../utils/categorias";

function Foto({ producto }) {
  const [falla, setFalla] = useState(false);
  if (!producto.imagen || falla) {
    return <span className="catcard__foto catcard__foto--vacia" aria-hidden="true">✦</span>;
  }
  return (
    <img
      className="catcard__foto"
      src={producto.imagen}
      alt=""
      loading="lazy"
      onError={() => setFalla(true)}
    />
  );
}

/**
 * "Compra por categoría": tarjetas con fotos de los productos de cada categoría.
 * Con 4 o más productos muestra 4 fotos; con menos, una sola foto grande.
 */
function CategoriasInicio() {
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    let activo = true;
    obtenerProductos()
      .then((datos) => activo && setCategorias(agruparPorCategoria(datos).slice(0, 8)))
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  if (categorias.length === 0) return null;

  return (
    <section className="catcards" aria-labelledby="catcards-titulo">
      <h2 id="catcards-titulo" className="sr">Compra por categoría</h2>
      <ul className="catcards__lista">
        {categorias.map(({ nombre, productos }) => {
          const fotos = productos.length >= 4 ? productos.slice(0, 4) : productos.slice(0, 1);
          return (
            <li key={nombre} className="catcard">
              <h3>{nombre}</h3>
              <Link className="catcard__fotos" to={enlaceCategoria(nombre)} aria-label={`Ver ${nombre}`}>
                <span className={`catcard__rejilla catcard__rejilla--${fotos.length}`}>
                  {fotos.map((p) => (
                    <Foto key={p.id} producto={p} />
                  ))}
                </span>
              </Link>
              <Link className="catcard__mas" to={enlaceCategoria(nombre)}>
                Ver más
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default CategoriasInicio;
