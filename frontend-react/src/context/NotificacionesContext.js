import { createContext, useContext } from "react";

/**
 * Avisos y confirmaciones de la aplicación. Valor que ofrece <NotificacionesProvider>:
 *  notificar({ tipo, titulo, texto, accion, clave, duracion })  → id
 *  exito(o) · info(o) · aviso(o) · error(o)   atajos (aceptan también un texto suelto)
 *  cerrar(id)
 *  confirmar({ titulo, texto, confirmar, cancelar, peligro })  → Promise<boolean>
 *      reemplaza a window.confirm con una ventana accesible y con el estilo de la tienda
 */
export const NotificacionesContext = createContext(null);

export function useNotificaciones() {
  const contexto = useContext(NotificacionesContext);
  if (!contexto) throw new Error("useNotificaciones debe usarse dentro de <NotificacionesProvider>");
  return contexto;
}
