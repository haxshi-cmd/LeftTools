"use strict";
/**
 * Acceso al panel de administración (F04).
 * El token lo emite el servicio de cuentas (backend/Usuarios) con el mismo
 * JWT_SECRET; aquí solo se verifica y se confirma EN LA BASE DE DATOS que el
 * usuario sigue existiendo y tiene rol "administrador" (así, quitar el rol
 * surte efecto de inmediato aunque el token siga vigente).
 */
const jwt = require("jsonwebtoken");
const db = require("./db");

async function requiereAdmin(req, res, next) {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) {
    console.error("Falta JWT_SECRET en backend/.env (debe ser el mismo que usa backend/Usuarios).");
    return res.status(503).json({ error: "El panel de administración no está configurado en el servidor." });
  }

  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ error: "Inicia sesión para continuar." });
  }

  let id;
  try {
    ({ id } = jwt.verify(token, secreto));
  } catch (err) {
    const expirada = err && err.name === "TokenExpiredError";
    return res.status(401).json({
      error: expirada ? "Tu sesión expiró. Inicia sesión de nuevo." : "Sesión inválida. Inicia sesión de nuevo."
    });
  }

  try {
    const { rows } = await db.query("SELECT id_usuario, rol FROM usuarios WHERE id_usuario = $1", [id]);
    if (rows.length === 0) {
      return res.status(401).json({ error: "Sesión inválida. Inicia sesión de nuevo." });
    }
    if (rows[0].rol !== "administrador") {
      return res.status(403).json({ error: "No tienes permisos de administrador." });
    }
    req.admin = rows[0];
    next();
  } catch (err) {
    console.error("Error al verificar al administrador:", err.message);
    res.status(500).json({ error: "Error del servidor." });
  }
}

module.exports = { requiereAdmin };
