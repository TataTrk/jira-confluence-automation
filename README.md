# Jira-Confluence Automation

A local prototype for reviewing Jira sprint summaries and publishing project summaries to Confluence. The app uses a React 18/Vite frontend, an Express API, PostgreSQL, and Docker Compose.

The existing Python dashboard and calculator under `work/module03-task` remain separate and are not changed by this prototype.

## Requirements

- Docker Desktop with Docker Compose
- Node.js 20.19 or newer and npm (only needed to run tests or the frontend outside Docker)

## Start the full app

1. Copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD` to a local, URL-safe development password.
3. Optionally set Jira and Confluence base URLs, account emails, and API tokens in `.env`.
4. Start the services:

   ```sh
   docker compose up --build -d
   ```

5. Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

The frontend is available only on the local machine. PostgreSQL and the backend are also bound to loopback for local development. PostgreSQL data persists in the `postgres_data` Docker volume. The initial schema migration runs automatically when the backend starts.

Check service health and logs:

```sh
docker compose ps
curl http://127.0.0.1:3000/api/health
docker compose logs backend
```

Stop the services without deleting the database volume:

```sh
docker compose down
```

## Configure Atlassian access

Set credentials in the ignored `.env` file; never put tokens in browser code or source control:

| Variable | Description |
|---|---|
| `JIRA_BASE_URL` | Jira Cloud site URL, for example `https://example.atlassian.net` |
| `JIRA_ACCOUNT_EMAIL` | Atlassian account email used for API authentication |
| `JIRA_API_TOKEN` | Jira API token |
| `CONFLUENCE_BASE_URL` | Confluence Cloud site URL |
| `CONFLUENCE_ACCOUNT_EMAIL` | Atlassian account email used for API authentication |
| `CONFLUENCE_API_TOKEN` | Confluence API token |

Restart the backend after changing environment values:

```sh
docker compose up --build -d backend
```

The Integrations screen reports whether credentials are present and lets you test access by loading projects or spaces. Project and space keys are saved in browser local storage; credentials are not displayed or stored by the UI. Without Atlassian credentials, the dashboard and local application remain available and integration requests show setup guidance.

## User flow

1. Open **Integrations** and check Jira/Confluence access. Select or enter the project and space keys, then save them as browser-local defaults.
2. On **Dashboard**, enter a Jira project key and explicitly refresh to load the active sprint summary. The app displays aggregate status counts only; refresh is not automatic.
3. Open **Publish summary**, enter the project key, space key, page title, and summary, then confirm the publish action. The backend creates a Confluence page or updates the mapped page.
4. Open **Run history** to filter completed and failed runs. Select a run for its timestamps, safe error details, and resulting Confluence page link.

## API overview

All browser requests use same-origin JSON endpoints:

- `GET /api/health`
- `GET /api/config/status`
- `GET /api/jira/projects`
- `GET /api/jira/projects/:key/sprint`
- `GET /api/confluence/spaces`
- `POST /api/automations/project-summary`
- `GET /api/automations/runs`
- `GET /api/automations/runs/:id`

The backend calls Jira REST API v3 and Jira Agile REST API for board/sprint summaries. Confluence page creation and updates use the Confluence REST API storage representation. Integration calls have a 10-second timeout, use HTTPS outside localhost, and do not return issue-level data or credentials.

## Run locally without Docker

Start PostgreSQL separately, set `DATABASE_URL` and any optional Atlassian environment variables, then run:

```sh
cd backend
npm ci
cd ..
node backend/src/server.js
```

In another terminal:

```sh
cd frontend
npm ci
npm run dev
```

The Vite development server proxies `/api` requests to `http://127.0.0.1:3000` by default. Override with `API_PROXY_TARGET` if necessary.

## Tests

```sh
cd backend && npm test
cd ../frontend && npm test && npm run build
```

Tests cover backend validation, migration idempotency, integration status, safe Jira aggregation, Confluence content escaping, automation success/failure persistence, frontend navigation, and form error-state preservation.

## Scope and operational limits

- This is a local prototype, not a public deployment. Do not expose it directly to a network.
- User accounts, remote authorization, schedules, notifications, arbitrary Confluence administration, and database backup/restore tooling are out of scope.
- API tokens are environment-only and never stored in PostgreSQL.
- The Compose PostgreSQL credentials are for local development only. Replace them before any non-local deployment and use managed secret storage.
- The project summary is manually entered. Jira sprint reads are a separate, explicit dashboard action.
- The Python dashboard and calculator retain their existing files and behavior.
