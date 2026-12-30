# ClassHub: the product

ClassHub lets learning centres run their courses online. Many centres share one
platform, and a centre can never see another centre's data. All centres, people
and data in this project are fictional.

## People
| Who | What they do |
|---|---|
| Teacher | Writes lessons, sets assignments with due dates, reads and grades submissions |
| Student | Studies lessons, hands in assignments, asks the AI tutor (coming next) |
| Parent | Gets a weekly report on their child's work (coming later) |
| Centre admin | Sees the centre's courses and people |

## Demo centres
- **Nile Academy**: Hoda (admin), Salma (teacher of Python Basics and Web Design Basics),
  Omar and Laila (students), Mona (Omar's parent).
- **Delta Learning**: Karim (teacher of its own Python Basics), Youssef (student).
Both centres have a course called Python Basics, on purpose: it makes leaks easy to spot.

## Built so far (this starter)
- Sign-in with email and password; demo accounts on the sign-in page in development.
- My courses, a course page with lessons and assignments, and each assignment's status.
- Lessons: students read them; the course's teacher adds and edits them.
- Assignments: a student hands in once; the teacher sees every submission.
- English and Arabic, right to left in Arabic.
- Centre isolation and roles in the database (Row Level Security), with integration tests.

- **AI tutor:** answers a student's question from that course's lessons only, names the
  lesson it used, refuses to do assignments, and has a daily question limit per centre.

- **ClassHub MCP server:** an AI assistant reads a student's courses, due work and lessons (read-only)
  and suggests a study plan.

- **Weekly parent report:** every Sunday, each parent gets one email per child, by n8n.

- **Assignment reminders:** the day before work is due, each student who has not handed it
  in gets one email.

- **Security and readiness:** threat model and audit, accessibility and Lighthouse checks,
  acceptance tests (`docs/security/threat-model.md`, `docs/readiness.md`).

- **Production:** staging and production, a release pipeline, monitoring (version 1.0.0).

## Coming next
Teacher and admin screens (debt items 1 to 3), streaming tutor answers, a nonce-based
Content Security Policy. See `docs/tech-debt.md`.
