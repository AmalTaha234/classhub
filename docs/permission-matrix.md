# Who may do what

"Their centre" means a centre where the person has a membership. Everything is
enforced by Row Level Security (migrations 0002 and 0003), and tested in
`tests/integration/`.

| Table | Student | Teacher | Centre admin | Parent | Signed out |
|---|---|---|---|---|---|
| centres | read their centre | read their centre | read their centre | read their centre | nothing |
| profiles | own; teachers of their courses | own; people in their centre | own; people in their centre | own | nothing |
| memberships | own | their centre's | their centre's | own | nothing |
| courses | enrolled ones | ones they teach | their centre's | nothing (report later) | nothing |
| lessons | read, enrolled courses | read and write, courses they teach | read, their centre's | nothing | nothing |
| assignments | read, enrolled courses | read and write, courses they teach | read, their centre's | nothing | nothing |
| enrolments | own | courses they teach | their centre's | nothing | nothing |
| submissions | read own; hand in once, no grade | read and grade, courses they teach | nothing | nothing | nothing |
| parent_links | nothing | nothing | nothing | own | nothing |
| lesson_chunks | nothing directly; search through `match_lesson_chunks`, enrolled courses | same, courses they teach | same, their centre's | nothing | nothing |
| tutor_usage | read own; counted only by `reserve_tutor_question` | read own | read own | nothing | nothing |
| tutor_questions | read own; saved only by `log_tutor_answer` | read own, and their courses' | read own | nothing | nothing |

## AI tutor functions
| Function | Who may call it | What it checks |
|---|---|---|
| `reserve_tutor_question(course)` | signed in | can open the course; refuses over the centre's daily limit (`DAILY_LIMIT_REACHED`) |
| `match_lesson_chunks(course, embedding, count)` | signed in | can open the course (`NOT_ALLOWED`); returns at most 8 parts, from that course only |
| `log_tutor_answer(user, course, question, answer, sources)` | service role | only the tutor route, after checking the caller; the user must still be in the course (migration 0007) |
| `save_lesson_chunks(lesson, chunks)` | the lesson's course teacher | replaces the lesson's parts in one call (`NOT_ALLOWED`, `INVALID_CHUNKS`) |

## Automation (the server's service role only, after the automation key is checked)
| Table or function | Who | What it checks |
|---|---|---|
| notification_log | nobody directly | one row per kind, week, parent and child (unique) |
| `claim_weekly_reports(period, from, to)` | service role | claims, in one statement, the parents and children not reported for that week |
| `finish_weekly_report(id, status, error)` | service role | only a claimed report can be finished (`INVALID_STATUS`) |
| `claim_assignment_reminders(day, from, to)` | service role | claims, in one statement, one reminder per student and assignment due in the window and not handed in |
