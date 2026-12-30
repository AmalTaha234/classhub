// The release check (npm run check:release): what must be true before ClassHub runs in
// production. Pure function, so every rule has a unit test.
import { isProduction } from "./env";

export type Check = { ok: boolean; rule: string; fix?: string };

const REQUIRED = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY", "AUTOMATION_SECRET"];

export function checkRelease(env: Record<string, string | undefined>): Check[] {
  const checks: Check[] = [];
  const add = (ok: boolean, rule: string, fix: string) => checks.push(ok ? { ok, rule } : { ok, rule, fix });

  for (const name of REQUIRED) add(Boolean(env[name]?.trim()), `${name} is set`, `Add ${name} in the host's environment variables.`);
  add((env.AUTOMATION_SECRET ?? "").length >= 32, "AUTOMATION_SECRET has at least 32 characters", "Use a long random value, e.g. openssl rand -hex 32.");

  if (isProduction(env)) {
    add(env.NEXT_PUBLIC_DEMO_MODE !== "true", "Demo mode is off in production", "Remove NEXT_PUBLIC_DEMO_MODE (finding S4).");
    add(!env.REPORT_TEST_RECIPIENT, "Emails go to real parents and students", "Remove REPORT_TEST_RECIPIENT in production.");
    add((env.NEXT_PUBLIC_SUPABASE_URL ?? "").startsWith("https://"), "Supabase is reached over https", "Use the https URL from Supabase > Project Settings > API.");
  }
  return checks;
}
