// npm run check:release: fails if ClassHub is not safe to release with these settings.
// Locally it reads .env.local; in the release workflow, the settings Vercel has for production.
//   APP_ENV=production npm run check:release
import { config } from "dotenv";
import { appEnv } from "../lib/env";
import { checkRelease } from "../lib/release-check";

// On the release workflow, `vercel pull` writes the host's production settings here.
config({ path: [".vercel/.env.production.local", ".env.local"], quiet: true });
const checks = checkRelease(process.env);
console.log(`Release check for ${appEnv()}:`);
for (const c of checks) console.log(`  ${c.ok ? "ok  " : "FAIL"} ${c.rule}${c.fix ? `: ${c.fix}` : ""}`);
const failed = checks.filter((c) => !c.ok).length;
if (failed) {
  console.error(`${failed} check(s) failed. Do not release.`);
  process.exit(1);
}
console.log("Ready to release.");
