import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AutomationPage } from "./automation.jsx";
import { DashboardPage } from "./dashboard.jsx";
import { appRoutes } from "../routes.jsx";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

beforeEach(() => {
  const values = new Map();
  vi.stubGlobal("localStorage", {
    clear: () => values.clear(),
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  });
});

describe("dashboard UI", () => {
  it("shows empty activity and does not fetch Jira data until manual refresh", async () => {
    const fetchMock = vi.fn(async (path) => {
      if (path === "/api/health") {
        return jsonResponse({ status: "ok", database: "connected" });
      }
      if (path === "/api/config/status") {
        return jsonResponse({
          jira: { configured: false },
          confluence: { configured: false },
          database: { configured: true },
        });
      }
      return jsonResponse({ runs: [] });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    expect(await screen.findByText("No automation runs yet")).toBeTruthy();
    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual([
      "/api/health",
      "/api/config/status",
      "/api/automations/runs",
    ]);
  });
});

describe("application navigation", () => {
  it("navigates from integrations to the project summary screen", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({
      jira: { configured: false },
      confluence: { configured: false },
      database: { configured: true },
    })));
    const router = createMemoryRouter(appRoutes, { initialEntries: ["/integrations"] });
    render(<RouterProvider router={router} />);

    expect(await screen.findByRole("heading", { name: "Integrations" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Publish summary" }));
    expect(await screen.findByRole("heading", { name: "Publish project summary" })).toBeInTheDocument();
  });
});

describe("project summary form", () => {
  it("requires confirmation and preserves entered values when publishing fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi.fn(async () => jsonResponse({
      error: { code: "CONFLUENCE_NOT_CONFIGURED", message: "Confluence is not configured." },
    }, 503));
    vi.stubGlobal("fetch", fetchMock);
    render(<MemoryRouter><AutomationPage /></MemoryRouter>);

    await user.type(screen.getByLabelText("Jira project key"), "TEAM");
    await user.type(screen.getByLabelText("Confluence space key"), "SPACE");
    await user.type(screen.getByLabelText("Page title"), "Weekly summary");
    await user.type(screen.getByLabelText(/Summary/), "Project is on track.");
    await user.click(screen.getByRole("button", { name: "Publish to Confluence" }));

    expect(window.confirm).toHaveBeenCalledOnce();
    expect(await screen.findByRole("alert")).toHaveTextContent("Confluence is not configured.");
    expect(screen.getByLabelText("Jira project key")).toHaveValue("TEAM");
    expect(screen.getByLabelText("Confluence space key")).toHaveValue("SPACE");
    expect(screen.getByLabelText("Page title")).toHaveValue("Weekly summary");
    expect(screen.getByLabelText(/Summary/)).toHaveValue("Project is on track.");
  });

  it("does not submit when the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<MemoryRouter><AutomationPage /></MemoryRouter>);

    await user.type(screen.getByLabelText("Jira project key"), "TEAM");
    await user.type(screen.getByLabelText("Confluence space key"), "SPACE");
    await user.type(screen.getByLabelText("Page title"), "Cancelled summary");
    await user.type(screen.getByLabelText(/Summary/), "This must not be submitted.");
    await user.click(screen.getByRole("button", { name: "Publish to Confluence" }));

    expect(window.confirm).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Page title")).toHaveValue("Cancelled summary");
  });
});
