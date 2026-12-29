# Module 18 Browser QA Report

## Environment

- Frontend: `http://localhost:5173/` — reachable
- Backend: `http://localhost:3000/api/health` — `{"status":"ok","database":"connected"}`
- Jira and Confluence credentials are not configured in this local environment.
- Screenshots are full-page captures from the browser's desktop viewport.

## Shared application chrome

Present on all routes:

- Brand link: “Atlassian Project Hub home” / “Project Hub”
- Main navigation links: “Dashboard”, “Integrations”, “Publish summary”, “Run history”
- Header text: “Jira + Confluence”, “Local workspace”
- Sidebar note: “Credentials stay on the backend. Configure Atlassian access through environment variables.”
- Footer label: “LOCAL PROTOTYPE”

## Dashboard — `/`

Screenshot: [01-dashboard.png](./01-dashboard.png)

Visible text and elements:

- Heading: “Project dashboard”
- Description: “A clear view of Atlassian integration health and recent automation.”
- Link/button: “＋ Publish summary”
- Integration overview cards:
  - Jira connection — “Not Configured”, “Setup needed”, link “View integration settings”
  - Confluence connection — “Not Configured”, “Setup needed”, link “View integration settings”
  - Database — “Connected”, “1 recent runs”, link “Open run history”
- Sprint progress panel:
  - “JIRA PROJECT”, “Sprint progress”, “Refresh is manual”
  - “Project key” textbox (placeholder “e.g. TEAM”)
  - “Refresh sprint” button
  - Helper text: “Enter a Jira project key and refresh to load summary-only sprint data.”
- Recent automation panel:
  - “View all →” link
  - Table columns: Automation, Status, Started
  - One entry: “Weekly prototype update”, project “TEAM”, status “failed”, started “12/29/2026, 8:15:02 PM”, “Details →” link

## Integrations — `/integrations`

Screenshot: [02-integrations.png](./02-integrations.png)

Visible text and elements:

- Heading: “Integrations”
- Description: “Review connection readiness and choose the project and space used by this browser.”
- Jira Cloud card — “Not Configured”; instruction to set `JIRA_BASE_URL`, `JIRA_ACCOUNT_EMAIL`, and `JIRA_API_TOKEN` on the backend; “Check Jira access” button
- Confluence Cloud card — “Not Configured”; instruction to set `CONFLUENCE_BASE_URL`, `CONFLUENCE_ACCOUNT_EMAIL`, and `CONFLUENCE_API_TOKEN` on the backend; “Check Confluence access” button
- Empty state: “No integration checks run”; “Check Jira or Confluence access to confirm the backend credentials work.”
- Workspace defaults:
  - Heading: “Project and space”
  - Explanation that non-secret defaults are saved only in the browser and API tokens are configured server-side
  - “Jira project key” textbox and “Confluence space key” textbox (each placeholder “e.g. TEAM”)
  - “Save workspace defaults” button

## Publish summary — `/automation`

Screenshot: [03-publish-summary.png](./03-publish-summary.png)

Visible text and elements:

- Heading: “Publish project summary”
- Description: “Create a new Confluence page or update the page mapped to this Jira project and space.”
- Summary details form:
  - “Jira project key” textbox (placeholder “e.g. TEAM”)
  - “Confluence space key” textbox (placeholder “e.g. TEAM”)
  - “Page title” textbox (placeholder “Weekly project summary”)
  - “Summary” textarea (placeholder “Write the project summary to publish…”)
  - Character counter: “0/10,000 characters”
  - “Publish to Confluence” submit button
  - Helper text: “Publishing requires a configured Confluence connection.”
- “What happens next?” panel: Validate, Create or update, Track the result, with explanatory text
- “Review integration settings →” link

## Run history — `/runs`

Screenshot: [04-run-history.png](./04-run-history.png)

Visible text and elements:

- Heading: “Run history”
- Description: “Review automation outcomes, timestamps, and actionable failure details.”
- “Status” select: All statuses, Queued, Running, Succeeded, Failed
- “Automation” select: All automation, Project summary
- Result count: “1 result”
- Table columns: Run, Type, Status, Started, Finished
- One entry: “Run #1”, title “Weekly prototype update”, type `project-summary`, status “Failed”, started and finished “12/29/2026, 8:15:02 PM”, “Details →” link

## Run details — `/runs/1`

Screenshot: [05-run-details.png](./05-run-details.png)

Visible text and elements:

- Heading: “Run #1”
- Description: “Complete outcome and safe diagnostic details for this automation.”
- “← Back to history” link
- Outcome: “Weekly prototype update”, status “Failed”
- Details:
  - Automation type: `project-summary`
  - Jira project: `TEAM`
  - Confluence space: `TEAM`
  - Started and finished: “12/29/2026, 8:15:02 PM”
  - Error code: `CONFLUENCE_NOT_CONFIGURED`
  - Error message: “confluence is not configured. Set its base URL, account email, and API token.”

## Result

All primary application routes and the existing run detail route loaded successfully. The rendered controls and visible copy were recorded above. The existing run is failed because Confluence credentials are intentionally not configured; no external Atlassian access was attempted.

## Interactive Browser Testing

Screenshot: [06-interactive-submit.png](./06-interactive-submit.png)

Tested the main publishing flow on `/automation`:

- Navigated to the publish-summary page.
- Filled the Jira project key with `TEAM`.
- Filled the Confluence space key with `TEAM`.
- Entered the page title `Module 18 QA test`.
- Entered the summary `Interactive browser QA submission test.`
- Accepted the confirmation dialog.
- Submitted the form.
- Verified the form remained populated after submission.
- Verified the visible error:
  `confluence is not configured. Set its base URL, account email, and API token.`

Browser console check:

- No JavaScript application exceptions or warnings were detected.
- The submission returned HTTP 503 because Confluence credentials are not configured.
- The 503 response is expected in this local environment and is surfaced by the application as the visible configuration error.
