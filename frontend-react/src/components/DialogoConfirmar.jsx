import { useEffect, useId, useRef } from "react";
import "../styles/notificaciones.css";

/**
 * Ventana de confirmación (reemplaza a window.confirm).
 * El foco empieza en «Cancelar» (la opción segura), Tab no sale de la ventana,
 * Escape o un clic fuera cancelan, y al cerrar el foco vuelve a donde estaba.
 */
function DialogoConfirmar({ opciones, onResponder }) {
  const {
    titulo = "¿Estás seguro?",
    texto = "",
    confirmar = "Aceptar",
    cancelar = "Cancelar",
    peligro = false
  } = opciones;

  const id = useId();
  const dialogo = useRef(null);
  const botonCancelar = useRef(null);

  useEffect(() => {
    const previo = document.activeElement;
    botonCancelar.current?.focus();
    return () => {
      if (previo && typeof previo.focus === "function") previo.focus();
    };
  }, []);

  const alPulsarTecla = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onResponder(false);
      return;
    }
    if (e.key !== "Tab") return;

    // El foco se queda dentro de la ventana.
    const enfocables = dialogo.current.querySelectorAll("button:not([disabled])");
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  };

  return (
    <div
      className="dlg-fondo"
      onKeyDown={alPulsarTecla}
      onMouseDown={(e) => e.target === e.currentTarget && onResponder(false)}
    >
      <div
        ref={dialogo}
        className={`dlg${peligro ? " dlg--peligro" : ""}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        aria-describedby={texto ? `${id}-texto` : undefined}
      >
        <span className="dlg__icono" aria-hidden="true">{peligro ? "!" : "?"}</span>
        <h2 id={`${id}-titulo`} className="dlg__titulo">{titulo}</h2>
        {texto && <p id={`${id}-texto`} className="dlg__texto">{texto}</p>}

        <div className="dlg__acciones">
          <button ref={botonCancelar} type="button" className="btn" onClick={() => onResponder(false)}>
            {cancelar}
          </button>
          <button
            type="button"
            className={`btn ${peligro ? "btn--peligro" : "btn--acento"}`}
            onClick={() => onResponder(true)}
          >
            {confirmar}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DialogoConfirmar;
