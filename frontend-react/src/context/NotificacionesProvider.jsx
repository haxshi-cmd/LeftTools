import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NotificacionesContext } from "./NotificacionesContext";
import ContenedorNotificaciones from "../components/ContenedorNotificaciones";
import DialogoConfirmar from "../components/DialogoConfirmar";
import {
  EVENTO_AVISO, agregarNotificacion, normalizar, quitarNotificacion
} from "../utils/notificaciones";

const SIN_CONEXION = {
  tipo: "aviso",
  clave: "conexion",
  titulo: "Sin conexión",
  texto: "Revisa tu internet. Hasta que vuelva, algunas acciones no funcionarán.",
  duracion: 0 // se queda hasta que regrese la conexión
};
const CON_CONEXION = { tipo: "exito", clave: "conexion", texto: "Conexión restablecida." };

const sinRedAlAbrir = () => typeof navigator !== "undefined" && navigator.onLine === false;

/**
 * Muestra las notificaciones (esquina inferior) y las ventanas de confirmación.
 * También avisa solo cuando se pierde o regresa la conexión a internet.
 * Va dentro del router y por fuera de los demás proveedores, para que todos puedan usarla.
 */
function NotificacionesProvider({ children }) {
  const [lista, setLista] = useState(() => (sinRedAlAbrir() ? [normalizar(SIN_CONEXION, 0)] : []));
  const [dialogo, setDialogo] = useState(null); // null = cerrado | opciones de confirmar()
  const contador = useRef(0);
  const resolver = useRef(null);
  const sinConexion = useRef(sinRedAlAbrir());

  const cerrar = useCallback((id) => setLista((actual) => quitarNotificacion(actual, id)), []);

  const notificar = useCallback((opciones) => {
    contador.current += 1;
    const nueva = normalizar(opciones, contador.current);
    if (!nueva.texto && !nueva.titulo) return null; // nada que mostrar
    setLista((actual) => agregarNotificacion(actual, nueva));
    return nueva.id;
  }, []);

  const atajos = useMemo(() => {
    const con = (tipo) => (o) => notificar({ ...(typeof o === "string" ? { texto: o } : o), tipo });
    return { exito: con("exito"), info: con("info"), aviso: con("aviso"), error: con("error") };
  }, [notificar]);

  // Confirmación: devuelve una promesa que se resuelve con true (confirmó) o false.
  const responder = useCallback((valor) => {
    resolver.current?.(valor);
    resolver.current = null;
    setDialogo(null);
  }, []);

  const confirmar = useCallback(
    (opciones) =>
      new Promise((resolve) => {
        resolver.current?.(false); // si ya había una abierta, se cancela
        resolver.current = resolve;
        setDialogo(typeof opciones === "string" ? { texto: opciones } : opciones ?? {});
      }),
    []
  );

  // Avisos pedidos desde servicios (utils/notificaciones.js → avisar) y cambios de conexión.
  useEffect(() => {
    const alAviso = (evento) => notificar(evento.detail);
    const alPerderRed = () => {
      sinConexion.current = true;
      notificar(SIN_CONEXION);
    };
    const alVolverRed = () => {
      if (!sinConexion.current) return; // no hubo corte que avisar
      sinConexion.current = false;
      notificar(CON_CONEXION);
    };

    window.addEventListener(EVENTO_AVISO, alAviso);
    window.addEventListener("offline", alPerderRed);
    window.addEventListener("online", alVolverRed);
    return () => {
      window.removeEventListener(EVENTO_AVISO, alAviso);
      window.removeEventListener("offline", alPerderRed);
      window.removeEventListener("online", alVolverRed);
    };
  }, [notificar]);

  const valor = useMemo(
    () => ({ notificar, ...atajos, cerrar, confirmar }),
    [notificar, atajos, cerrar, confirmar]
  );

  return (
    <NotificacionesContext.Provider value={valor}>
      {children}
      <ContenedorNotificaciones notificaciones={lista} onCerrar={cerrar} />
      {dialogo && <DialogoConfirmar opciones={dialogo} onResponder={responder} />}
    </NotificacionesContext.Provider>
  );
}

export default NotificacionesProvider;
