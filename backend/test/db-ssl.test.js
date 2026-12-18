const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

process.env.DATABASE_URL =
  "postgresql://test:test@db.example.aivencloud.com:1234/defaultdb?sslmode=require";
process.env.DB_SSL_CA = "";

const { Client } = require("pg");
const { buildPoolConfig } = require("../config/db");

test("keeps the configured CA when DATABASE_URL contains sslmode", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "qurio-db-ssl-"));
  const caPath = path.join(tempDir, "ca.pem");
  fs.writeFileSync(caPath, "test-ca");

  try {
    const config = buildPoolConfig({
      DATABASE_URL:
        "postgresql://test:test@db.example.aivencloud.com:1234/defaultdb?sslmode=require&application_name=qurio",
      DB_SSL_CA: caPath,
    });
    const client = new Client(config);
    const ssl = client.connectionParameters.ssl;

    assert.equal(new URL(config.connectionString).searchParams.has("sslmode"), false);
    assert.equal(
      new URL(config.connectionString).searchParams.get("application_name"),
      "qurio",
    );
    assert.equal(ssl.rejectUnauthorized, true);
    assert.equal(ssl.ca, "test-ca");
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
