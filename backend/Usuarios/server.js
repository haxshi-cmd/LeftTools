// Servicio de cuentas y perfil de LeftTools (F03).
// Instalar: npm install   |   Encender: npm start   (base de datos: Supabase / PostgreSQL)
// Configuración en el archivo .env (hay un ejemplo en .env.example).
require("dotenv").config();
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { crearLimitador } = require("./limitador");
const { crearFavoritos } = require("./favoritos");
const { crearCorreo } = require("./correo");
const { crearPedidos } = require("./pedidos");
const {
  normalizarCorreo, validarRegistro, validarPerfil, primerMensaje
} = require("./validaciones");

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("Falta JWT_SECRET en el archivo .env (usa una frase larga y secreta).");
  process.exit(1);
}
if (JWT_SECRET.length < 16) {
  console.warn("Aviso: JWT_SECRET es muy corto; usa al menos 16 caracteres.");
}

const RONDAS_BCRYPT = Number(process.env.BCRYPT_RONDAS || 10);
const JWT_EXPIRA = process.env.JWT_EXPIRA || "2h";
const limitador = crearLimitador({
  max: Number(process.env.LOGIN_MAX_INTENTOS || 5),
  bloqueoMs: Number(process.env.LOGIN_BLOQUEO_MIN || 5) * 60 * 1000
});

const app = express();

// Orígenes permitidos: cualquier localhost / 127.0.0.1 (Vite cambia de puerto
// si el 5173 está ocupado) más los que se listen en CORS_ORIGINS (separados por coma).
const origenesExtra = (process.env.CORS_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean);
const esOrigenLocal = (origen) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origen);
app.use(cors({
  origin: (origen, devolver) => devolver(null, !origen || esOrigenLocal(origen) || origenesExtra.includes(origen))
}));
app.use(express.json({ limit: "20kb" }));

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL en el archivo .env (cadena de conexión de Supabase).");
  process.exit(1);
}

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10
});

// Columnas que se leen del usuario (se pide la contraseña solo donde hace falta).
const CAMPOS =
  "id_usuario, nombre, telefono, correo, proveedor, rfcempresarial, zona, mano_dominante, nivel_escolar, rol, alertas_nuevos_productos";

// Devuelve solo los datos seguros del usuario (nunca la contraseña)
const datosPublicos = (u) => ({
  id: u.id_usuario,
  nombre: u.nombre,
  telefono: u.telefono ?? null,
  correo: u.correo,
  proveedor: Number(u.proveedor) === 1,
  rfcempresarial: u.rfcempresarial ?? null,
  zona: u.zona ?? null,
  mano_dominante: u.mano_dominante ?? null,
  nivel_escolar: u.nivel_escolar ?? null,
  rol: u.rol ?? null,
  alertas_nuevos_productos: u.alertas_nuevos_productos === true // HU08.1
});

const firmarToken = (id) => jwt.sign({ id }, JWT_SECRET, { expiresIn: JWT_EXPIRA });

// Hash de relleno: cuando el correo no existe se compara contra él para que
// responder tarde lo mismo y no revelar qué correos están registrados.
const HASH_RELLENO = bcrypt.hashSync("relleno-para-igualar-tiempos-1", RONDAS_BCRYPT);

// Comparación en tiempo constante (solo para las cuentas de prueba sin cifrar)
function textoIgual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

const errorServidor = (res, err) => {
  console.error(err);
  res.status(500).json({ error: "Error del servidor." });
};

/* ------------------------------------------------------------------ */
/* Sesión: middleware que exige "Authorization: Bearer <token>"        */
/* ------------------------------------------------------------------ */
async function requiereSesion(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ error: "Inicia sesión para continuar." });
  }

  let id;
  try {
    ({ id } = jwt.verify(token, JWT_SECRET));
  } catch (err) {
    const expirada = err && err.name === "TokenExpiredError";
    return res.status(401).json({
      error: expirada ? "Tu sesión expiró. Inicia sesión de nuevo." : "Sesión inválida. Inicia sesión de nuevo."
    });
  }

  try {
    const { rows: filas } = await db.query(`SELECT ${CAMPOS} FROM usuarios WHERE id_usuario = $1`, [id]);
    if (filas.length === 0) {
      return res.status(401).json({ error: "Sesión inválida. Inicia sesión de nuevo." });
    }
    req.usuario = filas[0];
    next();
  } catch (err) {
    errorServidor(res, err);
  }
}

