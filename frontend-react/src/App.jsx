import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Header from "./components/Header";
import FeaturedProducts from "./components/FeaturedProducts";
import ProductCatalog from "./components/ProductCatalog";
import RutaProtegida from "./components/RutaProtegida";
import Resultados from "./pages/Resultados";
import Producto from "./pages/Producto";
import Perfil from "./pages/Perfil";
import Favoritos from "./pages/Favoritos";
import { useAuth } from "./context/AuthContext";
import { obtenerDestacados } from "./services/productosService";

/* --- PRODUCTOS DE EJEMPLO (ya no se usan) ---
   Eran datos escritos a mano para la sección de destacados. Ahora los
   destacados vienen de obtenerDestacados() (base de datos o, si el
   backend no está encendido, data/productos.json), ordenados por popularidad.

const products = [
  { id: 1, name: "Tijeras escolares para zurdos", category: "Útiles escolares", price: 89, rating: 4.7, isNew: true, icon: "✂️" },
  { id: 2, name: "Cuaderno con espiral", category: "Papelería", price: 65, rating: 4.5, isNew: false, icon: "📓" },
  { id: 3, name: "Ratón ergonómico para zurdos", category: "Tecnología", price: 699, rating: 4.8, isNew: true, icon: "🖱️" },
];
*/

function App() {
  const { puede, abrirAcceso } = useAuth();

  // Productos destacados (los de mayor popularidad)
  const [destacados, setDestacados] = useState([]);
  const [cargandoDestacados, setCargandoDestacados] = useState(true);
  const [errorDestacados, setErrorDestacados] = useState("");

  useEffect(() => {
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
  }, []);

  const hacerCompra = (producto) => {
    // Aquí va tu lógica real: agregar al carrito, ir al pago, etc.
    alert(`Agregaste "${producto.nombre ?? producto.name}" al carrito`);
  };

  // Se llama desde el botón "Comprar / Agregar al carrito" de cada producto.
  // Comprar requiere cuenta (ver utils/permisos.js): invitados y visitantes
  // sin sesión ven la ventana de acceso y, al entrar, la compra continúa.
  const comprar = (producto) => {
    if (!puede("comprar")) {
      abrirAcceso({
        motivo: "Inicia sesión o crea una cuenta para comprar.",
        alExito: () => hacerCompra(producto)
      });
      return;
    }
    hacerCompra(producto);
  };

  return (
    <>
      <Header />

      <Routes>
        {/* Inicio: catálogo principal (sin cambios) */}
        <Route
          path="/"
          element={
            <main className="container">
              <h1>Catálogo LeftTools</h1>

              <FeaturedProducts
                products={destacados}
                loading={cargandoDestacados}
                error={errorDestacados}
                onBuy={comprar}
              />

              <section id="catalogo">
                <h2>Nuestros productos</h2>
                <ProductCatalog onBuy={comprar} />
              </section>
            </main>
          }
        />

        {/* Resultados de la búsqueda: #/buscar?q=texto */}
        <Route path="/buscar" element={<Resultados />} />

        {/* Ficha de un producto: #/producto/34 (F06) */}
        <Route path="/producto/:id" element={<Producto />} />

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

        {/* Cualquier otra dirección vuelve al inicio */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

    </>
  );
}

export default App;