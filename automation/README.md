# ClassHub automation (n8n)

`n8n/weekly-parent-report.json` is the weekly parent report workflow. ClassHub decides who
gets which report and remembers what was sent; n8n runs the steps and sends the emails.

| Step | Node | What it does |
|---|---|---|
| Trigger | Every Sunday 18:00 and 21:00 | Starts the run every week (Cairo time); the 21:00 run only retries failed emails |
| Trigger | Run now (webhook) | Starts the same run on demand: `POST /webhook/weekly-parent-report` with the automation key header |
| Setting | Settings | Where ClassHub runs (`classhubUrl`) |
| Action | Claim this week's reports | `POST /api/automation/weekly-reports/claim`: one ready email per parent and child, never twice |
| Action | One email per report | Splits the list, so each email is its own item |
| Action | Send with Resend | Sends the email (tries twice); a failure goes to the second output |
| Action | Mark sent / Mark failed | `POST /api/automation/weekly-reports/result`, so ClassHub records what happened |

## Set it up
1. Run n8n on your computer (free, Community edition):
   `docker run -it --rm -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n`
   and open http://localhost:5678. (Or use an n8n Cloud trial.)
2. In ClassHub's `.env.local`, set `AUTOMATION_SECRET` (a long random text, at least 32
   characters) and `REPORT_TEST_RECIPIENT` (your own email). Restart `npm run dev`.
3. In n8n, create two **Header Auth** credentials:
   - **ClassHub automation key**: name `x-automation-key`, value = your `AUTOMATION_SECRET`.
   - **Resend**: name `Authorization`, value `Bearer ` + your Resend API key.
4. Import `n8n/weekly-parent-report.json` (Workflows → Import from File). Choose the ClassHub
   credential on the webhook, the two ClassHub requests and the result requests, and the
   Resend credential on Send with Resend.
5. In **Settings**, keep `http://host.docker.internal:3000` when n8n runs in Docker, or use
   `http://localhost:3000` when it does not.
6. Click **Execute workflow**. Each email arrives in your inbox, and ClassHub marks it sent.
   Run it again: no emails, because this week is already claimed.

## Assignment reminders
`n8n/assignment-reminders.json` works the same way, every day at 17:00 (Cairo time): it claims
tomorrow's reminders with `POST /api/automation/reminders/claim` (one per student and
assignment not handed in, never twice) and records each result with the same result route.
Import it like the weekly report and choose the same two credentials. To test it, create an
assignment due tomorrow as a teacher, then click **Execute workflow**.

## Failed emails
A failed email is claimed again by the next run, up to 3 attempts (migration 0008). The
second scheduled run (21:00 for reports, 20:00 for reminders) sends nothing new, because
everything else is already claimed; it only retries. After 3 attempts the row stays failed in
`notification_log` for a person to look at.

## Uptime monitor
`n8n/uptime-monitor.json` checks `GET /api/health` every 5 minutes and emails you when it is
not 200 and `ok`. Import it, choose the Resend credential on Alert by email, and in Settings
set `classhubUrl` (the production address) and `alertEmail`. Activate it. See
`docs/operations/runbook.md`.
