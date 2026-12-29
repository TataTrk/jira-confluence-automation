const requestTimeoutMs = 10000;

export class IntegrationError extends Error {
  constructor(code, message, status = 503) {
    super(message);
    this.name = "IntegrationError";
    this.code = code;
    this.status = status;
  }
}

function getCredentials(provider) {
  const prefix = provider.toUpperCase();
  const baseUrl = process.env[`${prefix}_BASE_URL`];
  const email = process.env[`${prefix}_ACCOUNT_EMAIL`];
  const token = process.env[`${prefix}_API_TOKEN`];

  if (!baseUrl || !email || !token) {
    throw new IntegrationError(
      `${prefix}_NOT_CONFIGURED`,
      `${provider} is not configured. Set its base URL, account email, and API token.`,
      503,
    );
  }

  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new IntegrationError(
      `${prefix}_INVALID_CONFIGURATION`,
      `${provider} base URL must be a valid HTTPS URL.`,
      503,
    );
  }

  if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new IntegrationError(
      `${prefix}_INVALID_CONFIGURATION`,
      `${provider} base URL must use HTTPS.`,
      503,
    );
  }

  return {
    baseUrl: url.toString().replace(/\/+$/, ""),
    authorization: `Basic ${Buffer.from(`${email}:${token}`).toString("base64")}`,
  };
}

async function requestJson(provider, path, options = {}) {
  const { baseUrl, authorization } = getCredentials(provider);
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        Authorization: authorization,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
  } catch {
    throw new IntegrationError(
      `${provider.toUpperCase()}_UNAVAILABLE`,
      `${provider} could not be reached. Check the URL and network, then try again.`,
      502,
    );
  }

  if (!response.ok) {
    throw new IntegrationError(
      `${provider.toUpperCase()}_REQUEST_FAILED`,
      `${provider} rejected the request (HTTP ${response.status}). Verify permissions and configuration.`,
      502,
    );
  }

  if (response.status === 204) {
    return {};
  }
  try {
    return await response.json();
  } catch {
    throw new IntegrationError(
      `${provider.toUpperCase()}_INVALID_RESPONSE`,
      `${provider} returned an invalid response.`,
      502,
    );
  }
}

export function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function pageUrl(webui) {
  return webui
    ? new URL(webui, process.env.CONFLUENCE_BASE_URL).toString()
    : "";
}

export function createConfluenceClient() {
  return {
    async listSpaces() {
      const result = await requestJson("confluence", "/wiki/rest/api/space?limit=100");
      return (result.results ?? []).map((space) => ({
        key: space.key,
        name: space.name,
      }));
    },

    async publishProjectSummary({ existingPageId, spaceKey, title, summary }) {
      const content = `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(summary).replace(/\n/g, "<br />")}</p>`;
      if (existingPageId) {
        const existing = await requestJson(
          "confluence",
          `/wiki/rest/api/content/${encodeURIComponent(existingPageId)}?expand=version`,
        );
        const result = await requestJson(
          "confluence",
          `/wiki/rest/api/content/${encodeURIComponent(existingPageId)}`,
          {
            method: "PUT",
            body: JSON.stringify({
              id: existingPageId,
              type: "page",
              title,
              space: { key: spaceKey },
              version: { number: existing.version.number + 1 },
              body: { storage: { value: content, representation: "storage" } },
            }),
          },
        );
        return {
          id: String(result.id ?? existingPageId),
          url: pageUrl(result._links?.webui ?? existing._links?.webui),
        };
      }

      const result = await requestJson("confluence", "/wiki/rest/api/content", {
        method: "POST",
        body: JSON.stringify({
          type: "page",
          title,
          space: { key: spaceKey },
          body: { storage: { value: content, representation: "storage" } },
        }),
      });
      return {
        id: String(result.id),
        url: pageUrl(result._links?.webui),
      };
    },
  };
}
