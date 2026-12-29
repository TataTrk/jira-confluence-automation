import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
const initialMigration = fileURLToPath(
  new URL("../migrations/001_initial_schema.sql", import.meta.url),
);

export function createPool(databaseUrl = process.env.DATABASE_URL) {
  if (!databaseUrl) {
    return null;
  }

  return new Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });
}

export async function initializeDatabase(pool) {
  const migrationSql = await readFile(initialMigration, "utf8");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const existing = await client.query(
      "SELECT version FROM schema_migrations WHERE version = $1",
      ["001_initial_schema"],
    );

    if (existing.rowCount === 0) {
      await client.query(migrationSql);
      await client.query(
        "INSERT INTO schema_migrations (version) VALUES ($1)",
        ["001_initial_schema"],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
