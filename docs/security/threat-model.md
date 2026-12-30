# ClassHub threat model and security audit

Update it whenever ClassHub
gets a new entry point, a new kind of data or a new person who uses it.

## 1. What we protect
| Asset | Why it matters |
|---|---|
| Students' work, grades and feedback | Private to the student, their teacher and their parent |
| Who belongs to which centre, and as what | Decides everything else a person may see or do |
| Lessons and the tutor's lesson parts | Each centre's own teaching material |
| Tutor questions and answers | Teachers trust this list to see where students struggle |
| Parents' and students' email addresses | Personal data; used by the automations |
| Keys: service role, Gemini, Resend, automation secret | Each one opens a door that RLS does not guard |

## 2. Who might attack, and from where
| Actor | What they have |
|---|---|
| Someone on the internet | ClassHub's address and its public anon key (it is in every page) |
| A curious or angry student | Their own sign-in, the anon key, and the database API (`/rest/v1`) directly |
| A teacher at another centre | A teacher's sign-in, but in a different centre |
| A lesson's text | Anything a teacher pastes, read later by the AI tutor (prompt injection) |
| A leaked key | Whatever that key allows, until it is rotated |

## 3. Entry points
Pages and server actions; `/api/courses`, `/api/tutor`; `/api/automation/*` (n8n); the
Supabase database API with the anon key and a user's token; the MCP server; the n8n
webhooks; GitHub (code, Actions secrets).

## 4. Threats (STRIDE) and how ClassHub answers them
| # | Threat | Kind | Answer in ClassHub | Tested by |
|---|---|---|---|---|
| T1 | Read another centre's data | Information disclosure | RLS on every table; helper functions check the caller | `security.test.ts`, `centre-isolation.test.ts` |
| T2 | Become a teacher or admin | Elevation of privilege | No write grants on memberships; roles only by admins in the database | `security.test.ts` |
| T3 | Give yourself a grade, hand in for someone else | Tampering | Column grants; `student hands in` policy | `security.test.ts`, `centre-isolation.test.ts` |
| T4 | Write fake tutor answers | Spoofing, tampering | **Found S1, fixed in 0007**: only the server saves answers | `security.test.ts` |
| T5 | Change the tutor's rules from a question or a lesson | Tampering (prompt injection) | Rules first, data in tags; **found S2, fixed**: data cannot close the tags | `tests/unit/security.test.ts`, Tutor Test Card |
| T6 | Use up the tutor or the email quota | Denial of service | Daily limit in one statement; automation key; claim once | `tutor.test.ts`, `weekly-reports.test.ts`, `reminders.test.ts` |
| T7 | Show ClassHub inside another site and trick clicks | Tampering (clickjacking) | **Found S3, fixed**: security headers, `frame-ancestors 'none'` | `e2e/security.spec.ts` |
| T8 | A key in Git | Information disclosure | `.env.local` ignored; **S5**: `npm run check:secrets` in CI | CI |
| T9 | A dependency with a known hole | Tampering | **S6**: `npm audit` in CI; Dependabot suggested | CI |
| T10 | Demo accounts with a known password in production | Spoofing | **Found S4, fixed** | `tests/unit/launch.test.ts`, `check:release` |
| T11 | Send a signed-in person to another site after sign-in | Spoofing | `safeNext` allows only paths on this site | `tests/unit/security.test.ts` |
| T12 | Unknown automation caller | Spoofing | `x-automation-key`, constant time, 503 if not set | `automation.test.ts`, Bruno |

## 5. Findings of the audit
| # | Finding | Severity | Status |
|---|---|---|---|
| S1 | `log_tutor_answer` could be called by any student through the database API, writing fake questions and answers into the teacher's list | High | Fixed in migration 0007; the tutor route saves answers with the service role |
| S2 | Text in a question, a lesson or a lesson title could close the prompt's `<question>` or `<excerpt>` tags and add instructions outside them | Medium | Fixed in `lib/tutor/prompt.ts` (`asData`) |
| S3 | No security headers: ClassHub could be shown inside another site, and nothing limited where scripts load from | Medium | Fixed in `next.config.ts`; a nonce-based policy is debt item 10 |
| S4 | With `NEXT_PUBLIC_DEMO_MODE=true`, anyone could sign in as a demo user with a known password, also in production | High (in production) | Fixed: never in production; the password reaches the browser only in demo mode; `db:seed` refuses production; `check:release` |
| S5 | Nothing stopped a key from being committed | Medium | Fixed: `npm run check:secrets` in CI |
| S6 | Dependencies were not checked for known vulnerabilities | Low | Fixed: `npm audit --omit=dev --audit-level=high` in CI (0 found today) |

## 6. Accepted risks
- The helper functions (`teaches`, `enrolled`, `can_open_course`, `has_role`) can be called
  by any signed-in person; they only answer about the caller.
- Supabase limits sign-in attempts; ClassHub adds no limit of its own.
- The tutor can still give a wrong answer; it cites its lessons so a student can check.
