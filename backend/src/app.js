import express from "express";
import {
  createConfluenceClient,
  IntegrationError,
} from "./integrations.js";
import { createJiraClient } from "./jira.js";

const validRunStatuses = new Set(["queued", "running", "succeeded", "failed"]);
const validRunTypes = new Set(["project-summary"]);
const identifierPattern = /^[A-Za-z0-9_-]{1,255}$/;

function apiError(response, status, code, message) {
  return response.status(status).json({
    error: { code, message },
  });
}

function recordRun(pool, run) {
  return pool.query(
    `INSERT INTO automation_runs
       (automation_type, status, input_summary, result_summary, error_code, error_message, finished_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, automation_type, status, input_summary, result_summary,
               error_code, error_message, started_at, finished_at, created_at`,
    [
      run.type,
      run.status,
      run.input ?? null,
      run.result ?? null,
      run.errorCode ?? null,
      run.errorMessage ?? null,
      run.finishedAt ?? null,
    ],
  );
}

export function createApp(pool, integrations = {}) {
  const app = express();
  const jira = integrations.jira ?? createJiraClient();
  const confluence = integrations.confluence ?? createConfluenceClient();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", async (_request, response) => {
    if (!pool) {
      return apiError(
        response,
        503,
        "DATABASE_NOT_CONFIGURED",
        "DATABASE_URL is not configured.",
      );
    }

    try {
      await pool.query("SELECT 1");
      return response.json({ status: "ok", database: "connected" });
    } catch {
      return apiError(
        response,
        503,
        "DATABASE_UNAVAILABLE",
        "The database is unavailable. Check that PostgreSQL is running.",
      );
    }
  });

  app.get("/api/config/status", (_request, response) => {
    const jiraConfigured = Boolean(
      process.env.JIRA_BASE_URL &&
        process.env.JIRA_ACCOUNT_EMAIL &&
        process.env.JIRA_API_TOKEN,
    );
    const confluenceConfigured = Boolean(
      process.env.CONFLUENCE_BASE_URL &&
        process.env.CONFLUENCE_ACCOUNT_EMAIL &&
        process.env.CONFLUENCE_API_TOKEN,
    );

    return response.json({
      jira: { configured: jiraConfigured },
      confluence: { configured: confluenceConfigured },
      database: { configured: Boolean(pool) },
    });
  });

  app.get("/api/jira/projects", async (_request, response) => {
    try {
      const projects = await jira.listProjects();
      return response.json({ projects });
    } catch (error) {
      return respondToIntegrationError(response, error, "Jira");
    }
  });

  app.get("/api/jira/projects/:key/sprint", async (request, response) => {
    if (!identifierPattern.test(request.params.key)) {
      return apiError(response, 400, "INVALID_PROJECT_KEY", "Enter a valid Jira project key.");
    }

    try {
      const sprint = await jira.getActiveSprintSummary(request.params.key);
      return response.json({ sprint });
    } catch (error) {
      return respondToIntegrationError(response, error, "Jira");
    }
  });

  app.get("/api/confluence/spaces", async (_request, response) => {
    try {
      const spaces = await confluence.listSpaces();
      return response.json({ spaces });
    } catch (error) {
      return respondToIntegrationError(response, error, "Confluence");
    }
  });

  app.post("/api/automations/project-summary", async (request, response) => {
    if (!pool) {
      return apiError(
        response,
        503,
        "DATABASE_NOT_CONFIGURED",
        "Configure PostgreSQL before running an automation.",
      );
    }

    const { jiraProjectKey, spaceKey, title, summary } = request.body ?? {};
    const fields = { jiraProjectKey, spaceKey, title, summary };
    const invalidField = Object.entries(fields).find(
      ([, value]) => typeof value !== "string" || value.trim().length === 0,
    );

    if (invalidField) {
      return apiError(
        response,
        400,
        "VALIDATION_ERROR",
        `${invalidField[0]} is required.`,
      );
    }
    if (!identifierPattern.test(jiraProjectKey) || !identifierPattern.test(spaceKey)) {
      return apiError(
        response,
        400,
        "VALIDATION_ERROR",
        "Use letters, numbers, underscores, or hyphens for project and space keys.",
      );
    }
    if (title.trim().length > 255 || summary.trim().length > 10000) {
      return apiError(
        response,
        400,
        "VALIDATION_ERROR",
        "The title must be at most 255 characters and summary at most 10,000 characters.",
      );
    }

    const inputSummary = {
      jiraProjectKey: jiraProjectKey.trim(),
      spaceKey: spaceKey.trim(),
      title: title.trim(),
    };
    let runId;

    try {
      const started = await recordRun(pool, {
        type: "project-summary",
        status: "running",
        input: inputSummary,
      });
      runId = started.rows[0].id;

      const mapping = await pool.query(
        `SELECT confluence_page_id
           FROM project_mappings
          WHERE jira_project_key = $1 AND confluence_space_key = $2`,
        [inputSummary.jiraProjectKey, inputSummary.spaceKey],
      );
      const existingPageId = mapping.rows[0]?.confluence_page_id ?? null;
      const page = await confluence.publishProjectSummary({
        existingPageId,
        spaceKey: inputSummary.spaceKey,
        title: inputSummary.title,
        summary: summary.trim(),
      });

      await pool.query(
        `INSERT INTO project_mappings
           (jira_project_key, confluence_space_key, project_name, confluence_page_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (jira_project_key, confluence_space_key)
         DO UPDATE SET project_name = EXCLUDED.project_name,
                       confluence_page_id = EXCLUDED.confluence_page_id,
                       updated_at = NOW()`,
        [
          inputSummary.jiraProjectKey,
          inputSummary.spaceKey,
          inputSummary.title,
          page.id,
        ],
      );

      const finished = await pool.query(
        `UPDATE automation_runs
            SET status = 'succeeded', result_summary = $2, finished_at = NOW()
          WHERE id = $1
          RETURNING id, automation_type, status, input_summary, result_summary,
                    error_code, error_message, started_at, finished_at, created_at`,
        [runId, { pageId: page.id, url: page.url }],
      );
      return response.status(201).json({
        run: finished.rows[0],
        page: { id: page.id, url: page.url },
      });
    } catch (error) {
      if (runId) {
        try {
          await pool.query(
            `UPDATE automation_runs
                SET status = 'failed', error_code = $2, error_message = $3, finished_at = NOW()
              WHERE id = $1`,
            [
              runId,
              error instanceof IntegrationError ? error.code : "AUTOMATION_FAILED",
              error instanceof IntegrationError
                ? error.message
                : "The page operation could not be completed. Check database and integration availability.",
            ],
          );
        } catch {
          return apiError(
            response,
            503,
            "RUN_STATUS_UNAVAILABLE",
            "The operation failed, and its status could not be saved. Check database availability.",
          );
        }
      }

      if (error instanceof IntegrationError) {
        return apiError(response, error.status, error.code, error.message);
      }
      return apiError(
        response,
        503,
        "AUTOMATION_FAILED",
        "The page operation could not be completed. Check database and integration availability.",
      );
    }
  });

  app.get("/api/automations/runs", async (request, response) => {
    if (!pool) {
      return apiError(response, 503, "DATABASE_NOT_CONFIGURED", "Database is not configured.");
    }

    const { status, type } = request.query;
    if (status && !validRunStatuses.has(status)) {
      return apiError(response, 400, "INVALID_STATUS", "The requested run status is invalid.");
    }
    if (type && !validRunTypes.has(type)) {
      return apiError(response, 400, "INVALID_TYPE", "The requested automation type is invalid.");
    }

    const values = [];
    const conditions = [];
    if (status) {
      values.push(status);
      conditions.push(`status = $${values.length}`);
    }
    if (type) {
      values.push(type);
      conditions.push(`automation_type = $${values.length}`);
    }
    values.push(100);

    try {
      const result = await pool.query(
        `SELECT id, automation_type, status, input_summary, result_summary,
                error_code, error_message, started_at, finished_at, created_at
           FROM automation_runs
          ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
          ORDER BY created_at DESC
          LIMIT $${values.length}`,
        values,
      );
      return response.json({ runs: result.rows });
    } catch {
      return apiError(response, 503, "DATABASE_UNAVAILABLE", "Automation history is unavailable.");
    }
  });

  app.get("/api/automations/runs/:id", async (request, response) => {
    if (!pool) {
      return apiError(response, 503, "DATABASE_NOT_CONFIGURED", "Database is not configured.");
    }
    if (!/^[1-9]\d*$/.test(request.params.id)) {
      return apiError(response, 400, "INVALID_RUN_ID", "The run ID must be a positive integer.");
    }

    try {
      const result = await pool.query(
        `SELECT id, automation_type, status, input_summary, result_summary,
                error_code, error_message, started_at, finished_at, created_at
           FROM automation_runs WHERE id = $1`,
        [Number(request.params.id)],
      );
      if (result.rowCount === 0) {
        return apiError(response, 404, "RUN_NOT_FOUND", "The requested run was not found.");
      }
      return response.json({ run: result.rows[0] });
    } catch {
      return apiError(response, 503, "DATABASE_UNAVAILABLE", "Automation history is unavailable.");
    }
  });

  app.use((_request, response) => {
    apiError(response, 404, "NOT_FOUND", "The requested resource was not found.");
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof SyntaxError && "body" in error) {
      return apiError(response, 400, "INVALID_JSON", "The request body contains invalid JSON.");
    }
    if (error.type === "entity.too.large") {
      return apiError(response, 413, "BODY_TOO_LARGE", "The request body exceeds the 1 MB limit.");
    }
    return apiError(response, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
  });

  return app;
}

function respondToIntegrationError(response, error, provider) {
  if (error instanceof IntegrationError) {
    return apiError(response, error.status, error.code, error.message);
  }
  return apiError(
    response,
    503,
    `${provider.toUpperCase()}_UNAVAILABLE`,
    `${provider} is unavailable. Verify integration settings and try again.`,
  );
}