app.get("/api/estado", (_req, res) => res.json({ estado: "ok" }));

/* ------------------------------------------------------------------ */
/* HU03.1 · REGISTRO                                                   */
/* ------------------------------------------------------------------ */
app.post("/api/registro", async (req, res) => {
  try {
    const { valores, errores } = validarRegistro(req.body);
    if (Object.keys(errores).length > 0) {
      return res.status(400).json({ error: primerMensaje(errores), campos: errores });
    }

    const duplicado = () =>
      res.status(409).json({
        error: "Ese correo ya está registrado.",
        campos: { correo: "Ese correo ya está registrado." }
      });

    const { rows: existe } = await db.query("SELECT id_usuario FROM usuarios WHERE correo = $1", [valores.correo]);
    if (existe.length > 0) return duplicado();

    const hash = await bcrypt.hash(valores.contrasena, RONDAS_BCRYPT);
    let insertId;
    try {
      const resultado = await db.query(
        `INSERT INTO usuarios (nombre, telefono, correo, contrasena, proveedor, rfcempresarial)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id_usuario`,
        [valores.nombre, valores.telefono, valores.correo, hash, Boolean(valores.proveedor), valores.rfcempresarial]
      );
      insertId = resultado.rows[0].id_usuario;
    } catch (err) {
      // Dos registros simultáneos con el mismo correo: la llave única de la base decide.
      if (err && err.code === "23505") return duplicado(); // violación de llave única en PostgreSQL
      throw err;
    }

    const { rows: filas } = await db.query(`SELECT ${CAMPOS} FROM usuarios WHERE id_usuario = $1`, [insertId]);
    // La cuenta queda con la sesión iniciada: no hace falta volver a escribir los datos.
    res.status(201).json({
      mensaje: "Cuenta creada.",
      token: firmarToken(insertId),
      usuario: datosPublicos(filas[0])
    });
  } catch (err) {
    errorServidor(res, err);
  }
});

/* ------------------------------------------------------------------ */
/* HU03.2 · INICIO DE SESIÓN                                           */
/* ------------------------------------------------------------------ */
app.post("/api/login", async (req, res) => {
  try {
    const { correo, contrasena } = req.body ?? {};
    // Solo texto: un objeto en lugar de texto podría alterar la consulta SQL.
    if (typeof correo !== "string" || typeof contrasena !== "string" || !correo.trim() || !contrasena) {
      return res.status(400).json({ error: "Escribe tu correo y tu contraseña." });
    }

    const correoNormal = normalizarCorreo(correo);
    const clave = `${req.ip}|${correoNormal}`;
    const espera = limitador.segundosRestantes(clave);
    if (espera > 0) {
      res.set("Retry-After", String(espera));
      return res.status(429).json({
        error: `Demasiados intentos fallidos. Intenta de nuevo en ${Math.ceil(espera / 60)} minuto(s).`
      });
    }

    const { rows: filas } = await db.query(
      `SELECT ${CAMPOS}, contrasena FROM usuarios WHERE correo = $1`,
      [correoNormal]
    );
    const usuario = filas[0];

    let ok = false;
    if (!usuario) {
      await bcrypt.compare(contrasena, HASH_RELLENO);
    } else if (usuario.contrasena.startsWith("$2")) {
      // contraseña ya encriptada con bcrypt
      ok = await bcrypt.compare(contrasena, usuario.contrasena);
    } else {
      // usuarios de prueba con contraseña en texto plano (ej. "123456"):
      // si coincide, la encriptamos ahora para que quede segura en la base
      ok = textoIgual(contrasena, usuario.contrasena);
      if (ok) {
        const hash = await bcrypt.hash(contrasena, RONDAS_BCRYPT);
        await db.query("UPDATE usuarios SET contrasena = $1 WHERE id_usuario = $2", [hash, usuario.id_usuario]);
      }
    }

    if (!ok) {
      limitador.registrarFallo(clave);
      return res.status(401).json({ error: "Correo o contraseña incorrectos." });
    }

    limitador.reiniciar(clave);
    res.json({ token: firmarToken(usuario.id_usuario), usuario: datosPublicos(usuario) });
  } catch (err) {
    errorServidor(res, err);
  }
});

