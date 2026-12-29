# Specification Clarifications

## Resolved Decisions

### Target stack

The prototype will use React 18 and Vite for the frontend, Node.js and Express for the backend, PostgreSQL for persistence, and Docker Compose for local services.

The existing repository also contains a Python dashboard and backlog. The React/Express prototype is a separate implementation target identified by the requested specification. The existing Python calculator and dashboard behavior are out of scope for this prototype unless a later task explicitly makes them part of migration or integration.

### Authentication and authorization

The initial prototype is local-only. It will not implement public accounts, user registration, or remote multi-user authorization.

Administrative and destructive operations are protected by confirmation in the UI and must remain behind backend environment/configuration controls before deployment. Jira and Confluence credentials are provided by environment variables and never persisted in PostgreSQL.

### External integration behavior

Jira and Confluence are optional external integrations. A missing or unavailable integration must not prevent the application, database, or run-history UI from starting.

Jira reads are summary-only. The prototype will not render or persist issue-level data. Confluence operations support creating or updating project summary pages only.

### API contract

All browser requests use same-origin HTTP JSON endpoints. Responses use structured success/error shapes and appropriate status codes. Unsupported routes and methods return explicit errors.

The prototype uses Jira REST API v3 and Jira Agile REST API for project/sprint data, and Confluence REST API v1 storage representation for page content. Integrations use a 10-second request timeout and require HTTPS except for localhost testing. Browser development keys are non-secret local-storage preferences; API tokens remain backend environment variables.

### Automation persistence

The database stores project mappings and automation run history. It does not store Jira or Confluence credentials or raw authorization headers.

Automation runs record status, input summary, result summary, timestamps, and redacted actionable error details.

### Data retention

The initial prototype uses PostgreSQL data in a Docker volume. It does not implement backup, restore, retention deletion, or purge scheduling.

### UI scope

The first prototype includes dashboard, integration status, automation, and run-history screens. It does not include a public portal, account administration, advanced scheduling, bulk workflows, or real-time push updates.

Compose publishes only loopback-bound host ports. Containers listen on their internal interfaces as required for service-to-service communication.

## Marked Out of Scope

- User registration and public authentication
- Remote or public network deployment
- Jira issue-level editing or issue-level reporting
- Confluence page templates and arbitrary page administration
- Automated scheduling and notification delivery
- Backup, restore, and production secret-management tooling
- Migration of the existing Python dashboard or calculator
- Cross-project portfolios and cross-team rollups
