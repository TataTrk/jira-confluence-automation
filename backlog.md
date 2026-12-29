# Team Impact Dashboard Implementation Backlog

## Delivery priorities

- First: business outcome management and progress summary
- Next: risk management and sponsor escalation
- Next: team pulse history and freshness
- Final: Jira integration and cross-feature dashboard integration
- Testing: concentrated in the Testing phase after implementation

Task labels: **MCP** marks Jira data retrieval that can use the existing Atlassian MCP server; **custom skill** marks bespoke dashboard implementation, safeguards, testing, and documentation, including Jira-related app behavior. No Confluence operation is specified in this backlog.

## Phase 1: Setup

- [x] Confirm the project root is `work/module03-task`. — custom skill
- [x] Preserve the existing Python standard-library runtime and virtual environment. — custom skill
- [ ] Add an application-data path outside source control and document its default location. — GitHub issues #1, #2 — custom skill
- [ ] Add SQLite database and journal/sidecar patterns to `.gitignore`. — GitHub issues #12, #14 — custom skill
- [ ] Create a database module for the application-data path, schema initialization, and connection handling. — GitHub issues #11, #15 — custom skill
- [ ] Define the single-project, outcome, outcome-update, risk, and team-pulse schemas with required indexes. — GitHub issues #10, #13 — custom skill — Approach 3
- [ ] Make schema initialization idempotent and safe to run at application startup. — GitHub issue #9 — custom skill
- [ ] Return a clear error and preserve the original database when it is inaccessible or corrupt. — GitHub issue #8 — custom skill
- [ ] Add shared ISO 8601 date/time helpers and server-side validation helpers. — GitHub issues #3, #7 — custom skill
- [ ] Separate persistence, HTTP handling, validation, and presentation concerns enough for focused tests. — GitHub issues #4, #6 — custom skill
- [ ] Preserve `main.py` calculator entry-point behavior and existing dashboard dependencies. — GitHub issue #5 — custom skill

## Phase 2: Core Features

### Business outcomes

- [ ] Implement project lookup/creation for the one-project initial release. — custom skill
- [ ] Implement create, edit, and archive operations for configurable business outcomes. — custom skill — Approach 3
- [ ] Implement dated outcome updates that retain baseline, target, current value, unit, period, owner, and context. — custom skill — Approach 3
- [ ] Validate required outcome fields, numeric values, unit/period data, and recorded update dates on the server. — custom skill
- [ ] Implement browser forms for adding, editing, and archiving outcomes. — custom skill
- [ ] Preserve form values after failed saves and display field-level or action-level validation errors. — custom skill
- [ ] Calculate latest value, direction/trend, target progress, and latest update date. — custom skill
- [ ] Render outcome history and explicit “No outcomes recorded yet” empty states. — custom skill — Approach 3

### Risks

- [ ] Implement create, edit, close/archive, and review operations for risks. — custom skill — Approach 3
- [ ] Add title, description, likelihood, impact, owner, mitigation, status, due date, escalation, and sponsor-summary fields. — custom skill
- [ ] Document and enforce the likelihood and impact scales consistently. — custom skill
- [ ] Validate risk status, required fields, due dates, and sponsor-escalation data on the server. — custom skill
- [ ] Implement browser forms for adding and editing risks. — custom skill
- [ ] Confirm close/archive actions and preserve an explicit closed state. — custom skill
- [ ] Calculate severity, sort open risks by severity, and keep escalated risks prominent. — custom skill — Approach 3
- [ ] Preserve overdue risks and never infer closure from age. — custom skill

### Team pulse

- [ ] Implement team-pulse create and history operations. — custom skill — Approach 3
- [ ] Restrict values to green, amber, red, or explicitly unavailable for delivery confidence and capacity. — custom skill
- [ ] Accept only a period/recorded date and aggregated, non-identifying summary text. — custom skill
- [ ] Reject or exclude individual names, individual responses, and person-level health fields. — custom skill
- [ ] Implement the weekly pulse entry form and dated history display. — custom skill
- [ ] Calculate current versus stale/missing pulse state using a clearly documented freshness rule. — custom skill — Approach 3
- [ ] Show stale or missing pulse data as unavailable rather than carrying an old value forward. — custom skill

### Sponsor summary

- [ ] Build a read-only summary view derived from the same project records. — custom skill
- [ ] Include outcome status, escalated/open high-severity risks, team pulse, and overall data freshness. — custom skill — Approach 3
- [ ] Exclude internal notes, person-level data, and non-sponsor-facing risk details. — custom skill
- [ ] Provide a print/review-friendly layout suitable for a product-manager-led sponsor review. — custom skill

## Phase 3: Integration

