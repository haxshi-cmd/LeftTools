
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import SearchBar from "./SearchBar";
import { useAuth } from "../context/AuthContext";
import { useFavoritos } from "../context/FavoritosContext";
import { useCarrito } from "../context/CarritoContext";
import { EVENTO_CATALOGO, obtenerProductos } from "../services/productosService";
import { agruparPorCategoria, enlaceCategoria } from "../utils/categorias";
import "../styles/global.css";
import "../styles/tienda.css";

const TEMA_KEY = "lefttools-theme";

function Header() {
  const { pathname, search } = useLocation();
  const { usuario, esUsuario, esAdmin, esInvitado, abrirAcceso, cerrarSesion } = useAuth();
  const { total: totalFavoritos } = useFavoritos();
  const { articulos } = useCarrito();
  const [categorias, setCategorias] = useState([]);
  const [tema, setTema] = useState(() => {
    const temaGuardado = localStorage.getItem(TEMA_KEY);
    const temaInicial = temaGuardado === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = temaInicial;
    return temaInicial;
  });

  const alternarTema = (event) => {
    const nuevoTema = tema === "dark" ? "light" : "dark";
    const raiz = document.documentElement;
    const movimientoReducido = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    localStorage.setItem(TEMA_KEY, nuevoTema);

    const aplicarTema = () => {
      raiz.dataset.theme = nuevoTema;
      setTema(nuevoTema);
    };

    if (!document.startViewTransition || movimientoReducido) {
      aplicarTema();
      return;
    }

    const x = event.detail === 0 ? window.innerWidth / 2 : event.clientX;
    const y = event.detail === 0 ? window.innerHeight / 2 : event.clientY;

    const radio = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    raiz.style.setProperty("--theme-wave-x", `${x}px`);
    raiz.style.setProperty("--theme-wave-y", `${y}px`);
    raiz.style.setProperty("--theme-wave-radius", `${radio}px`);

    document.startViewTransition(aplicarTema);
  };

  // Las categorías salen del catálogo; se recargan cuando el panel de administración lo cambia.
  useEffect(() => {
    let activo = true;

    const cargar = () =>
      obtenerProductos()
        .then((datos) =>
          activo &&
          setCategorias(
            agruparPorCategoria(datos).map((c) => c.nombre)
          )
        )
        .catch(() => {});

    cargar();
    window.addEventListener(EVENTO_CATALOGO, cargar);

    return () => {
      activo = false;
      window.removeEventListener(EVENTO_CATALOGO, cargar);
    };
  }, []);

  const primerNombre = esUsuario ? usuario.nombre.split(" ")[0] : "";

  return (
    <header className="site-header">
      <div className="topbar">
        <Link className="brand" to="/">
          left<span>tools</span>
        </Link>

        <SearchBar key={pathname + search} />

        <div className="hdr-acciones">
          <button
            type="button"
            className="hdr-link hdr-tema"
            onClick={alternarTema}
            aria-label={`Cambiar a modo ${tema === "dark" ? "claro" : "oscuro"}`}
            title={`Cambiar a modo ${tema === "dark" ? "claro" : "oscuro"}`}
          >
            <span aria-hidden="true">{tema === "dark" ? "☀️" : "🌙"}</span>
            <strong>Tema</strong>
          </button>

          {esUsuario ? (
            <div className="hdr-cuenta">
              <Link
                className="hdr-link"
                to="/perfil"
                title={usuario.correo}
                aria-label="Mi perfil"
              >
                <small>Hola, {primerNombre}</small>
                <strong>Mi perfil</strong>
              </Link>

              {esAdmin && (
                <NavLink className="hdr-link" to="/admin">
                  <small>Panel</small>
                  <strong>Administración</strong>
                </NavLink>
              )}

              <button
                type="button"
                className="hdr-salir"
                onClick={cerrarSesion}
              >
                Salir
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="hdr-link"
              onClick={() => abrirAcceso()}
            >
              <small>
                {esInvitado ? "Hola, invitado" : "Hola, inicia sesión"}
              </small>
              <strong>Cuenta</strong>
            </button>
          )}

          <NavLink className="hdr-link" to="/favoritos">
            <small>Mis</small>
            <strong>
              Favoritos
              {totalFavoritos > 0 && (
                <>
                  <span className="nav-badge" aria-hidden="true">
                    {totalFavoritos}
                  </span>
                  <span className="sr">
                    ({totalFavoritos} guardados)
                  </span>
                </>
              )}
            </strong>
          </NavLink>

          <NavLink className="hdr-carrito" to="/carrito">
            <span className="hdr-carrito__icono" aria-hidden="true">
              🛒
            </span>
            <span className="hdr-carrito__n" aria-hidden="true">
              {articulos}
            </span>
            <strong>Carrito</strong>
            <span className="sr">
              ({articulos} {articulos === 1 ? "artículo" : "artículos"})
            </span>
          </NavLink>
        </div>
      </div>

      <nav className="subnav" aria-label="Categorías">
        <Link className="subnav__todo" to="/">
          ☰ Todo
        </Link>

        <ul className="subnav__lista">
          {categorias.map((nombre) => (
            <li key={nombre}>
              <Link to={enlaceCategoria(nombre)}>
                {nombre}
              </Link>
            </li>
          ))}
        </ul>

        <div className="subnav__ajustes">
          <button type="button" className="subnav__btn">
            Interfaz: zurda
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Header;
