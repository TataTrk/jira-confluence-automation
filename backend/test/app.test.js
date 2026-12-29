import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../src/app.js";

async function getJson(app, path) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`);
    return {
      status: response.status,
      body: await response.json(),
    };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("health reports not configured when no database pool exists", async () => {
  const result = await getJson(createApp(null), "/api/health");
  assert.equal(result.status, 503);
  assert.equal(result.body.status, "unavailable");
  assert.equal(result.body.database, "not_configured");
});

test("configuration status does not expose credentials", async () => {
  const previous = {
    JIRA_BASE_URL: process.env.JIRA_BASE_URL,
    JIRA_API_TOKEN: process.env.JIRA_API_TOKEN,
    CONFLUENCE_BASE_URL: process.env.CONFLUENCE_BASE_URL,
    CONFLUENCE_API_TOKEN: process.env.CONFLUENCE_API_TOKEN,
  };
  process.env.JIRA_BASE_URL = "https://jira.example.test";
  process.env.JIRA_API_TOKEN = "secret";
  process.env.CONFLUENCE_BASE_URL = "";
  process.env.CONFLUENCE_API_TOKEN = "";

  try {
    const result = await getJson(createApp(null), "/api/config/status");
    assert.equal(result.status, 200);
    assert.equal(result.body.jira, true);
    assert.equal(result.body.confluence, false);
    assert.equal(JSON.stringify(result.body).includes("secret"), false);
  } finally {
    Object.assign(process.env, previous);
  }
});

test("unknown routes return a structured 404", async () => {
  const result = await getJson(createApp(null), "/api/missing");
  assert.equal(result.status, 404);
  assert.equal(result.body.code, "NOT_FOUND");
});
