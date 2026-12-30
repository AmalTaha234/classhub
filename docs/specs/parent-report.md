# Spec: the weekly parent report (automation with n8n)

Branch: `feature/parent-report`. Built with the `new-migration` and `add-bilingual-string` Skills.

## Goal
Every Sunday evening each parent gets one email about each of their children's last week:
work handed in, grades, missed work and what is due next. Nobody presses a button, and no
parent ever gets the same week's report twice, even if the workflow runs twice.

## How it works
1. **Trigger:** n8n's Schedule Trigger fires every Sunday at 18:00 (Cairo). A Webhook Trigger
   runs the same workflow on demand, for testing.
2. **Claim:** n8n calls `POST /api/automation/weekly-reports/claim` with the automation key.
   ClassHub claims every parent and child not reported for that week, in one statement,
   and returns one ready email per claim (subject, text, HTML, in the parent's language).
3. **Action:** n8n sends each email with Resend.
4. **Result:** n8n calls `POST /api/automation/weekly-reports/result` with `sent` or `failed`.

## In scope
- Migration `0005_weekly_reports.sql`: `notification_log` (one row per kind, week, parent and
  child, with a unique constraint) and two functions only the server's service role may call:
  `claim_weekly_reports` and `finish_weekly_report`.
- The two API routes, protected by `AUTOMATION_SECRET` (header `x-automation-key`,
  compared in constant time). 401 without it; 503 if the server has no secret set.
- `REPORT_TEST_RECIPIENT`: when set, every email goes to that address instead (the demo
  parents' addresses are fictional).
- `automation/n8n/weekly-parent-report.json`: the workflow, ready to import.

## Out of scope
Assignment reminders (assignment), retrying failed emails, unsubscribe links, SMS.

## Acceptance
1. A claim for a week returns one report per parent and child (Mona: Omar), with the right
   handed-in, graded, missed and due-next work, in Mona's language.
2. A second claim for the same week returns nothing; two claims at the same moment never
   return the same report (integration tests).
3. Without the key: 401. A signed-in user cannot call the functions (integration test).
4. Running the workflow sends one email per report and marks it sent; a failed email is marked failed.
5. Lint, type check, translations, unit and integration tests pass.
