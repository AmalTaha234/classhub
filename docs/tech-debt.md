# Technical debt log

| # | Item | Where | Impact | Plan | Status |
|---|---|---|---|---|---|
| 1 | Teachers cannot create assignments or grade from the app yet (seed data only) | app/courses | Medium | Assignment and grading screens | Open |
| 2 | Admins cannot add people or courses from the app (seed data only) | app | Medium | An admin area | Open |
| 3 | Lesson order cannot be changed after a lesson is added | app/actions/lessons.ts | Low | Reorder lessons | Open |
| 4 | No end-to-end browser tests yet | tests | Medium | Playwright on the main journeys | Fixed |
| 5 | Lessons are prepared for the tutor only when a human runs `npm run tutor:index` | scripts/tutor-index.ts | Medium | Re-index a lesson when its teacher saves it | Fixed |
| 6 | Teachers cannot see their students' tutor questions yet (the policy exists) | app/courses | Low | A tutor questions view for teachers | Fixed |
| 7 | Tutor answers arrive all at once, not streamed | app/api/tutor | Low | Stream the answer | Open |
| 8 | Failed weekly reports are recorded but not retried | lib/automation | Medium | A retry run for failed rows | Fixed (up to 3 attempts) |
| 9 | A report claimed but never finished (n8n stopped mid-run) is not sent | notification_log | Low | Release claims older than a day | Open |
| 10 | The Content Security Policy allows inline scripts (Next.js needs them without a nonce) | next.config.ts | Low | A nonce-based policy in proxy.ts | Open |
| 11 | Demo mode (demo buttons, known password) has no guard against production (finding S4) | lib/demo.ts | High | Refuse demo mode in production; a release check | Fixed |
