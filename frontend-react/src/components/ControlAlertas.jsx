import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { guardarPerfil } from "../services/authService";

/**
 * Interruptor de «Alertas de nuevos productos» en Mi perfil (F08 · HU08.1).
 * Se guarda en cuanto se cambia (no hay botón «Guardar») y, si el servidor no
 * lo acepta, el interruptor vuelve a como estaba y se avisa.
 * La preferencia vive en la cuenta (usuarios.alertas_nuevos_productos): cuando
 * el administrador registra un producto, solo reciben el correo quienes la tienen activa.
 */
function ControlAlertas({ inicial }) {
  const { token, actualizarUsuario, sesionExpirada } = useAuth();
  const { exito, error } = useNotificaciones();
  const [activas, setActivas] = useState(Boolean(inicial.alertas_nuevos_productos));
  const [guardando, setGuardando] = useState(false);

  async function cambiar(evento) {
    const quiere = evento.target.checked;
    setActivas(quiere); // se ve al instante
    setGuardando(true);
    try {
      const respuesta = await guardarPerfil(token, { alertas_nuevos_productos: quiere });
      actualizarUsuario(respuesta.usuario);
      setActivas(Boolean(respuesta.usuario.alertas_nuevos_productos));
      exito({
        clave: "alertas",
        texto: quiere ? "Alertas de nuevos productos activadas." : "Alertas de nuevos productos desactivadas."
      });
    } catch (err) {
      setActivas(!quiere); // el servidor no lo guardó: vuelve a como estaba
      if (err.status === 401) sesionExpirada();
      else error({ clave: "alertas", texto: "No se pudo guardar tu preferencia. Inténtalo de nuevo." });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <fieldset className="perfil__grupo perfil__alertas">
      <legend>Notificaciones</legend>
      <label className="interruptor">
        <input
          type="checkbox"
          role="switch"
          name="alertas_nuevos_productos"
          checked={activas}
          onChange={cambiar}
          disabled={guardando}
        />
        <span className="interruptor__texto">
          <strong>Alertas de nuevos productos</strong>
          <small>
            Te avisamos por correo a {inicial.correo} cuando agreguemos productos nuevos. Puedes
            desactivarlas cuando quieras.
          </small>
        </span>
      </label>
    </fieldset>
  );
}

export default ControlAlertas;