- [ ] Implement same-origin JSON endpoints for reading and updating the project overview. — custom skill
- [ ] Implement JSON endpoints for listing and saving outcomes and dated outcome updates. — custom skill — Approach 3
- [ ] Implement JSON endpoints for listing and saving or closing risks. — custom skill — Approach 3
- [ ] Implement JSON endpoints for listing and saving team-pulse entries. — custom skill — Approach 3
- [ ] Implement structured JSON success/error responses with appropriate HTTP methods and status codes. — custom skill
- [ ] Reject unsupported methods and paths and return non-sensitive actionable errors. — custom skill
- [ ] Escape all user-entered text in the HTML interface and never render it as trusted HTML. — custom skill
- [ ] Prevent browser and server persistence failures from appearing as successful writes. — custom skill
- [ ] Integrate the Business Impact, Risks, Team Pulse, and optional Sprint Progress sections into `dashboard.html`. — custom skill — Approach 3
- [ ] Add project/team label and overall last-updated freshness to the overview. — custom skill
- [ ] Keep the existing `/api/sprint` behavior and manual Refresh control available only as a supplementary view. — MCP
- [ ] Ensure missing or unavailable Jira configuration does not block manual dashboard loading or editing. — custom skill
- [ ] Keep summary-level Jira data only and confirm no issue-level details are rendered. — MCP
- [ ] Preserve the existing `ThreadingHTTPServer` and bind only to `127.0.0.1`. — custom skill
- [ ] Add responsive and accessible controls for desktop and narrow mobile layouts. — custom skill
- [ ] Add semantic headings, labels, keyboard operation, visible focus, and text alongside status colors. — custom skill
- [ ] Preserve existing calculator imports and behavior in `calculator.py` and `main.py`. — custom skill
- [ ] Add database and sidecar files to ignore rules if not already covered. — GitHub issues #12, #14 — custom skill

## Phase 4: Testing

- [ ] Add unit tests for database initialization and idempotent startup behavior. — custom skill
- [ ] Add tests for corrupt and inaccessible database handling without replacing the original file. — custom skill
- [ ] Add validation tests for every required outcome, risk, pulse, and sponsor-summary field. — custom skill — Approach 3
- [ ] Add tests for outcome history, trend calculations, target progress, and archive behavior. — custom skill — Approach 3
- [ ] Add tests for risk severity ordering, escalation, overdue state, and close/archive behavior. — custom skill — Approach 3
- [ ] Add tests that invalid team-pulse values and person-identifying fields are rejected. — custom skill
- [ ] Add tests for stale and missing pulse values. — custom skill
- [ ] Add HTTP tests for CRUD/list operations, unsupported paths, status codes, and structured errors. — custom skill — Approach 3
- [ ] Add tests proving server-side failures do not report successful writes. — custom skill
- [ ] Add browser-facing tests or focused DOM checks for empty states, validation errors, and sponsor-summary filtering. — custom skill
- [ ] Add tests proving manual data remains usable when Jira settings are missing or Jira requests fail. — custom skill
- [ ] Add tests proving user-entered text is escaped and Jira secrets are never returned or logged. — custom skill
- [ ] Add tests for the existing Jira sprint summary and manual Refresh behavior. — custom skill
- [ ] Add regression tests for all existing calculator operations and edge cases. — custom skill — Approach 3
- [ ] Run the complete `python -m unittest` suite and resolve failures. — custom skill — Approach 3 — Task definition: files: all `test*.py` and application Python files discovered by unittest; check: execute `python -m unittest` and resolve every failure without changing unrelated behavior; output: pass/fail summary listing total tests, failures, and errors, with a short resolved-failure summary in Markdown.
- [ ] Perform a local smoke test at `http://127.0.0.1:8000`, including a restart and database-persistence check. — custom skill
- [ ] Verify that the server never listens on a non-loopback address. — custom skill
- [ ] Verify the final dashboard on a typical desktop viewport and a narrow mobile viewport. — custom skill

## Phase 5: Documentation

- [ ] Update `README.md` with setup, virtual-environment activation, and dashboard startup instructions. — custom skill
- [ ] Document the SQLite application-data path and explain that database files are not source-controlled. — custom skill
- [ ] Document outcome, risk, pulse, archive, and sponsor-review workflows. — custom skill
- [ ] Document accepted likelihood/impact scales and green/amber/red pulse semantics. — custom skill
- [ ] Document Jira configuration and confirm it remains optional and read-only. — custom skill
- [ ] Document backup and restore expectations before using the dashboard as the sole project record. — custom skill
- [ ] Document local-only access, loopback binding, credential handling, privacy boundaries, and secrets in environment variables. — custom skill
- [ ] Document that the team pulse is aggregate-only and must not contain individual health or identifying data. — custom skill
- [ ] Document database failure behavior and troubleshooting for invalid configuration or inaccessible storage. — custom skill
- [ ] Update requirements or remove obsolete sprint-only wording once the dashboard is expanded. — custom skill
- [ ] Record restart, smoke-test, and manual test steps in the final project documentation. — custom skill
