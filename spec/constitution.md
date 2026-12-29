# Project Constitution

## Project

- **Name:** Jira-Confluence Automation
- **Purpose:** Provide a practical web application for automating Jira and Confluence workflows and related project reporting.
- **Primary users:** Product managers, project managers, engineering leads, and team members.

## Technology Stack

- **Frontend:** React 18.3.1, React Router 7.18.8, Vite 6.4.6
- **Backend:** Node.js 20.20.2 (container), Express 4.22.3, node-postgres 8.23.1
- **Database:** PostgreSQL 16.16 (Docker `postgres:16.16-alpine`)
- **Containerization:** Docker and Docker Compose
- **Source control:** Git

## Repository Conventions

- Keep frontend and backend source in separate top-level directories.
- Keep configuration in environment variables and provide safe example files.
- Use one package manifest for the frontend and one for the backend.
- Keep API routes, validation, database access, and presentation concerns separated.
- Store database migrations in a version-controlled migration directory.
- Do not store credentials, tokens, database passwords, or generated database data in source control.
- Use PostgreSQL identifiers and SQL in lowercase snake_case.
- Use consistent HTTP JSON response shapes for successful and failed requests.
- Add automated tests for data validation, API behavior, database operations, and critical UI flows.

## Coding Standards

- Use descriptive names and small, focused modules.
- Validate every external API request and persist only validated data.
- Handle Jira and Confluence credentials only on the backend.
- Return actionable errors without exposing secrets or internal stack traces.
- Escape rendered user content and prevent cross-site scripting.
- Use HTTPS-compatible external integrations and verify TLS in deployed environments.
- Preserve existing behavior unless a change is explicitly documented.
- Use semantic HTML, visible focus states, keyboard-operable controls, and text alongside status colors.

## Folder Structure

```text
frontend/
  src/
    pages/
    api.js
    shell.jsx
    styles/
backend/
  migrations/
  src/
    app.js
    db.js
    integrations.js
    jira.js
    server.js
  test/
docker-compose.yml
.env.example
spec/
  constitution.md
  specification.md
```

## Quality and Security Principles

- Automated operations must be observable, retryable, and safely bounded.
- A failed integration or database operation must not appear as a successful result.
- Conform to least-privilege access for Jira and Confluence credentials.
- Keep destructive operations behind explicit confirmation and authorization rules.
- Start infrastructure through Docker Compose with idempotent database migrations.
- The application must remain usable when an optional external integration is unavailable.
