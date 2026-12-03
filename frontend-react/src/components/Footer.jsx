import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="pie">
      <button
        type="button"
        className="pie__arriba"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        Volver arriba
      </button>
      <div className="pie__cuerpo">
        <p className="pie__marca">left<span>tools</span></p>
        <nav aria-label="Pie de página">
          <Link to="/">Catálogo</Link>
          <Link to="/favoritos">Favoritos</Link>
          <Link to="/carrito">Carrito</Link>
          <Link to="/perfil">Mi perfil</Link>
        </nav>
        <p className="pie__nota">Productos pensados para personas zurdas.</p>
      </div>
    </footer>
  );
}

export default Footer;
