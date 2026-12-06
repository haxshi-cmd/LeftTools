import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header";
import Hero from "./components/Hero";
import CategoriasInicio from "./components/CategoriasInicio";
import FeaturedProducts from "./components/FeaturedProducts";
import ProductCatalog from "./components/ProductCatalog";
import PanelFiltros from "./components/PanelFiltros";
import Footer from "./components/Footer";
import ChatbotLeftTools from "./components/ChatbotLeftTools";
import RutaProtegida from "./components/RutaProtegida";
import RutaAdmin from "./components/RutaAdmin";
import Resultados from "./pages/Resultados";
import Producto from "./pages/Producto";
import Perfil from "./pages/Perfil";
import Favoritos from "./pages/Favoritos";
import Carrito from "./pages/Carrito";
import Pago from "./pages/Pago";
import Admin from "./pages/Admin";
import { obtenerDestacados } from "./services/productosService";

function App() {
  // Productos destacados (los de mayor popularidad)
  const [destacados, setDestacados] = useState([]);
  const [cargandoDestacados, setCargandoDestacados] = useState(true);
  const [errorDestacados, setErrorDestacados] = useState("");

  // Se vuelven a pedir cada vez que se entra al inicio, para ver los cambios del panel de administración.
  const { pathname } = useLocation();
  const enInicio = pathname === "/";

  useEffect(() => {
    if (!enInicio) return undefined;
    let activo = true;

    obtenerDestacados()
      .then((datos) => activo && setDestacados(datos))
      .catch(() =>
        activo && setErrorDestacados("No se pudieron cargar los productos destacados.")
      )
      .finally(() => activo && setCargandoDestacados(false));

    return () => {
      activo = false;
    };
  }, [enInicio]);

  return (
    <>
      <Header />

      <Routes>
        {/* Inicio: banner, categorías, destacados y catálogo */}
        <Route
          path="/"
          element={
            <main className="home">
              <h1 className="sr">LeftTools: tienda para personas zurdas</h1>
              <Hero />

              <div className="container home__contenido">
                <CategoriasInicio />

                <div id="destacados">
                  <FeaturedProducts
                    products={destacados}
                    loading={cargandoDestacados}
                    error={errorDestacados}
                  />
                </div>

                <section id="catalogo" className="home__catalogo">
                  <PanelFiltros />
                  <h2>Nuestros productos</h2>
                  <ProductCatalog />
                </section>
              </div>
            </main>
          }
        />

        {/* Resultados de la búsqueda (#/buscar?q=texto) o de una categoría (#/buscar?categoria=Cocina) */}
        <Route path="/buscar" element={<Resultados />} />

        {/* Ficha de un producto: #/producto/34 (F06) */}
        <Route path="/producto/:id" element={<Producto />} />

        {/* Carrito: #/carrito. Lo puede usar cualquiera; pagar requiere cuenta. */}
        <Route path="/carrito" element={<Carrito />} />

        {/* Pago: #/pago. Solo con cuenta (permiso "comprar"). */}
        <Route
          path="/pago"
          element={
            <RutaProtegida permiso="comprar" motivo="Inicia sesión o crea una cuenta para pagar.">
              <Pago />
            </RutaProtegida>
          }
        />

        {/* Mi perfil: #/perfil (F03). Solo con cuenta; invitados ven un aviso. */}
        <Route
          path="/perfil"
          element={
            <RutaProtegida permiso="ver_perfil">
              <Perfil />
            </RutaProtegida>
          }
        />

        {/* Mis favoritos: #/favoritos. Solo con cuenta; invitados ven un aviso. */}
        <Route
          path="/favoritos"
          element={
            <RutaProtegida permiso="favoritos" motivo="Inicia sesión para ver tus favoritos.">
              <Favoritos />
            </RutaProtegida>
          }
        />

        {/* Panel de administración: #/admin (F04). Solo para usuarios con rol "administrador". */}
        <Route
          path="/admin/*"
          element={
            <RutaAdmin>
              <Admin />
            </RutaAdmin>
          }
        />

        {/* Cualquier otra dirección vuelve al inicio */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Footer />
      <ChatbotLeftTools />
    </>
  );
}

export default App;
