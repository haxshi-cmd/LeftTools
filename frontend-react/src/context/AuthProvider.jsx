import { useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "./AuthContext";
import Login from "../components/Login";
import { puede as permitido } from "../utils/permisos";
import {
  borrarInvitado, guardarSesion, guardarUsuario, leerInvitado,
  leerSesion, limpiarSesion, marcarInvitado
} from "../utils/sesion";

/**
 * Guarda quién está usando la aplicación (nadie / invitado / usuario con cuenta)
 * y muestra la ventana de acceso cuando alguna parte de la app la pide.
 */
function AuthProvider({ children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [sesion, setSesion] = useState(leerSesion); // { token, usuario } | null
  const [invitado, setInvitado] = useState(leerInvitado);
  const [acceso, setAcceso] = useState(null); // null = cerrada | { motivo, modo, alExito }

  const estado = sesion ? "usuario" : invitado ? "invitado" : "anonimo";
  // El rol viene de la base de datos (F04). El servidor lo vuelve a comprobar en cada petición del panel.
  const esAdmin = sesion?.usuario?.rol === "administrador";

  const abrirAcceso = useCallback((opciones = {}) => {
    setAcceso({
      motivo: opciones.motivo ?? "",
      modo: opciones.modo ?? "login",
      alExito: opciones.alExito
    });
  }, []);

  const cerrarAcceso = useCallback(() => setAcceso(null), []);

  // Guarda la sesión que devolvió la API (login o registro).
  const ingresar = useCallback(
    ({ token, usuario }, { nuevo = false } = {}) => {
      guardarSesion(token, usuario);
      borrarInvitado();
      setSesion({ token, usuario });
      setInvitado(false);
      setAcceso(null);

      if (acceso?.alExito) acceso.alExito(usuario); // sigue con lo que quería hacer
      else if (nuevo) navigate("/perfil");          // cuenta nueva: a completar el perfil
    },
    [acceso, navigate]
  );

  const entrarComoInvitado = useCallback(() => {
    marcarInvitado();
    setInvitado(true);
    setAcceso(null);
  }, []);

  const cerrarSesion = useCallback(() => {
    limpiarSesion();
    setSesion(null);
    if (pathname.startsWith("/perfil") || pathname.startsWith("/admin")) navigate("/");
  }, [pathname, navigate]);

  // Después de guardar el perfil: la sesión y el almacenamiento reflejan los datos nuevos.
  const actualizarUsuario = useCallback((usuario) => {
    guardarUsuario(usuario);
    setSesion((actual) => (actual ? { ...actual, usuario } : actual));
  }, []);

  // El servidor respondió 401: el token caducó o ya no es válido.
  const sesionExpirada = useCallback(() => {
    limpiarSesion();
    setSesion(null);
    setAcceso({ motivo: "Tu sesión expiró. Inicia sesión de nuevo.", modo: "login" });
  }, []);

  const valor = useMemo(
    () => ({
      estado,
      usuario: sesion?.usuario ?? null,
      token: sesion?.token ?? null,
      esUsuario: estado === "usuario",
      esInvitado: estado === "invitado",
      esAdmin,
      puede: (permiso) => (permiso === "administrar" ? esAdmin : permitido(estado, permiso)),
      abrirAcceso,
      cerrarAcceso,
      ingresar,
      entrarComoInvitado,
      cerrarSesion,
      actualizarUsuario,
      sesionExpirada
    }),
    [estado, sesion, esAdmin, abrirAcceso, cerrarAcceso, ingresar, entrarComoInvitado, cerrarSesion, actualizarUsuario, sesionExpirada]
  );

  return (
    <AuthContext.Provider value={valor}>
      {children}
      {acceso && (
        <Login motivo={acceso.motivo} modoInicial={acceso.modo} onClose={cerrarAcceso} />
      )}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
