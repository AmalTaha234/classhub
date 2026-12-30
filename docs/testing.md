# How ClassHub is tested

Each kind of test answers a different question. Run the fast ones all the time and the slow
ones before a pull request; CI runs all of them.

| Kind | Question it answers | Where | Command | Needs |
|---|---|---|---|---|
| Unit | Does this function do the right thing? | `tests/unit` | `npm test` | nothing |
| Integration | Do the real policies and database functions allow and refuse the right people? | `tests/integration` | `npm run test:integration` | `DATABASE_URL`, demo data |
| End-to-end | Can a person do the whole journey in a real browser? | `e2e/` | `npm run test:e2e` | the app, demo data, demo accounts |
| Regression | Is a bug we fixed still fixed? | `e2e/regression.spec.ts` (and any test named after a bug) | with the others | as its kind |
| API | Does each route give the right status and shape? | `bruno/` | Bruno | the app running |
| Security | Is every attack in the threat model refused? | `tests/integration/security.test.ts`, `tests/unit/security.test.ts`, `e2e/security.spec.ts`, Bruno `03 Security` | with the others | as its kind |
| Accessibility | Can everyone use each main page (WCAG 2.1 AA)? | `e2e/accessibility.spec.ts` (axe) | `npm run test:e2e` | as end-to-end |
| Acceptance | Does ClassHub do what the centre asked? | `e2e/acceptance.spec.ts`, mapped in `docs/acceptance.md` | with the others | as its kind |
| Performance | Is each page fast and well built? | Lighthouse (`docs/readiness.md`) | `npx lighthouse <url> --view` | a production build |

## Races (two things at the same moment)
Some bugs only appear when two requests arrive together. ClassHub has integration tests that
open two database connections on purpose:
- two tutor questions at the daily limit: only one passes (`tests/integration/tutor.test.ts`);
- two weekly report runs: never the same report twice (`tests/integration/weekly-reports.test.ts`);
- two reminder runs: never the same reminder twice (`tests/integration/reminders.test.ts`).

## Adding a regression test
1. Before fixing a bug, write a test that fails because of it.
2. Fix the bug; the test passes.
3. Name the test `Regression: <what a person saw>` and say in a comment what the bug was.

## End-to-end tests on your machine
1. `npm run db:reset` (demo data), and `npx playwright install chromium` once.
2. `npm run test:e2e`. It starts `npm run dev` if the app is not running, and runs every test
   on a desktop and a phone screen. `npx playwright test --ui` shows them step by step.
The tutor tests replace `/api/tutor` with a fixed answer, so they never use Gemini.
