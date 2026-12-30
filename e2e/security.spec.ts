// Security checks in a real browser (docs/security/threat-model.md).
import { expect, test } from "@playwright/test";
import { signInAs } from "./helpers";

test("every page is sent with the security headers (finding S3)", async ({ page }) => {
  const response = await page.goto("/sign-in");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("a signed-out visitor is sent to sign in, not shown a course", async ({ page }) => {
  await page.goto("/courses/00000000-0000-4000-8000-000000000000");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("the page loads with no Content Security Policy errors", async ({ page }) => {
  const blocked: string[] = [];
  page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text()); });
  await signInAs(page, "Omar");
  expect(blocked).toEqual([]);
});
