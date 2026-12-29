import assert from "node:assert/strict";
import test from "node:test";
import { initializeDatabase } from "../src/db.js";

class MigrationPool {
  applied = false;
  migrationCount = 0;
  releases = 0;

  async connect() {
    return {
      query: async (sql) => {
        if (sql.includes("SELECT version FROM schema_migrations")) {
          return {
            rowCount: this.applied ? 1 : 0,
            rows: this.applied ? [{ version: "001_initial_schema" }] : [],
          };
        }
        if (sql.includes("CREATE TABLE IF NOT EXISTS project_mappings")) {
          this.migrationCount += 1;
        }
        if (sql.includes("INSERT INTO schema_migrations")) this.applied = true;
        return { rowCount: 1, rows: [] };
      },
      release: () => { this.releases += 1; },
    };
  }
}

test("database migration is applied once and safely skipped on repeat startup", async () => {
  const pool = new MigrationPool();
  await initializeDatabase(pool);
  await initializeDatabase(pool);

  assert.equal(pool.migrationCount, 1);
  assert.equal(pool.releases, 2);
});
