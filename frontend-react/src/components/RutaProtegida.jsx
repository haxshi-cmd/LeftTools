import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Protege una página (HU03.3): si el visitante tiene el permiso, la muestra;
 * si no (anónimo o invitado), explica por qué y ofrece iniciar sesión.
 * Los permisos se definen en utils/permisos.js.
 */
function RutaProtegida({ permiso, motivo = "Inicia sesión para ver tu perfil.", children }) {
  const { puede, esInvitado, abrirAcceso } = useAuth();

  if (puede(permiso)) return children;

  return (
    <main className="container">
      <section className="restringido" aria-labelledby="restringido-titulo">
        <h1 id="restringido-titulo">Esta sección es solo para cuentas registradas</h1>
        <p>
          {esInvitado
            ? "Estás navegando como invitado. Inicia sesión o crea una cuenta para entrar aquí."
            : "Inicia sesión o crea una cuenta para entrar aquí."}
        </p>
        <div className="restringido__acciones">
          <button
            type="button"
            className="btn btn--acento"
            onClick={() => abrirAcceso({ motivo })}
          >
            Iniciar sesión o crear cuenta
          </button>
          <Link className="btn" to="/">
            Volver al catálogo
          </Link>
        </div>
      </section>
    </main>
  );
}

export default RutaProtegida;
