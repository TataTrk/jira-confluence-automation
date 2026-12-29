export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("The server could not be reached. Check that the app is running.", 0, "NETWORK_ERROR");
  }

  let body;
  try {
    body = await response.json();
  } catch {
    throw new ApiError("The server returned an invalid response.", response.status, "INVALID_RESPONSE");
  }
  if (!response.ok) {
    throw new ApiError(
      body.error?.message ?? "The request failed.",
      response.status,
      body.error?.code ?? "REQUEST_FAILED",
    );
  }
  return body;
}

export function getSavedSettings() {
  try {
    return JSON.parse(localStorage.getItem("project-settings") || "{}");
  } catch {
    return {};
  }
}

export function saveSettings(settings) {
  localStorage.setItem("project-settings", JSON.stringify(settings));
}
