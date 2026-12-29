import { IntegrationError } from "./integrations.js";

const timeoutMs = 10000;

function getJiraConfig() {
  const { JIRA_BASE_URL: baseUrl, JIRA_ACCOUNT_EMAIL: email, JIRA_API_TOKEN: token } = process.env;
  if (!baseUrl || !email || !token) {
    throw new IntegrationError(
      "JIRA_NOT_CONFIGURED",
      "Jira is not configured. Set its base URL, account email, and API token.",
      503,
    );
  }

  let parsed;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new IntegrationError(
      "JIRA_INVALID_CONFIGURATION",
      "Jira base URL must be a valid HTTPS URL.",
      503,
    );
  }
  if (parsed.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(parsed.hostname)) {
    throw new IntegrationError("JIRA_INVALID_CONFIGURATION", "Jira base URL must use HTTPS.", 503);
  }

  return {
    baseUrl: parsed.toString().replace(/\/+$/, ""),
    authorization: `Basic ${Buffer.from(`${email}:${token}`).toString("base64")}`,
  };
}

async function jiraJson(path) {
  const { baseUrl, authorization } = getJiraConfig();
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      headers: { Accept: "application/json", Authorization: authorization },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new IntegrationError(
      "JIRA_UNAVAILABLE",
      "Jira could not be reached. Check the URL and network, then try again.",
      502,
    );
  }
  if (!response.ok) {
    throw new IntegrationError(
      "JIRA_REQUEST_FAILED",
      `Jira rejected the request (HTTP ${response.status}). Verify permissions and configuration.`,
      502,
    );
  }
  try {
    return await response.json();
  } catch {
    throw new IntegrationError("JIRA_INVALID_RESPONSE", "Jira returned an invalid response.", 502);
  }
}

export function createJiraClient() {
  return {
    async listProjects() {
      const results = await jiraJson("/rest/api/3/project");
      return results.map((project) => ({
        key: project.key,
        name: project.name,
      }));
    },

    async getActiveSprintSummary(projectKey) {
      const boards = await jiraJson(
        `/rest/agile/1.0/board?projectKeyOrId=${encodeURIComponent(projectKey)}&maxResults=50`,
      );
      const board = boards.values?.[0];
      if (!board) {
        throw new IntegrationError(
          "JIRA_BOARD_NOT_FOUND",
          "No Jira board was found for this project key.",
          404,
        );
      }

      const sprints = await jiraJson(
        `/rest/agile/1.0/board/${encodeURIComponent(board.id)}/sprint?state=active&maxResults=10`,
      );
      const sprint = sprints.values?.[0];
      if (!sprint) {
        return {
          projectKey,
          sprint: null,
          issueCounts: { total: 0, byStatus: [] },
          refreshedAt: new Date().toISOString(),
        };
      }

      const counts = new Map();
      let totalIssues = 0;
      let startAt = 0;
      const pageSize = 100;
      const countLimit = 1000;

      while (startAt < countLimit) {
        const issueResponse = await jiraJson(
          `/rest/agile/1.0/sprint/${encodeURIComponent(sprint.id)}/issue?startAt=${startAt}&maxResults=${pageSize}&fields=status`,
        );
        totalIssues = issueResponse.total ?? totalIssues;
        const issues = issueResponse.issues ?? [];
        for (const issue of issues) {
          const name = issue.fields?.status?.name ?? "Unknown";
          counts.set(name, (counts.get(name) ?? 0) + 1);
        }
        if (issues.length === 0 || startAt + issues.length >= totalIssues) break;
        startAt += issues.length;
      }

      return {
        projectKey,
        sprint: { id: sprint.id, name: sprint.name, state: sprint.state },
        issueCounts: {
          total: totalIssues,
          byStatus: [...counts.entries()].map(([status, count]) => ({ status, count })),
          truncated: totalIssues > countLimit,
        },
        refreshedAt: new Date().toISOString(),
      };
    },
  };
}
