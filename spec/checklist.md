# Specification Implementation Checklist

## Core Requirements

| Requirement | Implemented? | Verified? | Evidence |
|---|---|---|---|
| React 18/Vite frontend | Yes | Yes | `frontend` production build and live UI |
| Express backend | Yes | Yes | API tests and live Compose health request |
| PostgreSQL persistence | Yes | Yes | Idempotent migration, mapping/run code, Compose smoke test |
| Docker Compose frontend/backend/PostgreSQL | Yes | Yes | All three services healthy/running |
| Integration credentials remain server-side | Yes | Yes | Env-only auth, config response omits secrets, frontend exposes no token inputs |
| Missing integration configuration is explicit | Yes | Yes | API returns provider-specific setup errors and UI displays them |
| Jira projects and active sprint summary | Yes | Yes | Backend project list and aggregate sprint routes; issue status counts are paginated and capped at 1,000 |
| Confluence spaces | Yes | Yes | Backend spaces endpoint and integration client tests |
| Create/update Confluence project summary | Yes | Yes | Validated write endpoint, escaped content, mapping-based update |
| Persist project mappings and automation runs | Yes | Yes | PostgreSQL upsert and run status updates; success/failure tests |
| Run list, filtering, and detail | Yes | Yes | Filtered list/detail APIs and UI routes |
| Structured API errors and validation | Yes | Yes | Stable error codes, methods, body size, input/key and filter validation |
| Responsive dashboard, configuration, automation, run-history screens | Yes | Yes | React routes, responsive CSS, browser walkthrough |
| Loading, empty, success, failure, and preserved form states | Yes | Yes | UI state branches and publish form state retention on API errors |
| Safe secret handling and redacted errors | Yes | Yes | No secret values in API responses or integration messages |
| Automated backend and frontend tests | Yes | Yes | Backend suite, frontend route/form UI tests, API tests, and build |
| User documentation and local startup walkthrough | Yes | Yes | README setup and end-to-end user flow |

## Out of Scope

- Public accounts, user registration, and remote multi-user authorization
- Public network deployment
- Jira issue editing and issue-level reporting
- Arbitrary Confluence page administration and page templates
- Scheduled automation, notifications, and real-time updates
- Backup/restore tooling and retention/purge scheduling
- Migration of the existing Python dashboard or calculator
- Cross-project portfolios and cross-team rollups

## Nice to Have

- Asynchronous job queue for long-running automation
- Retry history and operator-triggered retry action
- A dedicated integration connectivity test beyond project/space listing
- Production-grade secret manager and backup/restore runbooks
