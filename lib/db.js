// Conexión compartida a Postgres (Neon) — usada tanto por las APIs del
// sitio (categorías/productos, admin) como por el cotizador.
const { neon } = require("@neondatabase/serverless");

let sql = null;
function getSql() {
  if (!sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error("Falta DATABASE_URL en el entorno.");
    }
    sql = neon(process.env.DATABASE_URL);
  }
  return sql;
}

module.exports = { getSql };
