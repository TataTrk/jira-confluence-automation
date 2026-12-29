# Implementation Tasks

## Phase 1: Backend Setup

- [ ] Create the Express backend package and source layout.
- [ ] Add environment variable loading and `.env.example`.
- [ ] Add PostgreSQL connection configuration and health checks.
- [ ] Add idempotent migrations for project mappings and automation runs.
- [ ] Add shared validation and structured JSON error middleware.
- [ ] Add `GET /api/health`.
- [ ] Add `GET /api/config/status`.
- [ ] Add backend tests for health, database startup, and validation.

Acceptance criteria:

- The backend starts with valid database configuration.
- Idempotent migrations run successfully on repeated startup.
- Missing configuration and database failures return explicit JSON errors.
- No secret value appears in health or configuration responses.

## Phase 2: Frontend Setup

- [ ] Create the React 18/Vite frontend package and source layout.
- [ ] Add application routing and a responsive navigation shell.
- [ ] Add an API service with consistent success and error handling.
- [ ] Add reusable loading, empty, and error-state components.
- [ ] Implement the dashboard screen.
- [ ] Implement integration status and configuration screens.
- [ ] Implement the automation form screen.
- [ ] Implement the run-history list and detail screens.
- [ ] Add focused frontend tests for routing and critical UI states.

Acceptance criteria:

- All four primary screens are reachable through navigation.
- Failed form submissions preserve entered values.
- Loading, empty, success, and error states are visible and accessible.
- Status information includes text in addition to color.

## Phase 3: Feature Implementation

- [ ] Add a Jira service with timeout and redacted error handling.
- [ ] Add `GET /api/jira/projects`.
- [ ] Add `GET /api/jira/projects/:key/sprint`.
- [ ] Add Jira unavailable/missing-configuration behavior.
- [ ] Add a Confluence service for project-summary page create/update.
- [ ] Add `POST /api/automations/project-summary`.
- [ ] Persist project mappings for Jira and Confluence keys.
- [ ] Persist automation run records and statuses.
- [ ] Add `GET /api/automations/runs`.
- [ ] Add `GET /api/automations/runs/:id`.
- [ ] Confirm create/update operations before submission.
- [ ] Render resulting Confluence page links and run status.
- [ ] Add API and integration tests for success and failure paths.

Acceptance criteria:

- Jira project and active sprint summaries load through backend endpoints.
- Jira operations never expose issue-level details.
- A Confluence summary operation creates or updates the expected page.
- Failed operations return structured errors and preserve submitted form values.
- Run history persists and identifies failed, running, and successful operations.
- Jira and Confluence credentials and headers are never logged or returned.

## Phase 4: Integration and Testing

- [ ] Add `docker-compose.yml` for frontend, backend, and PostgreSQL.
- [ ] Add a PostgreSQL volume and documented environment variables.
- [ ] Add frontend-to-backend routing for development and Compose.
- [ ] Run backend unit and integration tests.
- [ ] Run frontend tests and production build.
- [ ] Verify migrations and run-history persistence across restarts.
- [ ] Test missing Jira and Confluence configuration.
- [ ] Test unavailable external integration and database failures.
- [ ] Verify no secret or database file is source-controlled.
- [ ] Verify desktop and narrow mobile layouts.
- [ ] Add setup and operation documentation.
- [ ] Run a final Docker Compose smoke test.

Acceptance criteria:

- Docker Compose starts all services successfully.
- Database migrations complete once and remain repeatable.
- Automated test suites pass.
- Restart preserves project mappings and automation history.
- Unavailable integrations do not block the application shell or database health.
- UI controls are keyboard operable with visible focus and semantic labels.
