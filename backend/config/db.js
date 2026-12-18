const fs = require("node:fs");
const { Pool } = require("pg");
require('dotenv').config();

const SSL_URL_PARAMETERS = [
  "ssl",
  "sslmode",
  "sslrootcert",
  "sslcert",
  "sslkey",
  "sslpassword",
  "sslnegotiation",
  "uselibpqcompat",
];

function buildPoolConfig(env = process.env) {
  const connectionString = env.DATABASE_URL;
  const connectionUrl = connectionString ? new URL(connectionString) : null;
  const host = connectionUrl?.hostname || env.DB_HOST || "localhost";
  const sslMode = connectionUrl?.searchParams.get("sslmode")?.toLowerCase();
  const sslCaPath =
    env.DB_SSL_CA || connectionUrl?.searchParams.get("sslrootcert");
  const sslEnabled =
    env.DB_SSL === "true" ||
    (env.DB_SSL !== "false" &&
      (host.includes("aivencloud.com") ||
        ["require", "verify-ca", "verify-full"].includes(sslMode)));
  const poolConnectionUrl = connectionUrl && new URL(connectionUrl);

  if (poolConnectionUrl) {
    // pg-connection-string parses URL SSL options after explicit Pool options,
    // which otherwise replaces the supplied CA and verification settings.
    for (const parameter of SSL_URL_PARAMETERS) {
      poolConnectionUrl.searchParams.delete(parameter);
    }
  }

  return {
    ...(poolConnectionUrl
      ? { connectionString: poolConnectionUrl.toString() }
      : {
          host,
          port: Number(env.DB_PORT || 5432),
          user: env.DB_USER,
          password: env.DB_PASSWORD,
          database: env.DB_NAME,
        }),
    max: 10,
    ...(sslEnabled
      ? {
          ssl: {
            rejectUnauthorized:
              Boolean(sslCaPath) ||
              ["verify-ca", "verify-full"].includes(sslMode),
            ...(sslCaPath ? { ca: fs.readFileSync(sslCaPath, "utf8") } : {}),
          },
        }
      : {}),
  };
}

const pool = new Pool(buildPoolConfig());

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
  buildPoolConfig,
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
