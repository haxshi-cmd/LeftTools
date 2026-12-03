import { Link, NavLink, useLocation } from "react-router-dom";
import { useState } from "react";
import SearchBar from "./SearchBar";
import { useAuth } from "../context/AuthContext";
import { useFavoritos } from "../context/FavoritosContext";
import "../styles/global.css";

const TEMA_KEY = "lefttools-theme";

function Header() {
  const { pathname, search } = useLocation();
  const { usuario, esUsuario, esInvitado, abrirAcceso, cerrarSesion } = useAuth();
  const { total: totalFavoritos } = useFavoritos();
  const [tema, setTema] = useState(() => {
    const temaGuardado = localStorage.getItem(TEMA_KEY);
    const temaInicial = temaGuardado === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = temaInicial;
    return temaInicial;
  });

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

  return (
    <header className="topbar">
      <Link className="brand" to="/">
        left<span>tools</span>
      </Link>

      <nav className="mainnav">
        <Link to="/">Catálogo</Link>
        <NavLink to="/favoritos">
          Favoritos
          {totalFavoritos > 0 && (
            <>
              <span className="nav-badge" aria-hidden="true">{totalFavoritos}</span>
              <span className="sr"> ({totalFavoritos} guardados)</span>
            </>
          )}
        </NavLink>
        <a href="/ofertas">Ofertas</a>
      </nav>

      {/* key: al cambiar de página la barra se reinicia con el texto de esa página */}
      <SearchBar key={pathname + search} />

      <div className="controls">
        <button className="btn">Interfaz: zurda</button>
        <button
          className="btn"
          type="button"
          onClick={alternarTema}
          aria-label={`Activar modo ${tema === "dark" ? "claro" : "oscuro"}`}
          aria-pressed={tema === "dark"}
          title={`Activar modo ${tema === "dark" ? "claro" : "oscuro"}`}
        >
          {tema === "dark" ? "🌙" : "☀️"}
        </button>

        {esUsuario ? (
          <>
            <Link className="btn" to="/perfil" title={usuario.correo} aria-label="Mi perfil">
              <span aria-hidden="true">👤</span>&nbsp;{usuario.nombre.split(" ")[0]}
            </Link>
            <button className="btn" onClick={cerrarSesion}>
              Salir
            </button>
          </>
        ) : (
          <>
            {esInvitado && <span className="btn btn--estado">Invitado</span>}
            <button className="btn" onClick={() => abrirAcceso()}>
              <span aria-hidden="true">👤</span>&nbsp;Ingresar
            </button>
          </>
        )}
      </div>
    </header>
  );
}

export default Header;
