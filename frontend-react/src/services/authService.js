/**
 * Comunicación con el servicio de cuentas (backend/Usuarios, puerto 4000).
 * Cada función devuelve los datos o lanza un ErrorApi con un mensaje listo
 * para mostrar, el código HTTP (status) y los errores por campo (campos).
 */
const API_URL = "http://localhost:4000/api";

export class ErrorApi extends Error {
  constructor(mensaje, { status = 0, campos = {} } = {}) {
    super(mensaje);
    this.name = "ErrorApi";
    this.status = status;
    this.campos = campos;
  }
}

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
      "No se pudo conectar con el servidor de cuentas. Verifica que esté encendido (npm start en backend/Usuarios)."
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

/** POST /registro -> { mensaje, token, usuario } */
export const registrar = (datos) => llamar("/registro", { metodo: "POST", cuerpo: datos });

/** POST /login -> { token, usuario } */
export const iniciarSesion = (correo, contrasena) =>
  llamar("/login", { metodo: "POST", cuerpo: { correo, contrasena } });

/** GET /perfil -> usuario */
export const obtenerPerfil = (token) => llamar("/perfil", { token });

/** PUT /perfil -> { mensaje, usuario } (solo se actualizan los campos enviados) */
export const guardarPerfil = (token, cambios) =>
  llamar("/perfil", { metodo: "PUT", cuerpo: cambios, token });
