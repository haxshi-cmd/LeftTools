/**
 * Comunicación con el panel de administración (backend, puerto 3000: /api/admin).
 * Todas las funciones reciben el token de la sesión y devuelven los datos,
 * o lanzan un ErrorApi con un mensaje listo para mostrar, el código HTTP
 * (status) y los errores por campo (campos).
 */
import { ErrorApi } from "./authService";
import { invalidarCatalogo } from "./productosService";

const API_URL = import.meta.env.VITE_API_BACKEND_URL || "http://localhost:3000/api";

async function llamar(ruta, { metodo = "GET", cuerpo, token } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined
    });
  } catch {
    throw new ErrorApi(
      "No se pudo conectar con el servidor. Verifica que esté encendido (npm start en backend)."
    );
  }

  let datos = {};
  try {
    datos = await respuesta.json();
  } catch {
    // respuesta sin cuerpo JSON
  }

  if (!respuesta.ok) {
    throw new ErrorApi(datos.error || "Ocurrió un error. Intenta de nuevo.", {
      status: respuesta.status,
      campos: datos.campos ?? {}
    });
  }
  return datos;
}

// Después de cualquier cambio, el catálogo público se vuelve a consultar.
async function modificar(ruta, opciones) {
  const resultado = await llamar(ruta, opciones);
  invalidarCatalogo();
  return resultado;
}

/* Productos (HU04.1, HU04.2, HU04.5) */
export const listarProductos = (token) => llamar("/productos", { token }).then((r) => r.datos);
export const obtenerProducto = (token, id) => llamar(`/productos/${id}`, { token }).then((r) => r.datos);
export const crearProducto = (token, datos) => modificar("/productos", { metodo: "POST", cuerpo: datos, token });
export const actualizarProducto = (token, id, datos) =>
  modificar(`/productos/${id}`, { metodo: "PUT", cuerpo: datos, token });
export const actualizarDisponibilidad = (token, id, cambios) =>
  modificar(`/productos/${id}/disponibilidad`, { metodo: "PATCH", cuerpo: cambios, token });
export const eliminarProducto = (token, id) => modificar(`/productos/${id}`, { metodo: "DELETE", token });

/* Categorías (HU04.3) */
export const listarCategorias = (token) => llamar("/categorias", { token }).then((r) => r.datos);
export const crearCategoria = (token, datos) => modificar("/categorias", { metodo: "POST", cuerpo: datos, token });
export const actualizarCategoria = (token, id, datos) =>
  modificar(`/categorias/${id}`, { metodo: "PUT", cuerpo: datos, token });
export const eliminarCategoria = (token, id) => modificar(`/categorias/${id}`, { metodo: "DELETE", token });

/* Tiendas (HU04.4) */
export const listarTiendas = (token) => llamar("/tiendas", { token }).then((r) => r.datos);
export const obtenerTienda = (token, id) => llamar(`/tiendas/${id}`, { token }).then((r) => r.datos);
export const crearTienda = (token, datos) => modificar("/tiendas", { metodo: "POST", cuerpo: datos, token });
export const actualizarTienda = (token, id, datos) =>
  modificar(`/tiendas/${id}`, { metodo: "PUT", cuerpo: datos, token });
export const eliminarTienda = (token, id) => modificar(`/tiendas/${id}`, { metodo: "DELETE", token });
