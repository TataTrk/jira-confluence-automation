import "dotenv/config";
import { createApp } from "./app.js";
import { createPool, initializeDatabase } from "./db.js";

const pool = createPool();
const app = createApp(pool);
const port = Number(process.env.PORT || 3000);

if (pool) {
  try {
    await initializeDatabase(pool);
  } catch {
    console.error("Database initialization failed; check PostgreSQL availability and configuration.");
  }
}

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`Backend listening on port ${port}`);
});

async function shutdown() {
  server.close(async () => {
    if (pool) {
      await pool.end();
    }
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
