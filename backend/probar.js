require("dotenv").config();
const { Pool } = require("pg");

console.log("DATABASE_URL existe:", Boolean(process.env.DATABASE_URL));
if (process.env.DATABASE_URL) {
  try {
    const u = new URL(process.env.DATABASE_URL);
    console.log("Usuario:", u.username, "| Host:", u.hostname, "| Puerto:", u.port);
  } catch (e) {
    console.log("La URL no es válida (probablemente un símbolo sin codificar en la contraseña)");
  }
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

pool.query("SELECT count(*) FROM productos")
  .then((r) => console.log("Conexión OK. Productos:", r.rows[0].count))
  .catch((e) => {
    console.error("ERROR código:", e.code);
    console.error("ERROR mensaje:", e.message);
    if (e.errors) e.errors.forEach((x) => console.error(" -", x.address, x.code));
  })
  .finally(() => pool.end());