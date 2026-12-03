import { createContext, useContext } from "react";

/**
 * Sesión de la aplicación. Valor que ofrece <AuthProvider>:
 *  estado        "anonimo" | "invitado" | "usuario"
 *  usuario, token, esAdmin        esAdmin = usuario con rol "administrador" (panel F04)
 *  puede(permiso)                 ¿este visitante puede hacer esto? (ver utils/permisos.js)
 *  abrirAcceso({ motivo, alExito }) abre la ventana de iniciar sesión / crear cuenta
 *  ingresar(respuesta, { nuevo }) guarda la sesión que devolvió la API
 *  entrarComoInvitado(), cerrarSesion(), actualizarUsuario(u), sesionExpirada()
 */
export const AuthContext = createContext(null);

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return contexto;
}
