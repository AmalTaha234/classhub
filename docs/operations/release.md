# Releasing ClassHub

## Versions
ClassHub uses semantic versions, `MAJOR.MINOR.PATCH`:
- **PATCH** (1.0.1): a fix, nothing new for users.
- **MINOR** (1.1.0): something new that does not break anything.
- **MAJOR** (2.0.0): a change that breaks something people or other systems rely on.

## Steps
1. Everything for the release is merged to `main`, with CI green, and tested on its preview.
2. On a branch `release/vX.Y.Z`: move the notes from "Unreleased" in `CHANGELOG.md` to a new
   `## X.Y.Z (date)` section; set `"version"` in `package.json`; open a PR; merge it.
3. Tag and push: `git tag vX.Y.Z && git push origin vX.Y.Z`.
4. GitHub > Actions > Release: `verify` runs; approve `migrate` (the production database);
   `deploy` builds, deploys and runs the smoke test; `publish` creates the GitHub release.
5. Check `/api/health` shows the new version, and tell the centre what changed.

If the smoke test fails, roll back the app (runbook, section 3) and fix forward.

## What the pipeline guarantees
- The tag matches `package.json`.
- The same checks as CI pass on the tagged code (lint, types, translations, unit tests,
  secrets, npm audit). Integration and end-to-end tests ran on the PRs that built it.
- A person approves before production changes.
- The database is migrated before the new app is live.
- `check:release` passes on the real production settings; the smoke test passes after deploy.
