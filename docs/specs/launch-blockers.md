# Spec: Launch blockers

From `docs/readiness.md`: two items must be cleared before ClassHub goes to production.

## 1. Demo mode never runs in production (finding S4, debt item 11)
- `lib/env.ts`: `isProduction()` is true when `APP_ENV` or `VERCEL_ENV` is `production`.
- Demo buttons show only when NOT in production and (in development or
  `NEXT_PUBLIC_DEMO_MODE=true`). The demo password is sent to the page only then, so it is
  no longer in the browser code of a production build.
- `npm run db:seed` and `db:reset` refuse to run when `APP_ENV=production`.
- `npm run check:release` fails when, for production: demo mode is on, a required secret
  is missing or too short, `REPORT_TEST_RECIPIENT` is set, or the Supabase URL is not https.

## 2. Failed emails are tried again (debt item 8)
- Migration 0008: `notification_log.attempts` (starts at 1). The claim functions also claim
  failed rows again while `attempts < 3`, in the same one statement (`on conflict do update
  ... where status = 'failed' and attempts < 3`).
- After 3 failed attempts a row stays failed, for a person to look at.

## Acceptance
- Unit tests: `isProduction`, `demoEnabled`, `checkRelease`.
- Integration tests: a failed report is claimed again with attempts 2; never after 3;
  a sent report is never claimed again; two claims at the same moment never return the
  same failed report.
