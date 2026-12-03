import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Protege el panel de administración (F04): solo entra un usuario con rol
 * "administrador". Esto solo decide qué se muestra; el servidor vuelve a
 * comprobar el rol en cada petición, así que no se puede saltar desde el navegador.
 */
function RutaAdmin({ children }) {
  const { puede, esUsuario, abrirAcceso } = useAuth();

  if (puede("administrar")) return children;

  return (
    <main className="container">
      <section className="restringido" aria-labelledby="admin-restringido">
        <h1 id="admin-restringido">
          {esUsuario ? "No tienes permisos de administrador" : "Esta sección es solo para administradores"}
        </h1>
        <p>
          {esUsuario
            ? "Tu cuenta no puede abrir el panel de administración. Si crees que es un error, pídele acceso a la persona que administra LeftTools."
            : "Inicia sesión con una cuenta de administrador para entrar aquí."}
        </p>
        <div className="restringido__acciones">
          {!esUsuario && (
            <button
              type="button"
              className="btn btn--acento"
              onClick={() => abrirAcceso({ motivo: "Inicia sesión con tu cuenta de administrador." })}
            >
              Iniciar sesión
            </button>
          )}
          <Link className="btn" to="/">
            Volver al catálogo
          </Link>
        </div>
      </section>
    </main>
  );
}

export default RutaAdmin;
