# ClassHub

> ⚠️ **Educational project.** All centres, people, lessons and grades are fictional.

ClassHub is a bilingual (English and Arabic) learning platform for learning centres:
courses, lessons and assignments for teachers and students, with each centre's data kept
apart from every other centre's, and an AI tutor that answers from the course's own lessons.

## Getting started
1. `npm install`
2. Create a Supabase project. Copy `.env.example` to `.env.local` and fill in the values
   (Project Settings > API for the URL and keys; Connect > Session pooler for `DATABASE_URL`).
3. `npm run db:reset`: creates the tables, policies and demo data (two centres, seven people).
4. AI tutor: add `GEMINI_API_KEY` to `.env.local`, then run `npm run tutor:index` once (and
   again after lessons change) to prepare the lessons.
5. `npm run dev`, open http://localhost:3000 and use a demo account on the sign-in page
   (password for all: `classhub-demo-2026`).

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint`, `npm run typecheck`, `npm run i18n:check` | Code and translation checks |
| `npm test` | Unit tests |
| `npm run test:integration` | Policies on the real database, signed in as demo users |
| `npm run test:e2e` | Playwright: the main journeys in a real browser (see `docs/testing.md`) |
| `npm run db:migrate`, `npm run db:seed`, `npm run db:reset` | Database changes and demo data |
| `npm run tutor:index` | Splits the lessons into parts and stores their embeddings for the AI tutor |
| `npm run check:secrets` | Looks for keys and passwords in the files Git tracks |
| `npm run check:release` | Checks the settings are safe to release (run with `APP_ENV=production` for production) |
| `npm run smoke -- <url>` | Checks a deployed ClassHub: health, sign-in page, headers, no demo in production |

## API (for Bruno)
| Method and path | Who | What |
|---|---|---|
| `GET /api/courses` | signed in | The courses the caller can open |
| `POST /api/automation/weekly-reports/claim` | n8n, with `x-automation-key` | Claims the week's parent reports: `{ period, count, reports: [{ id, to, subject, text, html }] }` |
| `POST /api/automation/weekly-reports/result` | n8n, with `x-automation-key` | `{ id, status: "sent" or "failed", error? }`; 409 if already finished |
| `POST /api/automation/reminders/claim` | n8n, with `x-automation-key` | Claims tomorrow's assignment reminders: `{ day, count, reports }`; results go to the result route above |
| `POST /api/tutor` | signed in, own course | `{ courseId, question, locale }` → `{ answer, sources, remaining }`. 400, 401, 403, 429 (daily limit), 502 (AI failed), 503 (not set up or not indexed) |

Every error uses `{ "error": { "code", "message" } }`. The Bruno collection is in `bruno/`.

## Weekly parent report (n8n)
Every Sunday at 18:00 (Cairo) an n8n workflow emails each parent a report on each child's
week. ClassHub claims each report once, so a parent never gets the same week twice. Every day
at 17:00 a second workflow reminds students of work due tomorrow, also never twice. Set-up
steps: `automation/README.md`.

## Architecture and operations
`docs/architecture.md` (a diagram and the main ideas), `docs/operations/runbook.md` (monitoring,
incidents, rollback, keys, maintenance).

## Deploying
Local, staging (Vercel previews) and production (a separate Supabase project), the first-time
set-up and the release pipeline: `docs/operations/deploy.md` and `docs/operations/release.md`.
Changes are in `CHANGELOG.md`. `GET /api/health` answers `{ status, version, commit, environment, database }`.

## Security
`docs/security/threat-model.md` lists what ClassHub protects, who might attack it, the
threats and the findings of the security audit. Attacks are tests: `npm run test:integration`
(`security.test.ts`), the Bruno folder `03 Security`, and `e2e/security.spec.ts`.
`npm run check:secrets` and `npm audit` run in CI. `docs/readiness.md` is the production
readiness report: accessibility, Lighthouse, acceptance and the debt to clear before launch.

## Connect an AI assistant (MCP)
`mcp/classhub-server.ts` is ClassHub's MCP server. It lets an AI assistant read one person's courses,
due work and lessons, and change nothing.
1. In `.env.local`, set `CLASSHUB_EMAIL` and `CLASSHUB_PASSWORD` to your demo account.
2. Open this folder in an MCP client that reads `.mcp.json`, and approve the `classhub` server.
   It connects with three tools.
3. Ask: "What is due this week in ClassHub?" or "Plan my study for this week."

| Tool | What it returns |
|---|---|
| `list_my_courses` | Courses with centre, teacher and number of lessons |
| `list_due_work` `{ days }` | Work not handed in, due in the next 1 to 30 days, plus missed work from the last 14 days |
| `get_lesson` `{ course_id, position }` | One lesson's text |

The server signs in with the public anon key, so Row Level Security applies to every read.

## Project structure
See `docs/` (product, permission matrix, decisions,
technical debt, specs).
