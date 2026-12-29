# QA Report: AI-Driven Testing Session

**Date:** 2026-12-29

## Test Method

Testing was performed through Chrome DevTools MCP against the running local application at `http://localhost:5173/`, with the backend at `http://localhost:3000/`. The browser flow was combined with the frontend Vitest suite and the existing backend test suite.

## Pages Visited

| Route | Result | Evidence |
|---|---|---|
| `/` | Loaded; integration cards, sprint controls, and recent automation are visible | [Dashboard screenshot](../work/module-18/01-dashboard.png) |
| `/integrations` | Loaded; Jira and Confluence setup states and workspace defaults are visible | [Integrations screenshot](../work/module-18/02-integrations.png) |
| `/automation` | Loaded; publishing form and submission guidance are visible | [Publish summary screenshot](../work/module-18/03-publish-summary.png) |
| `/runs` | Loaded; status and automation filters are visible; one failed run is listed | [Run history screenshot](../work/module-18/04-run-history.png) |
| `/runs/1` | Loaded; persisted run details and Confluence configuration error are visible | [Run detail screenshot](../work/module-18/05-run-details.png) |

The live backend health response was `{"status":"ok","database":"connected"}`.

## Interactive Tests Performed

1. Navigated to `/automation`.
2. Entered:
   - Jira project key: `TEAM`
   - Confluence space key: `TEAM`
   - Page title: `Module 18 QA test`
   - Summary: `Interactive browser QA submission test.`
3. Accepted the confirmation dialog.
4. Submitted the form.
5. Confirmed that all entered values remained populated.
6. Confirmed the user-visible error:
   `confluence is not configured. Set its base URL, account email, and API token.`

Evidence: [Interactive submission screenshot](../work/module-18/06-interactive-submit.png)

Additional automated coverage was added for the cancellation path: cancelling the confirmation must prevent the `fetch` call and preserve the form values.

## Bugs Found

No JavaScript application exceptions or warnings were found during the browser session.

The publishing request is expected to return HTTP 503 while Atlassian credentials are not configured. The frontend handles this by showing a visible alert and preserving the entered form values.

One `/form` route probe returned the application's React Router 404 page. `/form` is not an application route in the current prototype; the equivalent publish-summary flow is `/automation`.

## Fixes Applied

- Added an automated frontend test for cancelling publish confirmation.
- Added an explicit `localStorage` test implementation and jsdom origin configuration so UI tests run reliably.
- Added this QA report with routes, screenshots, interactive tests, browser console findings, bugs, and fixes.
- No application bug fix was required: the observed 503 and configuration message are intentional for the unconfigured local environment.

## Automated Test Status

Run the relevant suites from the repository root:

```sh
cd frontend
npm test
npm run build
```

Final results:

- Frontend: 2 Node API tests passed; 4 Vitest UI tests passed.
- Backend: 15 Node tests passed.
- Frontend production build: passed.

## Current Status

- Frontend: running and reachable on port 5173
- Backend: healthy and connected to PostgreSQL on port 3000
- Jira: not configured
- Confluence: not configured
- Database: connected
- Existing automation run: failed with `CONFLUENCE_NOT_CONFIGURED`
- Browser console: no application JavaScript exceptions or warnings
