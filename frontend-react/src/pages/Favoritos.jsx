import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductGrid from "../components/ProductGrid";
import { useFavoritos } from "../context/FavoritosContext";
import { obtenerProductos } from "../services/productosService";

/**
 * Mis favoritos: #/favoritos (solo con cuenta).
 * Muestra los productos guardados, el más reciente primero, con las mismas
 * tarjetas del catálogo (el corazón sigue ahí para quitarlos).
 */
function Favoritos() {
  const { ids } = useFavoritos();
  const [estado, setEstado] = useState({ cargando: true, productos: [], error: "" });

  useEffect(() => {
    let activo = true;
    obtenerProductos()
      .then((datos) => activo && setEstado({ cargando: false, productos: datos, error: "" }))
      .catch(() =>
        activo &&
        setEstado({ cargando: false, productos: [], error: "No se pudieron cargar tus favoritos." })
      );
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    const previo = document.title;
    document.title = "Mis favoritos · LeftTools";
    return () => {
      document.title = previo;
    };
  }, []);

  const { cargando, productos, error } = estado;

  let contenido;
  if (ids.length === 0) {
    contenido = (
      <div className="empty favoritos__vacio">
        <p className="favoritos__corazon" aria-hidden="true">♡</p>
        <h2>Aún no tienes favoritos</h2>
        <p>
          Toca el corazón de cualquier producto para guardarlo aquí y
          encontrarlo fácilmente después.
        </p>
        <Link className="btn btn--acento" to="/">
          Explorar el catálogo
        </Link>
      </div>
    );
  } else if (cargando) {
    contenido = (
      <p className="catalog__status" role="status" aria-live="polite">
        Cargando tus favoritos…
      </p>
    );
  } else if (error) {
    contenido = <p className="catalog__status" role="alert">{error}</p>;
  } else {
    const porId = new Map(productos.map((p) => [Number(p.id), p]));
    // Más reciente primero; se omiten los que ya no están en el catálogo.
    const guardados = [...ids].reverse().map((id) => porId.get(id)).filter(Boolean);
    const faltan = ids.length - guardados.length;

    contenido = (
      <>
        <ProductGrid products={guardados} />
        {faltan > 0 && (
          <p className="favoritos__aviso">
            {faltan === 1
              ? "1 producto que guardaste ya no está disponible en el catálogo."
              : `${faltan} productos que guardaste ya no están disponibles en el catálogo.`}
          </p>
        )}
      </>
    );
  }

  return (
    <main className="container">
      <p><Link to="/">← Volver al catálogo</Link></p>

      <header className="favoritos__cabecera">
        <p className="favoritos__eyebrow">Tu lista</p>
        <h1>Mis favoritos</h1>
        <p className="catalog__count" role="status">
          {ids.length === 0
            ? "Todavía no has guardado productos."
            : `${ids.length} ${ids.length === 1 ? "producto guardado" : "productos guardados"}`}
        </p>
      </header>

      {contenido}
    </main>
  );
}

export default Favoritos;
