import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../src/app.js";
import { IntegrationError } from "../src/integrations.js";

async function requestJson(app, path, options = {}) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
    return {
      status: response.status,
      headers: response.headers,
      body: await response.json(),
    };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

class FakePool {
  calls = [];

  async query(sql, values = []) {
    this.calls.push({ sql, values });
    if (sql.includes("INSERT INTO automation_runs")) {
      return { rowCount: 1, rows: [{ id: 12 }] };
    }
    if (sql.includes("SELECT confluence_page_id")) {
      return { rowCount: 0, rows: [] };
    }
    if (sql.includes("UPDATE automation_runs")) {
      const succeeded = sql.includes("status = 'succeeded'");
      return {
        rowCount: 1,
        rows: [{
          id: 12,
          automation_type: "project-summary",
          status: succeeded ? "succeeded" : "failed",
          input_summary: values[1] ?? null,
          result_summary: succeeded ? values[1] : null,
          started_at: "2026-12-29T19:00:00.000Z",
          finished_at: "2026-12-29T19:01:00.000Z",
          created_at: "2026-12-29T19:00:00.000Z",
        }],
      };
    }
    if (sql.includes("FROM automation_runs")) {
      return { rowCount: 0, rows: [] };
    }
    return { rowCount: 1, rows: [] };
  }
}

const summaryInput = {
  jiraProjectKey: "TEAM",
  spaceKey: "TEAM",
  title: "Sprint review",
  summary: "Delivery is on track.",
};

test("health reports an actionable error when database is not configured", async () => {
  const result = await requestJson(createApp(null), "/api/health");
  assert.equal(result.status, 503);
  assert.equal(result.body.error.code, "DATABASE_NOT_CONFIGURED");
});

test("configuration status reports availability without returning credentials", async () => {
  const names = [
    "JIRA_BASE_URL",
    "JIRA_ACCOUNT_EMAIL",
    "JIRA_API_TOKEN",
    "CONFLUENCE_BASE_URL",
    "CONFLUENCE_ACCOUNT_EMAIL",
    "CONFLUENCE_API_TOKEN",
  ];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  Object.assign(process.env, {
    JIRA_BASE_URL: "https://jira.example.test",
    JIRA_ACCOUNT_EMAIL: "project@example.test",
    JIRA_API_TOKEN: "secret-token",
    CONFLUENCE_BASE_URL: "",
    CONFLUENCE_ACCOUNT_EMAIL: "",
    CONFLUENCE_API_TOKEN: "",
  });

  try {
    const result = await requestJson(createApp(null), "/api/config/status");
    assert.equal(result.status, 200);
    assert.equal(result.body.jira.configured, true);
    assert.equal(result.body.confluence.configured, false);
    assert.equal(JSON.stringify(result.body).includes("secret-token"), false);
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test("unknown routes return structured 404 and do not enable CORS", async () => {
  const result = await requestJson(createApp(null), "/api/missing");
  assert.equal(result.status, 404);
  assert.equal(result.body.error.code, "NOT_FOUND");
  assert.equal(result.headers.get("access-control-allow-origin"), null);
});

test("Jira project endpoint presents summary fields only", async () => {
  const app = createApp(null, {
    jira: {
      listProjects: async () => [{ key: "TEAM", name: "Team Project" }],
    },
  });
  const result = await requestJson(app, "/api/jira/projects");
  assert.deepEqual(result.body.projects, [{ key: "TEAM", name: "Team Project" }]);
});

test("Jira project key is validated before integration access", async () => {
  const app = createApp(null, {
    jira: { getActiveSprintSummary: async () => assert.fail("Should not call Jira") },
  });
  const result = await requestJson(app, "/api/jira/projects/invalid%20key/sprint");
  assert.equal(result.status, 400);
  assert.equal(result.body.error.code, "INVALID_PROJECT_KEY");
});

test("invalid summary requests are rejected before database access", async () => {
  const pool = new FakePool();
  const result = await requestJson(createApp(pool), "/api/automations/project-summary", {
    method: "POST",
    body: JSON.stringify({ ...summaryInput, title: "" }),
  });
  assert.equal(result.status, 400);
  assert.equal(result.body.error.code, "VALIDATION_ERROR");
  assert.equal(pool.calls.length, 0);
});

test("summary publish saves mapping and returns the successful run", async () => {
  const pool = new FakePool();
  const app = createApp(pool, {
    confluence: {
      publishProjectSummary: async () => ({
        id: "page-45",
        url: "https://wiki.example.test/pages/page-45",
      }),
    },
  });

  const result = await requestJson(app, "/api/automations/project-summary", {
    method: "POST",
    body: JSON.stringify(summaryInput),
  });

  assert.equal(result.status, 201);
  assert.equal(result.body.page.id, "page-45");
  assert.equal(result.body.run.status, "succeeded");
  assert.ok(pool.calls.some(({ sql }) => sql.includes("INSERT INTO project_mappings")));
});

test("Confluence failure records a failed run and returns a safe error", async () => {
  const pool = new FakePool();
  const app = createApp(pool, {
    confluence: {
      publishProjectSummary: async () => {
        throw new IntegrationError(
          "CONFLUENCE_REQUEST_FAILED",
          "Confluence rejected the request (HTTP 403). Verify permissions and configuration.",
          502,
        );
      },
    },
  });
  const result = await requestJson(app, "/api/automations/project-summary", {
    method: "POST",
    body: JSON.stringify(summaryInput),
  });
  assert.equal(result.status, 502);
  assert.equal(result.body.error.code, "CONFLUENCE_REQUEST_FAILED");
  assert.ok(pool.calls.some(({ sql }) => sql.includes("status = 'failed'")));
});

test("run filters reject unsupported statuses", async () => {
  const result = await requestJson(createApp(new FakePool()), "/api/automations/runs?status=unknown");
  assert.equal(result.status, 400);
  assert.equal(result.body.error.code, "INVALID_STATUS");
});
