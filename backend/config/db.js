const fs = require("node:fs");
const { Pool } = require("pg");
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;
const connectionUrl = connectionString ? new URL(connectionString) : null;
const host = connectionUrl?.hostname || process.env.DB_HOST || "localhost";
const sslMode = connectionUrl?.searchParams.get("sslmode")?.toLowerCase();
const sslEnabled =
  process.env.DB_SSL === "true" ||
  (process.env.DB_SSL !== "false" &&
    (host.includes("aivencloud.com") ||
      ["require", "verify-ca", "verify-full"].includes(sslMode)));
const sslCaPath = process.env.DB_SSL_CA;

const pool = new Pool({
  ...(connectionString
    ? { connectionString }
    : {
        host,
        port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
      }),
  max: 10,
  ...(sslEnabled
    ? {
        ssl: {
          rejectUnauthorized:
            Boolean(sslCaPath) || ["verify-ca", "verify-full"].includes(sslMode),
          ...(sslCaPath ? { ca: fs.readFileSync(sslCaPath, "utf8") } : {}),
        },
      }
    : {}),
});

function toPostgresPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

// Keep the existing controller query contract while using PostgreSQL's pool.
async function execute(client, sql, params = []) {
  const result = await client.query(toPostgresPlaceholders(sql), params);
  if (result.command === "SELECT") return [result.rows];

  const metadata = { affectedRows: result.rowCount || 0 };
  if (result.command === "INSERT" && result.rows.length) {
    metadata.insertId = Object.values(result.rows[0])[0];
  }
  return [metadata];
}

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

module.exports = {
  query: (sql, params) => execute(pool, sql, params),
  getConnection: async () => {
    const client = await pool.connect();
    return {
      query: (sql, params) => execute(client, sql, params),
      beginTransaction: () => client.query("BEGIN"),
      commit: () => client.query("COMMIT"),
      rollback: () => client.query("ROLLBACK"),
      release: () => client.release(),
    };
  },
  end: () => pool.end(),
};
