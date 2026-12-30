# Acceptance criteria

What Nile Academy asked for, in its own words, and the test that proves each one. A
release is accepted when every row passes in CI.

| # | As a… | I can… | Proved by |
|---|---|---|---|
| A1 | student | see each assignment's status in my course | `e2e/acceptance.spec.ts` A1 |
| A2 | student | see my grade and my teacher's feedback | `e2e/acceptance.spec.ts` A2 |
| A3 | teacher | see every submission for an assignment | `e2e/acceptance.spec.ts` A3 |
| A4 | centre admin | see all of my centre's courses, and no other centre's | `e2e/acceptance.spec.ts` A4 |
| A5 | student | use ClassHub in Arabic, right to left | `e2e/acceptance.spec.ts` A5, `e2e/regression.spec.ts` |
| A6 | student | ask the tutor and see which lesson the answer came from | `e2e/tutor.spec.ts`, Tutor Test Card |
| A7 | student | ask at most the centre's daily number of tutor questions | `tests/integration/tutor.test.ts`, `e2e/tutor.spec.ts` |
| A8 | teacher | see my students' tutor questions | `tests/integration/tutor.test.ts`, `e2e/student.spec.ts` |
| A9 | parent | get one weekly report per child, in my language, never twice | `tests/integration/weekly-reports.test.ts`, `tests/unit/automation.test.ts` |
| A10 | student | get one reminder the day before work is due, never twice | `tests/integration/reminders.test.ts`, `tests/unit/reminders.test.ts` |
| A11 | centre | never see another centre's data, by any route | `tests/integration/security.test.ts`, Bruno `03 Security` |
| A12 | anyone | use every main page with a keyboard and a screen reader | `e2e/accessibility.spec.ts` |
