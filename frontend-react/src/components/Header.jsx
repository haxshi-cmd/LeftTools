import { Link, NavLink, useLocation } from "react-router-dom";
import SearchBar from "./SearchBar";
import { useAuth } from "../context/AuthContext";
import { useFavoritos } from "../context/FavoritosContext";
import "../styles/global.css";
function Header() {
  const { pathname, search } = useLocation();
  const { usuario, esUsuario, esInvitado, abrirAcceso, cerrarSesion } = useAuth();
  const { total: totalFavoritos } = useFavoritos();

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
        <a href="/guia">Guía para zurdos</a>
        <a href="/ofertas">Ofertas</a>
      </nav>

      {/* key: al cambiar de página la barra se reinicia con el texto de esa página */}
      <SearchBar key={pathname + search} />

      <div className="controls">
        <button className="btn">Interfaz: zurda</button>
        <button className="btn">🌙</button>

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
