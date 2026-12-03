import { useCallback } from "react";
import { useAuth } from "../../context/AuthContext";

/**
 * Devuelve `ejecutar(funcion)`: llama a `funcion(token)` y, si el servidor
 * responde 401 (sesión vencida), cierra la sesión y abre la ventana de acceso.
 * El error se vuelve a lanzar para que cada pantalla muestre su mensaje.
 */
export function useAdminApi() {
  const { token, sesionExpirada } = useAuth();

  return useCallback(
    async (funcion) => {
      try {
        return await funcion(token);
      } catch (err) {
        if (err.status === 401) sesionExpirada();
        throw err;
      }
    },
    [token, sesionExpirada]
  );
}

export const dinero = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
