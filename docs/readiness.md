# Production readiness report

Where ClassHub stands before it goes to production. Numbers are from a
production build (`npm run build`, `npm start`) on a laptop; run them again on the real host.

## 1. Security
See `docs/security/threat-model.md`. Findings S1, S2, S3, S5 and S6 are fixed with tests
that failed before the fix. S4 (demo mode in production) was fixed: demo mode is
refused in production and `npm run check:release` checks the settings before a release.

## 2. Accessibility
`e2e/accessibility.spec.ts` checks sign-in, My courses, a course, a lesson, an assignment and
the teacher's course page with axe (WCAG 2.1 A and AA), on a desktop and a phone screen.

| Finding | Fix |
|---|---|
| The logo link's label ("ClassHub") did not match its visible text (`label-content-name-mismatch`, serious) | The link's name now comes from its text |

## 3. Lighthouse
Run: `npx lighthouse http://localhost:3000/sign-in --view` (signed-in pages: Chrome DevTools >
Lighthouse, while signed in).

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Sign-in, before | 98 | 100 | 96 | 100 |
| Sign-in, after | 99 | 100 | 100 | 100 |
| A course (signed in), after | 97 | 100 | 100 | 100 |

Found: no site icon (a 404 in the console, best practices 96). Fixed with `app/icon.svg`.
Accepted: signed-in pages are sent with `Cache-Control: no-store`, so the browser's
back/forward cache cannot keep them; personal data should not stay in the cache.
Budget for every release: Performance 90 or more; Accessibility, Best practices and SEO 100.

## 4. Acceptance
`docs/acceptance.md`: 12 criteria, each with its test. All pass.

## 5. Technical debt before launch
| Debt item | Decision |
|---|---|
| 11 Demo mode in production (S4) | Fixed |
| 8 Failed reports are not retried | Fixed: up to 3 attempts |
| 9 Stuck claims | After launch: visible in notification_log; a person decides |
| 10 Nonce-based Content Security Policy | After launch |
| 1, 2, 3 Teacher and admin screens | After launch, as features |
| 7 Streaming tutor answers | After launch |

## 6. Launch blockers
None open. Run `APP_ENV=production npm run check:release` with the production settings before
every release.

## 7. Production
Staging and production environments, the release pipeline and monitoring are in
`docs/operations/`.
