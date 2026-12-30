# Spec: Assignment reminders

## Goal
Every day at 17:00 (Cairo time), each student who has work due tomorrow and has not
handed it in gets ONE reminder email per assignment, in their own language. A reminder is
never sent twice, even if the workflow runs twice at the same moment.

## Users
- Students (Omar, Laila, Youssef): get the reminder.
- Nobody else: teachers and parents are not emailed by this workflow.

## In scope
- Migration 0006: `notification_log` allows the kind `reminder` and an `assignment_id`;
  one reminder row per assignment and student (unique); `claim_assignment_reminders`
  for the service role only, in one `insert ... on conflict do nothing`.
- `POST /api/automation/reminders/claim` behind the automation key, returning
  `{ day, count, reports }`; the result route of the weekly report is reused
  (`POST /api/automation/weekly-reports/result`).
- `automation/n8n/assignment-reminders.json`: a daily 17:00 schedule and a Run now webhook.

## Out of scope
- Reminders by SMS or in the app, choosing not to get reminders, reminders to parents.

## Errors
| Case | Result |
|---|---|
| No key or a wrong key | 401 |
| The server has no automation secret | 503 |
| Nothing is due tomorrow, or it was already claimed | 200 with count 0 |

## Acceptance
- Every student enrolled in a course with work due tomorrow gets one reminder per
  assignment they have not handed in; a student who handed it in gets none.
- A second run sends nothing; two runs at the same moment never claim the same reminder.
- A signed-in person cannot call the claim function.
