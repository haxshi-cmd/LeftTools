import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import SearchBar from "./SearchBar";
import { useAuth } from "../context/AuthContext";
import { useFavoritos } from "../context/FavoritosContext";
import { useCarrito } from "../context/CarritoContext";
import { obtenerProductos } from "../services/productosService";
import { agruparPorCategoria, enlaceCategoria } from "../utils/categorias";
import "../styles/global.css";
import "../styles/tienda.css";

const TEMA_KEY = "lefttools-theme";
const INTERFAZ_KEY = "lefttools-hand";

function Header() {
  const { pathname, search } = useLocation();
  const { usuario, esUsuario, esInvitado, abrirAcceso, cerrarSesion } = useAuth();
  const { total: totalFavoritos } = useFavoritos();
  const { articulos } = useCarrito();
  const [categorias, setCategorias] = useState([]);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [interfaz, setInterfaz] = useState(() => {
    const interfazInicial = localStorage.getItem(INTERFAZ_KEY) === "right" ? "right" : "left";
    document.documentElement.dataset.hand = interfazInicial;
    return interfazInicial;
  });
  const [tema, setTema] = useState(() => {
    const temaInicial = localStorage.getItem(TEMA_KEY) === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = temaInicial;
    return temaInicial;
  });

  useEffect(() => {
    if (!menuAbierto) return undefined;

    const cerrarConEscape = (event) => {
      if (event.key === "Escape") setMenuAbierto(false);
    };
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", cerrarConEscape);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [menuAbierto]);

  useEffect(() => {
    let activo = true;
    obtenerProductos()
      .then((datos) => {
        if (activo) setCategorias(agruparPorCategoria(datos).map((categoria) => categoria.nombre));
      })
      .catch(() => {
        if (activo) setCategorias([]);
      });

    return () => {
      activo = false;
    };
  }, []);

  const alternarTema = (event) => {
    const nuevoTema = tema === "dark" ? "light" : "dark";
    const raiz = document.documentElement;
    const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  const alternarInterfaz = () => {
    const nuevaInterfaz = interfaz === "left" ? "right" : "left";
    localStorage.setItem(INTERFAZ_KEY, nuevaInterfaz);
    document.documentElement.dataset.hand = nuevaInterfaz;
    setInterfaz(nuevaInterfaz);
  };

  const cerrarMenu = () => setMenuAbierto(false);
  const primerNombre = esUsuario ? usuario.nombre.split(" ")[0] : "";

  return (
    <header className="site-header">
      <div className="topbar">
        <Link className="brand" to="/">
          left<span>tools</span>
        </Link>

        <SearchBar key={pathname + search} />

        <div className="hdr-acciones">
          {esUsuario ? (
            <div className="hdr-cuenta">
              <Link className="hdr-link" to="/perfil" title={usuario.correo} aria-label="Mi perfil">
                <small>Hola, {primerNombre}</small>
                <strong>Mi perfil</strong>
              </Link>
              <button type="button" className="hdr-salir" onClick={cerrarSesion}>
                Salir
              </button>
            </div>
          ) : (
            <button type="button" className="hdr-link" onClick={() => abrirAcceso()}>
              <small>{esInvitado ? "Hola, invitado" : "Hola, inicia sesión"}</small>
              <strong>Cuenta</strong>
            </button>
          )}

          <NavLink className="hdr-link" to="/favoritos">
            <small>Mis</small>
            <strong>
              Favoritos
              {totalFavoritos > 0 && (
                <>
                  <span className="nav-badge" aria-hidden="true">{totalFavoritos}</span>
                  <span className="sr"> ({totalFavoritos} guardados)</span>
                </>
              )}
            </strong>
          </NavLink>

          <NavLink className="hdr-carrito" to="/carrito">
            <span className="hdr-carrito__icono" aria-hidden="true">🛒</span>
            <span className="hdr-carrito__n" aria-hidden="true">{articulos}</span>
            <strong>Carrito</strong>
            <span className="sr">
              ({articulos} {articulos === 1 ? "artículo" : "artículos"})
            </span>
          </NavLink>
        </div>
      </div>

      <nav className="subnav" aria-label="Categorías">
        <button
          type="button"
          className="subnav__todo"
          aria-expanded={menuAbierto}
          aria-controls="header-menu-panel"
          onClick={() => setMenuAbierto(true)}
        >
          ☰ Todo
        </button>

        <ul className="subnav__lista">
          {categorias.map((nombre) => (
            <li key={nombre}>
              <Link to={enlaceCategoria(nombre)}>{nombre}</Link>
            </li>
          ))}
        </ul>

        <div className="subnav__ajustes">
          <button
            type="button"
            className="subnav__btn"
            onClick={alternarInterfaz}
            aria-label={`Cambiar a interfaz ${interfaz === "left" ? "diestra" : "zurda"}`}
            aria-pressed={interfaz === "right"}
          >
            Interfaz: {interfaz === "left" ? "zurda" : "diestra"}
          </button>
          <button
            type="button"
            className="subnav__btn"
            onClick={alternarTema}
            aria-label={`Activar modo ${tema === "dark" ? "claro" : "oscuro"}`}
            aria-pressed={tema === "dark"}
            title={`Activar modo ${tema === "dark" ? "claro" : "oscuro"}`}
          >
            {tema === "dark" ? "🌙" : "☀️"}
          </button>
        </div>
      </nav>

      {menuAbierto && (
        <div className="menu-lateral">
          <button
            type="button"
            className="menu-lateral__fondo"
            aria-label="Cerrar menú"
            onClick={cerrarMenu}
          />

          <aside
            id="header-menu-panel"
            className="menu-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-panel-saludo"
          >
            <div className="menu-panel__cabecera">
              <span className="menu-panel__usuario" aria-hidden="true">◉</span>
              <h2 id="menu-panel-saludo">
                {esUsuario ? `Hola, ${primerNombre}` : "Hola, identifícate"}
              </h2>
              <button
                type="button"
                className="menu-panel__cerrar"
                aria-label="Cerrar menú"
                onClick={cerrarMenu}
              >
                ×
              </button>
            </div>

            <div className="menu-panel__contenido">
              <section className="menu-panel__seccion">
                <h3>Tu cuenta</h3>
                {esUsuario ? (
                  <Link to="/perfil" onClick={cerrarMenu}>Mi perfil</Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      cerrarMenu();
                      abrirAcceso();
                    }}
                  >
                    Iniciar sesión o crear cuenta
                  </button>
                )}
                <Link to="/favoritos" onClick={cerrarMenu}>Mis favoritos</Link>
                <Link to="/carrito" onClick={cerrarMenu}>Mi carrito</Link>
              </section>

              <section className="menu-panel__seccion">
                <h3>Buscar por categoría</h3>
                <Link to="/" onClick={cerrarMenu}>Ver todos los productos</Link>
                {categorias.map((nombre) => (
                  <Link
                    key={nombre}
                    to={enlaceCategoria(nombre)}
                    onClick={cerrarMenu}
                  >
                    {nombre}
                  </Link>
                ))}
              </section>

              <section className="menu-panel__seccion menu-panel__ajustes">
                <h3>Preferencias</h3>
                <button type="button" onClick={alternarInterfaz}>
                  Interfaz: {interfaz === "left" ? "zurda" : "diestra"}
                  <span aria-hidden="true">›</span>
                </button>
                <button
                  type="button"
                  onClick={alternarTema}
                  aria-pressed={tema === "dark"}
                >
                  Tema: {tema === "dark" ? "oscuro" : "claro"}
                  <span aria-hidden="true">{tema === "dark" ? "🌙" : "☀️"}</span>
                </button>
              </section>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}

export default Header;
