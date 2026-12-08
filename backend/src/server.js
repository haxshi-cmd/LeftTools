require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./db");
const productosRouter = require("./routes/productos");
const adminRouter = require("./routes/admin");

const app = express();
const puerto = Number(process.env.PORT || 10000);

// En desarrollo permite probar el frontend desde otro puerto.
// En producción, limita CORS al origen exacto de la aplicación.
app.use(cors({
    origin: 'https://left-tools.vercel.app', // O pon '*' para aceptar todos durante la prueba
    credentials: true
}));
app.use(express.json({ limit: "100kb" }));

app.get("/api/estado", async (_req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ estado: "ok", baseDatos: "conectada" });
  } catch (error) {
    console.error("Error de base de datos:", error.message);
    res.status(500).json({ estado: "error", baseDatos: "no disponible" });
  }
});

app.use("/api/productos", productosRouter);

// Panel de administración (F04): exige token de un usuario con rol "administrador".
app.use("/api/admin", adminRouter);

// Rutas inexistentes y JSON mal formado: siempre responden en JSON.
app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err && (err.type === "entity.parse.failed" || err instanceof SyntaxError)) {
    return res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido." });
  }
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "La petición es demasiado grande." });
  }
  console.error(err);
  res.status(500).json({ error: "Error del servidor." });
});

app.listen(puerto, () => {
  console.log(`API LeftTools disponible en http://localhost:${puerto}`);
});