import { createElement } from "react";
import { AppLayout } from "./shell.jsx";
import { AutomationPage } from "./pages/automation.jsx";
import { DashboardPage } from "./pages/dashboard.jsx";
import { IntegrationPage } from "./pages/integrations.jsx";
import { RunDetailPage, RunsPage } from "./pages/runs.jsx";

export const appRoutes = [
  {
    path: "/",
    element: createElement(AppLayout),
    children: [
      { index: true, element: createElement(DashboardPage) },
      { path: "integrations", element: createElement(IntegrationPage) },
      { path: "automation", element: createElement(AutomationPage) },
      { path: "runs", element: createElement(RunsPage) },
      { path: "runs/:id", element: createElement(RunDetailPage) },
    ],
  },
];
