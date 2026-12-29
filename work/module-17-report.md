# Module 17 Completion Report

## Specification Contents
# Jira-Confluence Automation Specification

## 1. Overview

Jira-Confluence Automation is a local web application for creating and maintaining Atlassian project information. It uses a React 18 and Vite frontend, an Express backend, PostgreSQL persistence, and Docker Compose for local operation.

The first release prioritizes reliable project automation, clear status reporting, and safe handling of Jira and Confluence credentials. It does not provide public hosting or self-service administration.

## 2. Goals

- Automate routine Jira and Confluence publishing workflows.
- Show the status of Jira projects and related Confluence pages.
- Reduce manual copying of project and delivery information between systems.
- Keep credentials and external API operations on the backend.
- Provide actionable validation and integration errors.

## 3. Users

| User | Responsibilities |
|---|---|
| Project manager | Configure integration connections and review automation status |
| Engineering lead | Start or schedule delivery reports and review Jira status |
| Team member | View project summaries and supported automation results |
| Administrator | Manage environment configuration and database operations |

## 4. User Stories

### 4.1 Configure Atlassian Integration

As an administrator, I can configure Jira and Confluence connection values through environment variables so credentials are not stored in browser code or source control.

Acceptance criteria:

- Jira base URL, account email, and API token are read by the backend.
- Confluence base URL and credentials are read by the backend.
- Missing configuration produces a clear, non-sensitive error.
- Secrets are never returned by API responses or written to application logs.

### 4.2 View Jira Project Status

As a project manager, I can view a Jira project's current issues and sprint summary so I can review delivery status.

Acceptance criteria:

- The UI lists project name, active sprint, issue counts by status, and refresh time.
- Jira requests are made only by the backend.
- Jira unavailable or missing configuration does not crash the application.
- Refresh is explicit; the application does not continuously poll Jira.

### 4.3 Generate a Confluence Project Page

As a project manager, I can request creation or update of a Confluence page from validated project data.

Acceptance criteria:

- The request includes page title, space, summary content, and source data.
- Required fields and Confluence identifiers are validated on the backend.
- Successful writes return the created or updated page identifier and URL.
- Failed writes preserve the user's submitted values and show the integration error.

### 4.4 Review Automation Runs

As a team member, I can view automation run history and outcomes to determine whether a task succeeded.

Acceptance criteria:

- Each run identifies its type, status, start time, finish time, and optional result summary.
- Failure details are actionable and do not expose credentials or authorization headers.
- Runs can be filtered by status and type.

## 5. UI Screens

### Dashboard

- Integration health for Jira and Confluence.
- Current Jira project and sprint summary.
- Recent automation runs.
- Explicit unavailable, loading, empty, and error states.

### Integration Configuration

- Jira base URL and project key.
- Confluence base URL and space key.
- Configuration status and validation actions.
- No secret values are shown after configuration.

### Automation

- Supported automation types.
- Input form with server-side validation.
- Confirmation before create or update operations.
- Run result and resulting external page link.

### Run History

- Sortable and filterable list of automation runs.
- Status badges with text labels.
- Drill-down view for a run summary and error details.

## 6. API

All endpoints use same-origin JSON requests.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Report application and database readiness |
| `GET` | `/api/config/status` | Report whether integrations are configured |
| `GET` | `/api/jira/projects` | List accessible Jira projects |
| `GET` | `/api/jira/projects/:key/sprint` | Read active sprint summary |
| `GET` | `/api/confluence/spaces` | List accessible Confluence spaces |
| `POST` | `/api/automations/project-summary` | Create or update a project summary page |
| `GET` | `/api/automations/runs` | List automation run history |
| `GET` | `/api/automations/runs/:id` | Read one automation run |

API responses use appropriate HTTP status codes and structured JSON errors containing a stable code and actionable message.

## 7. Data Model

### Integration configuration

- `id`
- `provider` (`jira` or `confluence`)
- `base_url`
- `external_account_identifier`
- `is_enabled`
- `created_at`
- `updated_at`

Secrets are stored in environment variables, not in PostgreSQL.

### Automation run

- `id`
- `automation_type`
- `status` (`queued`, `running`, `succeeded`, `failed`)
- `input_summary`
- `result_summary`
- `error_code`
- `error_message`
- `started_at`
- `finished_at`
- `created_at`

