/**
 * Comunicación con el servicio de cuentas (backend/Usuarios, puerto 4000).
 * Cada función devuelve los datos o lanza un ErrorApi con un mensaje listo
 * para mostrar, el código HTTP (status) y los errores por campo (campos).
 */
const API_URL = "https://lefttools.onrender.com/api" || "http://localhost:4000/api";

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

/* ---------- Favoritos de la cuenta (F09) ---------- */

/** GET /favoritos -> { ids } (ids de producto, del más antiguo al más reciente) */
export const listarFavoritos = (token) => llamar("/favoritos", { token });

/** PUT /favoritos/:id -> { id_producto, favorito: true } (si ya estaba, también responde bien) */
export const agregarFavorito = (token, idProducto) =>
  llamar(`/favoritos/${idProducto}`, { metodo: "PUT", token });

/** DELETE /favoritos/:id -> { id_producto, favorito: false } */
export const quitarFavorito = (token, idProducto) =>
  llamar(`/favoritos/${idProducto}`, { metodo: "DELETE", token });

/** POST /favoritos/sincronizar -> { ids } agrega varios y devuelve la lista completa de la cuenta */
export const sincronizarFavoritos = (token, ids) =>
  llamar("/favoritos/sincronizar", { metodo: "POST", cuerpo: { ids }, token });

/* ---------- Pedidos y correo de confirmación (F08) ---------- */

/**
 * POST /pedidos -> { pedido, correo: { para, programado } }
 * Solo se manda QUÉ se compra ({ id, cantidad }), la dirección y de la tarjeta
 * únicamente marca, tipo y últimos 4 dígitos. El servidor pone nombres y precios,
 * registra el pedido y manda el correo de confirmación a la cuenta.
 */
export const crearPedido = (token, datos) =>
  llamar("/pedidos", { metodo: "POST", cuerpo: datos, token });
