import assert from "node:assert/strict";
import test from "node:test";
import { createConfluenceClient, escapeHtml } from "../src/integrations.js";
import { createJiraClient } from "../src/jira.js";

const credentialNames = [
  "JIRA_BASE_URL",
  "JIRA_ACCOUNT_EMAIL",
  "JIRA_API_TOKEN",
  "CONFLUENCE_BASE_URL",
  "CONFLUENCE_ACCOUNT_EMAIL",
  "CONFLUENCE_API_TOKEN",
];

async function withEnv(values, callback) {
  const previous = Object.fromEntries(credentialNames.map((name) => [name, process.env[name]]));
  for (const name of credentialNames) delete process.env[name];
  Object.assign(process.env, values);
  try {
    await callback();
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

async function withFetch(implementation, callback) {
  const previous = globalThis.fetch;
  globalThis.fetch = implementation;
  try {
    await callback();
  } finally {
    globalThis.fetch = previous;
  }
}

test("Jira sprint client returns aggregate status counts without exposing issue data", async () => {
  await withEnv({
    JIRA_BASE_URL: "https://jira.example.test",
    JIRA_ACCOUNT_EMAIL: "user@example.test",
    JIRA_API_TOKEN: "jira-secret",
  }, async () => {
    const calls = [];
    await withFetch(async (url, options) => {
      calls.push({ url: String(url), authorization: options.headers.Authorization });
      if (String(url).includes("/board?")) {
        return Response.json({ values: [{ id: 5 }] });
      }
      if (String(url).includes("/sprint?")) {
        return Response.json({ values: [{ id: 8, name: "Sprint 8", state: "active" }] });
      }
      const startAt = new URL(String(url)).searchParams.get("startAt");
      return Response.json({
        total: 2,
        issues: [{
          fields: {
            status: { name: startAt === "0" ? "To Do" : "Done" },
          },
        }],
      });
    }, async () => {
      const summary = await createJiraClient().getActiveSprintSummary("TEAM");
      assert.deepEqual(summary.issueCounts.byStatus, [
        { status: "To Do", count: 1 },
        { status: "Done", count: 1 },
      ]);
      assert.equal(summary.issueCounts.total, 2);
      assert.equal("issues" in summary, false);
      assert.ok(summary.refreshedAt);
    });
    assert.equal(calls.length, 4);
    assert.ok(calls.every((call) => call.authorization.includes("Basic ")));
    assert.ok(calls.every((call) => !call.url.includes("jira-secret")));
  });
});

test("Confluence publish HTML-escapes user content and returns only page metadata", async () => {
  await withEnv({
    CONFLUENCE_BASE_URL: "https://wiki.example.test",
    CONFLUENCE_ACCOUNT_EMAIL: "user@example.test",
    CONFLUENCE_API_TOKEN: "confluence-secret",
  }, async () => {
    let requestBody;
    await withFetch(async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return Response.json({
        id: "page-45",
        _links: { webui: "/wiki/spaces/TEAM/pages/45" },
      }, { status: 201 });
    }, async () => {
      const page = await createConfluenceClient().publishProjectSummary({
        spaceKey: "TEAM",
        title: "<img src=x onerror=alert(1)>",
        summary: "Ready & <script>bad</script>",
      });
      assert.equal(page.id, "page-45");
      assert.equal(page.url, "https://wiki.example.test/wiki/spaces/TEAM/pages/45");
    });
    assert.equal(
      requestBody.body.storage.value,
      "<h1>&lt;img src=x onerror=alert(1)&gt;</h1><p>Ready &amp; &lt;script&gt;bad&lt;/script&gt;</p>",
    );
    assert.equal(escapeHtml(`'quote'`), "&#39;quote&#39;");
  });
});

test("Confluence space listing returns only space keys and names", async () => {
  await withEnv({
    CONFLUENCE_BASE_URL: "https://wiki.example.test",
    CONFLUENCE_ACCOUNT_EMAIL: "user@example.test",
    CONFLUENCE_API_TOKEN: "confluence-secret",
  }, async () => {
    await withFetch(async () => Response.json({
      results: [
        { key: "TEAM", name: "Team Space", description: "not needed" },
      ],
    }), async () => {
      assert.deepEqual(await createConfluenceClient().listSpaces(), [
        { key: "TEAM", name: "Team Space" },
      ]);
    });
  });
});

test("Confluence publish updates a mapped page using the next version", async () => {
  await withEnv({
    CONFLUENCE_BASE_URL: "https://wiki.example.test",
    CONFLUENCE_ACCOUNT_EMAIL: "user@example.test",
    CONFLUENCE_API_TOKEN: "confluence-secret",
  }, async () => {
    const calls = [];
    await withFetch(async (url, options) => {
      calls.push({ url: String(url), options });
      if (!options.method) {
        return Response.json({
          id: "page-45",
          version: { number: 4 },
          _links: { webui: "/wiki/spaces/TEAM/pages/45" },
        });
      }
      return Response.json({
        id: "page-45",
        _links: { webui: "/wiki/spaces/TEAM/pages/45" },
      });
    }, async () => {
      const page = await createConfluenceClient().publishProjectSummary({
        existingPageId: "page-45",
        spaceKey: "TEAM",
        title: "Sprint review",
        summary: "Ready.",
      });
      assert.equal(page.id, "page-45");
      assert.equal(page.url, "https://wiki.example.test/wiki/spaces/TEAM/pages/45");
    });

    assert.equal(calls.length, 2);
    assert.equal(calls[1].options.method, "PUT");
    assert.equal(JSON.parse(calls[1].options.body).version.number, 5);
  });
});

test("integration clients reject insecure non-local URLs before sending credentials", async () => {
  await withEnv({
    JIRA_BASE_URL: "http://jira.example.test",
    JIRA_ACCOUNT_EMAIL: "user@example.test",
    JIRA_API_TOKEN: "secret",
  }, async () => {
    await withFetch(async () => assert.fail("Must not send credentials over HTTP"), async () => {
      await assert.rejects(createJiraClient().listProjects(), {
        code: "JIRA_INVALID_CONFIGURATION",
      });
    });
  });
});
