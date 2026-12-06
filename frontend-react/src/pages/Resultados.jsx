import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PanelFiltros from "../components/PanelFiltros";
import ProductGrid from "../components/ProductGrid";
import { obtenerProductosConAgotados } from "../services/productosService";
import { buscarProductos } from "../utils/buscarProductos";
import {
  CLAVES_FILTRO, aplicarFiltros, leerFiltros, ordenarProductos
} from "../utils/filtrosProductos";

const PAGE_SIZE = 20;

/**
 * Lista de resultados para un texto. Es independiente del catálogo principal:
 * recibe un texto y muestra las tarjetas que coinciden. Más adelante este
 * mismo lugar servirá para mostrar los resultados de filtros y ordenamiento.
 */
function ListaResultados({ consulta, categoria, params }) {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    let activo = true;
    obtenerProductosConAgotados()
      .then((datos) => activo && setProductos(datos))
      .catch(() => activo && setError("No se pudieron cargar los productos."))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, []);

  if (cargando) {
    return <p className="catalog__status" role="status" aria-live="polite">Buscando…</p>;
  }
  if (error) {
    return <p className="catalog__status" role="alert">{error}</p>;
  }

  // Primero se busca por texto (o se toma todo el catálogo) y luego se aplican los filtros del panel.
  // Una página de categoría llega con esa categoría ya elegida (ver leerFiltros).
  const base = !categoria && consulta ? buscarProductos(productos, consulta) : productos;
  const filtros = leerFiltros(params);
  const resultados = ordenarProductos(aplicarFiltros(base, filtros), filtros.orden);

  if (resultados.length === 0) {
    const conFiltros = CLAVES_FILTRO.some((clave) => params.has(clave));
    const sinFiltros = new URLSearchParams(params);
    for (const clave of CLAVES_FILTRO) sinFiltros.delete(clave);
    const destino = sinFiltros.size > 0 ? `/buscar?${sinFiltros.toString()}` : "/";

    return (
      <>
        <p className="empty" role="status">
          {categoria || consulta
            ? `No se encontraron productos para «${categoria || consulta}».`
            : "No hay productos con esos filtros."}
        </p>
        {conFiltros && (
          <p className="pager">
            <Link className="btn" to={destino}>Quitar filtros</Link>
          </p>
        )}
      </>
    );
  }

  const totalPaginas = Math.ceil(resultados.length / PAGE_SIZE);
  const visibles = resultados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE);

  function irAPagina(nueva) {
    setPagina(nueva);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <p className="catalog__count" role="status">
        {resultados.length} {resultados.length === 1 ? "resultado" : "resultados"}
      </p>

      <ProductGrid products={visibles} />

      {totalPaginas > 1 && (
        <nav className="pager" aria-label="Páginas de resultados">
          <button className="btn" onClick={() => irAPagina(pagina - 1)} disabled={pagina === 1}>
            ← Anterior
          </button>
          <span>Página {pagina} de {totalPaginas}</span>
          <button className="btn" onClick={() => irAPagina(pagina + 1)} disabled={pagina === totalPaginas}>
            Siguiente →
          </button>
        </nav>
      )}
    </>
  );
}

function Resultados() {
  const [params] = useSearchParams();
  const consulta = (params.get("q") ?? "").trim();
  const categoria = (params.get("categoria") ?? "").trim();
  const filtrando = params.get("f") === "1"; // se llegó desde "Aplicar" en el panel de filtros

  return (
    <main className="container">
      <p><Link to="/">← Volver al catálogo</Link></p>
      <PanelFiltros />

      {categoria ? (
        <>
          <h1>{categoria}</h1>
          <ListaResultados key={params.toString()} categoria={categoria} params={params} />
        </>
      ) : consulta ? (
        <>
          <h1>Resultados para «{consulta}»</h1>
          {/* key: al buscar otro texto o cambiar filtros, la lista vuelve a la página 1 */}
          <ListaResultados key={params.toString()} consulta={consulta} params={params} />
        </>
      ) : filtrando ? (
        <>
          <h1>Productos filtrados</h1>
          <ListaResultados key={params.toString()} params={params} />
        </>
      ) : (
        <>
          <h1>Buscar productos</h1>
          <p className="empty">Escribe en la barra de búsqueda para encontrar productos.</p>
        </>
      )}
    </main>
  );
}

export default Resultados;