/* ------------------------------------------------------------------ */
/* HU03.4 · PERFIL (ruta protegida)                                    */
/* ------------------------------------------------------------------ */
app.get("/api/perfil", requiereSesion, (req, res) => {
  res.json(datosPublicos(req.usuario));
});

// Solo se actualizan los campos que llegan en el cuerpo de la petición.
app.put("/api/perfil", requiereSesion, async (req, res) => {
  try {
    const { valores, errores } = validarPerfil(req.body);
    if (Object.keys(errores).length > 0) {
      return res.status(400).json({ error: primerMensaje(errores), campos: errores });
    }

    const columnas = Object.keys(valores); // ya filtradas por validarPerfil (lista blanca)
    if (columnas.length === 0) {
      return res.status(400).json({ error: "No hay datos para actualizar." });
    }

    await db.query(
      `UPDATE usuarios SET ${columnas.map((c, i) => `${c} = $${i + 1}`).join(", ")} WHERE id_usuario = $${columnas.length + 1}`,
      [...columnas.map((c) => valores[c]), req.usuario.id_usuario]
    );

    const { rows: filas } = await db.query(`SELECT ${CAMPOS} FROM usuarios WHERE id_usuario = $1`, [req.usuario.id_usuario]);
    res.json({ mensaje: "Perfil actualizado.", usuario: datosPublicos(filas[0]) });
  } catch (err) {
    errorServidor(res, err);
  }
});

/* ------------------------------------------------------------------ */
/* F09 · FAVORITOS (rutas protegidas; la tabla: database/005_favoritos.sql) */
/* ------------------------------------------------------------------ */
const favoritos = crearFavoritos(db);
app.get("/api/favoritos", requiereSesion, favoritos.listar);
app.post("/api/favoritos/sincronizar", requiereSesion, favoritos.sincronizar);
app.put("/api/favoritos/:id", requiereSesion, favoritos.agregar);
app.delete("/api/favoritos/:id", requiereSesion, favoritos.quitar);

/* ------------------------------------------------------------------ */
/* F08 · PEDIDOS Y CORREO DE CONFIRMACIÓN (tablas: database/006_pedidos_y_alertas.sql) */
/* ------------------------------------------------------------------ */
const pedidos = crearPedidos({
  db,
  correo: crearCorreo(),
  urlTienda: process.env.FRONTEND_URL || "http://localhost:5173",
  demo: process.env.PAGO_DEMO !== "false" // mientras no haya pasarela de pago real
});
app.post("/api/pedidos", requiereSesion, pedidos.crear);

/* ------------------------------------------------------------------ */
// Rutas inexistentes y JSON mal formado: siempre responden en JSON.
app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err && (err.type === "entity.parse.failed" || err instanceof SyntaxError)) {
    return res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido." });
  }
  errorServidor(res, err);
});

if (require.main === module) {
  const puerto = Number(process.env.PORT || 4000);
  // En Express 5 el callback recibe el error si no se pudo abrir el puerto (por ejemplo, ya está en uso).
  app.listen(puerto, (err) => {
    if (err) {
      console.error(`No se pudo usar el puerto ${puerto}: ${err.message}`);
      process.exit(1);
    }
    console.log(`API de cuentas en http://localhost:${puerto}`);
  });
}

module.exports = app;
