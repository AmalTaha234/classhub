# Changelog

All notable changes to ClassHub. Versions follow semantic versioning (`docs/operations/release.md`).

## 1.1.0
For the people who run ClassHub. Nothing changes for students, teachers or parents.

### Added
- Structured logs (one JSON line per event) in the API routes.
- An uptime monitor: n8n checks `/api/health` every 5 minutes and emails when it fails.
- Runbook (monitoring, incidents, rollback, keys, maintenance), architecture diagram, Dependabot.

## 1.0.0
The first full version, with demo data (Nile Academy is fictional).

### Added
- AI tutor: answers from the course's lessons, names its lessons, a daily limit per centre; kept up to date when a teacher saves a lesson, and a teacher's view of the questions.
- ClassHub MCP server: an AI assistant reads one person's courses, due work and lessons.
- Weekly parent report by n8n, in the parent's language, never twice.
- Assignment reminders the day before work is due.
- Failed emails are tried again, up to 3 attempts.
- Staging and production, `GET /api/health`, a release pipeline with approval and a smoke test.

### Security
- Threat model and audit; findings S1 to S6 fixed with tests.
- Demo mode can never run in production; `npm run check:release`.

### Quality
- End-to-end, regression, accessibility and acceptance tests in CI.

## 0.1.0
The ClassHub starter: sign-in, courses, lessons and assignments, two centres, English and Arabic.
