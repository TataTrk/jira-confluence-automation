import cors from "cors";
import express from "express";
import { initializeDatabase } from "./db.js";

export function createApp(pool) {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", async (_request, response) => {
    if (!pool) {
      return response.status(503).json({
        status: "unavailable",
        database: "not_configured",
      });
    }

    try {
      await pool.query("SELECT 1");
      return response.json({
        status: "ok",
        database: "connected",
      });
    } catch (_error) {
      return response.status(503).json({
        status: "unavailable",
        database: "disconnected",
      });
    }
  });

  app.get("/api/config/status", (_request, response) => {
    return response.json({
      jira: Boolean(process.env.JIRA_BASE_URL && process.env.JIRA_API_TOKEN),
      confluence: Boolean(
        process.env.CONFLUENCE_BASE_URL && process.env.CONFLUENCE_API_TOKEN,
      ),
      database: Boolean(pool),
    });
  });

  app.post("/api/automations/initialize", async (_request, response) => {
    if (!pool) {
      return response.status(503).json({
        code: "DATABASE_NOT_CONFIGURED",
        message: "DATABASE_URL is not configured.",
      });
    }

    try {
      await initializeDatabase(pool);
      return response.status(200).json({ status: "initialized" });
    } catch (_error) {
      return response.status(503).json({
        code: "DATABASE_INITIALIZATION_FAILED",
        message: "The database schema could not be initialized.",
      });
    }
  });

  app.use((_request, response) => {
    response.status(404).json({
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
    });
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof SyntaxError && "body" in error) {
      return response.status(400).json({
        code: "INVALID_JSON",
        message: "The request body contains invalid JSON.",
      });
    }

    return response.status(500).json({
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
    });
  });

  return app;
}