### Project mapping

- `id`
- `jira_project_key`
- `confluence_space_key`
- `project_name`
- `confluence_page_id`
- `created_at`
- `updated_at`

## 8. Database

- PostgreSQL is the system of record for mappings and automation history.
- Database migrations run automatically or through an explicit, idempotent startup command.
- Database credentials are supplied through environment variables.
- Database storage is managed in a Docker volume and is not committed to source control.
- Corrupt or unavailable storage produces a clear readiness error and does not silently recreate or erase data.
- Timestamps use ISO 8601 values or PostgreSQL UTC timestamps.

## 9. Docker and Runtime

### Services

- `frontend`: Vite development or production build
- `backend`: Express API server
- `postgres`: PostgreSQL database

### Environment

- `.env.example` documents required and optional variables.
- Development services may run with Compose.
- The frontend uses a development proxy or same-origin production route to reach the backend.
- Production deployment must use HTTPS and secret management appropriate to the host.

## 10. Non-Functional Requirements

- The backend validates all request bodies and external identifiers.
- The application does not log secrets, authorization headers, or raw request bodies.
- Jira and Confluence operations are isolated from database transaction failures.
- Integration operations have bounded retries and explicit timeouts.
- User-entered content is escaped and never rendered as trusted HTML.
- Forms preserve values after a failed request.
- Destructive operations require confirmation.
- The UI supports desktop and narrow mobile viewports.
- Controls are keyboard operable and include visible focus and accessible labels.
- API and database errors return explicit status and do not appear successful.

## 11. Acceptance Criteria

1. Docker Compose starts the frontend, backend, and PostgreSQL services.
2. Database migrations initialize tables once and safely remain idempotent.
3. Missing Jira or Confluence configuration produces explicit setup errors.
4. Jira project and sprint data are read only through backend endpoints.
5. Confluence content creation or update uses validated inputs and records the resulting run.
6. Automation run history persists across backend restarts.
7. Failed integration requests do not update run status or page mappings as successful.
8. Secrets are absent from browser code, API responses, source-controlled files, and logs.
9. The UI provides loading, empty, success, and failure states.
10. Automated tests cover API validation, database operations, integration failure handling, and critical UI flows.

## Commit History
d74bfb7 feat: complete prototype per specification.
9d9fc0f Implement backend setup and PostgreSQL foundation
37d68d6 Add SpecKit clarifications, plan, and tasks
02100cc Add SpecKit constitution and specification
39620f5 report 16
6ca67e0 chore: project skeleton for prototype
f10300a solution
6eb4e29 Add unittest validation workflow
de913e5 fix
b9b6dc4 next step
40fab8c Record GitHub issues in backlog
914698f Add project README
0599cbd mcp
74e3c44 Add backlog.md

## Commit Count
14

## Project Files
.env.example
.gitignore
.vscode/mcp.json
README.md
backend/.dockerignore
backend/Dockerfile
backend/migrations/001_initial_schema.sql
backend/package-lock.json
backend/package.json
backend/src/app.js
backend/src/db.js
backend/src/integrations.js
backend/src/jira.js
backend/src/server.js
backend/test/app.test.js
backend/test/db.test.js
backend/test/integrations.test.js
backlog.md
docker-compose.yml
frontend/.dockerignore
frontend/Dockerfile
frontend/index.html
frontend/package-lock.json
frontend/package.json
frontend/src/api.js
frontend/src/main.jsx
frontend/src/pages/app.ui.test.jsx
frontend/src/pages/automation.jsx
frontend/src/pages/dashboard.jsx
frontend/src/pages/integrations.jsx
frontend/src/pages/runs.jsx
frontend/src/routes.jsx
frontend/src/shell.jsx
frontend/src/styles.css
frontend/test/api.test.js
frontend/vite.config.js
frontend/vitest.config.js
instructions/validate-instructions.agent.md
scripts/validate_unittest.py
spec/analyze.md
spec/checklist.md
spec/clarify.md
spec/constitution.md
spec/plan.md
spec/specification.md
spec/tasks.md
work/module-14-report.md
work/module-15-report.md
work/module-16-report.md
work/module03-task/backend/.gitkeep
work/module03-task/docker-compose.yml
work/module03-task/frontend/.gitkeep
work/unittest-validation-results.md
