// npm run check:secrets: looks through every file Git tracks for things that look like
// real secrets (finding S5, docs/security/threat-model.md). Runs in CI on every pull request.
// It cannot prove there is no secret; it catches the usual mistakes.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PATTERNS = [
  ["a JWT (Supabase anon or service role key)", /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["a Google (Gemini) API key", /AIza[0-9A-Za-z_-]{35}/],
  ["a Resend API key", /re_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/],
  ["an Anthropic API key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["a GitHub token", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["a private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["a database URL with a password", /postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/<>]{6,}@/],
];
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|zip|pdf)$/i;

const files = execSync("git ls-files", { encoding: "utf8" }).split("\n").filter(Boolean);
const problems = [];
for (const file of files) {
  if (/(^|\/)\.env(\.|$)/.test(file) && !file.endsWith(".env.example")) problems.push(`${file}: an env file is tracked by Git`);
  if (BINARY.test(file)) continue;
  let text;
  try { text = readFileSync(file, "utf8"); } catch { continue; }
  text.split("\n").forEach((line, i) => {
    for (const [what, re] of PATTERNS) if (re.test(line)) problems.push(`${file}:${i + 1}: looks like ${what}`);
  });
}

if (problems.length) {
  console.error(`Possible secrets found (${problems.length}). Move them to .env.local or the host's settings, and rotate any real key:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`No secrets found in ${files.length} tracked files.`);
