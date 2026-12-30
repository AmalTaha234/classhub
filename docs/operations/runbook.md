# ClassHub runbook

What to do when ClassHub is live: how we know it is healthy, what to do when it is not,
and the routine work that keeps it that way. Keep this file short and true.

## 1. Monitoring
| What | Where | Who looks |
|---|---|---|
| Is it up? | `GET /api/health` every 5 minutes, by `automation/n8n/uptime-monitor.json`; an email when it is not 200 and `ok` | The on-call person (the alert email) |
| Errors | Vercel > the project > Logs; filter `level:error` or an event, e.g. `tutor.failed` | On-call, daily |
| Emails | `notification_log`: rows with `status = 'failed'` and `attempts = 3` | Hoda (centre admin), weekly |
| Database | Supabase > the production project > Reports and Logs | On-call, weekly |
| Speed and access | Lighthouse on the production address (`docs/readiness.md` budget) | Before each release |

Log events (`lib/log.ts`): `tutor.failed`, `tutor.log_failed`, `reports.claimed`,
`reports.claim_failed`, `reports.result_failed`, `reminders.claimed`, `reminders.claim_failed`.
Logs never contain keys, passwords, questions, answers or email addresses.

## 2. When something is wrong
1. **Look**: open `/api/health`. `database: down` → Supabase; a 500 or no answer → the app.
2. **Say so**: tell the centre (Hoda) what is affected and when you will update them.
3. **Roll back if the last release caused it** (section 3). Do not debug on production.
4. **Fix on a branch**, with a test that fails first, through the normal release.
5. **Write it down**: a short note in `docs/operations/incidents.md`: what happened, when,
   who was affected, the cause, the fix, and what stops it happening again.

| Symptom | First thing to check |
|---|---|
| Health 503, `database: down` | Supabase status page and the project's dashboard (paused, over quota?) |
| The tutor says "could not answer" for everyone | `tutor.failed` in the logs; the Gemini key, quota or model name |
| No weekly reports | n8n executions; `reports.claim_failed`; the automation key in n8n and Vercel match |
| Emails fail | Resend dashboard; failed rows in `notification_log` (retried up to 3 times) |
| A page is blank | The browser console for Content Security Policy errors; the Supabase URL setting |

## 3. Rolling back
- **The app**: Vercel > Deployments > the last good production deployment > Instant Rollback.
  It takes seconds. Then `npm run smoke -- <production url>`.
- **The database**: migrations only go forward. Every migration works with the app version
  before it (expand, then contract), so rolling back the app is always safe. To undo a
  migration, write a new one.

## 4. Keys
Rotate a key at once if it may have leaked, and every 6 months anyway:
1. Create the new key in its service (Supabase, Google AI Studio, Resend) or a new
   `AUTOMATION_SECRET` (`openssl rand -hex 32`).
2. Put it in Vercel's production settings (and n8n's credential for the automation key).
3. Redeploy (Vercel > Redeploy) and run the smoke test.
4. Delete the old key in its service.

## 5. Routine maintenance
| How often | What |
|---|---|
| Every week | Read Dependabot's pull requests; merge when CI is green |
| Every week | Failed emails (attempts 3) and stuck claims (debt item 9) |
| Every month | `npm audit`; Lighthouse; check Supabase and Vercel usage against their free limits |
| Every release | `CHANGELOG.md`, `docs/tech-debt.md`, `docs/readiness.md` |
| Every 6 months | Rotate keys; read this runbook and fix what is no longer true |

## 6. Backups
Supabase keeps daily backups on paid plans. On the free plan, take a copy before every
release that has a migration: `pg_dump "$PROD_DATABASE_URL" --no-owner > classhub-YYYY-MM-DD.sql`
and keep it somewhere private (it holds personal data), never in Git.
