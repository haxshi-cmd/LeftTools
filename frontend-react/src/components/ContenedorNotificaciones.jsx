import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/notificaciones.css";

const ICONOS = { exito: "✓", info: "i", aviso: "!", error: "✕" };

/**
 * Una notificación. Se cierra sola al terminar su duración, pero se detiene
 * mientras el mouse o el teclado están sobre ella (así da tiempo de leerla
 * y de pulsar su botón). Escape la cierra.
 */
function Notificacion({ notificacion: n, onCerrar }) {
  const [encima, setEncima] = useState(false);
  const [conFoco, setConFoco] = useState(false);
  const pausada = encima || conFoco;
  const restante = useRef(n.duracion);

  useEffect(() => {
    if (!n.duracion || pausada) return undefined;
    const inicio = Date.now();
    const temporizador = setTimeout(() => onCerrar(n.id), restante.current);
    return () => {
      clearTimeout(temporizador);
      // Al pausar se guarda lo que faltaba (mínimo medio segundo al reanudar).
      restante.current = Math.max(500, restante.current - (Date.now() - inicio));
    };
  }, [n.id, n.duracion, pausada, onCerrar]);

  // Avisos y errores interrumpen al lector de pantalla; el resto espera su turno.
  const urgente = n.tipo === "aviso" || n.tipo === "error";
  const { accion } = n;

  return (
    <div
      className={`notif notif--${n.tipo}`}
      role={urgente ? "alert" : "status"}
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setConFoco(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setConFoco(false);
      }}
      onKeyDown={(e) => e.key === "Escape" && onCerrar(n.id)}
    >
      <span className="notif__icono" aria-hidden="true">{ICONOS[n.tipo]}</span>

      <div className="notif__cuerpo">
        {n.titulo && <strong className="notif__titulo">{n.titulo}</strong>}
        {n.texto && <span className="notif__texto">{n.texto}</span>}
      </div>

      <button type="button" className="notif__cerrar" aria-label="Cerrar notificación" onClick={() => onCerrar(n.id)}>
        <span aria-hidden="true">×</span>
      </button>

      {accion &&
        (accion.a ? (
          <Link className="notif__accion" to={accion.a} onClick={() => onCerrar(n.id)}>
            {accion.texto}
          </Link>
        ) : (
          <button
            type="button"
            className="notif__accion"
            onClick={() => {
              accion.alHacerClic?.();
              onCerrar(n.id);
            }}
          >
            {accion.texto}
          </button>
        ))}
    </div>
  );
}

/** Pila de notificaciones en la parte baja de la pantalla (la más nueva, abajo). */
function ContenedorNotificaciones({ notificaciones, onCerrar }) {
  if (notificaciones.length === 0) return null;

  return (
    <section className="notifs" aria-label="Notificaciones">
      {notificaciones.map((n) => (
        <Notificacion key={n.id} notificacion={n} onCerrar={onCerrar} />
      ))}
    </section>
  );
}

export default ContenedorNotificaciones;
