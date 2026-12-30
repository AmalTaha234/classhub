# Deploying ClassHub

## Environments
| | Local | Staging | Production |
|---|---|---|---|
| Where | your laptop, `npm run dev` | Vercel preview deployment of each pull request | Vercel production, from a version tag |
| Database | your Supabase dev project | the same dev project (demo data) | a separate Supabase project, migrations only |
| Demo mode | on | on (`NEXT_PUBLIC_DEMO_MODE=true`) | never (refused in code) |
| Emails | `REPORT_TEST_RECIPIENT` | `REPORT_TEST_RECIPIENT` | to real people |
| Who deploys | you | Vercel, on every push to a pull request | the Release workflow, after a person approves |

Production has its own database, keys and settings. Nothing from staging is copied into it:
no demo users, no test inbox.

## First time (once)
1. **Production database.** Create a second Supabase project, `classhub-prod`. In its
   Authentication settings, turn off sign-ups. Copy its URL, anon key, service role key and
   Session pooler URL somewhere safe (a password manager), not into a file.
2. **Vercel project.** In Vercel, Add New > Project, import the GitHub repository (framework:
   Next.js). In Settings > Environment Variables add, for **Production**: the production
   Supabase URL, anon key, service role key, `GEMINI_API_KEY`, `AUTOMATION_SECRET` (a new
   one), `APP_ENV=production`. For **Preview**: the dev project's values,
   `NEXT_PUBLIC_DEMO_MODE=true` and `REPORT_TEST_RECIPIENT`.
3. **Link it.** In the project folder: `npx vercel link`. It writes `.vercel/project.json`
   (ignored by Git) with the org and project ids.
4. **GitHub environment.** Settings > Environments > New environment `production`; add
   yourself as a required reviewer; add the secrets `PROD_DATABASE_URL`, `VERCEL_TOKEN`
   (Vercel > Account Settings > Tokens), `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
5. **Supabase Auth URLs.** In the production project, Authentication > URL Configuration:
   the site URL is the production address.

## Every release
See `release.md`. In short: merge to main, update `CHANGELOG.md` and the version, tag
`vX.Y.Z`, push the tag, approve the production deployment in GitHub, read the smoke test.

## Staging
Every pull request gets a preview address from Vercel (the bot comments it on the PR). Test
there with the demo accounts before merging. `npm run smoke -- <preview url>` checks it.
