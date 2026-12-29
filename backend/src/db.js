import pg from "pg";

const { Pool } = pg;

export function createPool(databaseUrl = process.env.DATABASE_URL) {
  if (!databaseUrl) {
    return null;
  }

  return new Pool({
    connectionString: databaseUrl,
  });
}

export async function initializeDatabase(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS project_mappings (
      id SERIAL PRIMARY KEY,
      jira_project_key VARCHAR(255) NOT NULL,
      confluence_space_key VARCHAR(255) NOT NULL,
      project_name VARCHAR(255) NOT NULL,
      confluence_page_id VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (jira_project_key, confluence_space_key)
    );

    CREATE TABLE IF NOT EXISTS automation_runs (
      id SERIAL PRIMARY KEY,
      automation_type VARCHAR(255) NOT NULL,
      status VARCHAR(32) NOT NULL,
      input_summary JSONB,
      result_summary JSONB,
      error_code VARCHAR(255),
      error_message TEXT,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      finished_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS automation_runs_status_idx
      ON automation_runs(status);
    CREATE INDEX IF NOT EXISTS automation_runs_created_at_idx
      ON automation_runs(created_at DESC);
  `);
}
