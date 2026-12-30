// npm run smoke -- <url>: a quick check of a deployed ClassHub, right after a release.
//   npm run smoke -- https://classhub.vercel.app
// Fails (exit 1) if the health check is not ok, the sign-in page does not load, the security
// headers are missing, or (in production) the demo accounts or their password are on the page.
const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const check = (ok, what) => results.push({ ok, what });

try {
  const health = await fetch(`${base}/api/health`, { cache: "no-store" });
  const body = await health.json().catch(() => ({}));
  check(health.status === 200 && body.status === "ok", `health is ok (${health.status}, database ${body.database ?? "?"}, version ${body.version ?? "?"}, ${body.environment ?? "?"})`);

  const page = await fetch(`${base}/sign-in`);
  const html = await page.text();
  check(page.status === 200, `the sign-in page loads (${page.status})`);
  check((page.headers.get("content-security-policy") ?? "").includes("frame-ancestors 'none'"), "security headers are sent");
  if (body.environment === "production") {
    check(!html.includes("classhub-demo-"), "no demo password on the page (production)");
    check(!html.includes("demo-title"), "no demo accounts (production)");
  }
} catch (error) {
  check(false, `${base} answers (${error.message})`);
}

for (const r of results) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.what}`);
if (results.some((r) => !r.ok)) {
  console.error(`Smoke test failed for ${base}. Roll back (docs/operations/runbook.md).`);
  process.exit(1);
}
console.log(`Smoke test passed for ${base}.`);
