// Accessibility: every main page is checked with axe (WCAG 2.1 A and AA rules), on both
// screens. A page with any violation fails, with the rule and the element in the report.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openPythonBasics, signInAs } from "./helpers";

async function expectNoViolations(page: Page, where: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const found = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
  expect(found, `${where}: accessibility problems`).toEqual([]);
}

test("the sign-in page is accessible", async ({ page }) => {
  await page.goto("/sign-in");
  await expectNoViolations(page, "sign-in");
});

test("a student's pages are accessible: courses, a course, a lesson, an assignment", async ({ page }) => {
  await signInAs(page, "Omar");
  await expectNoViolations(page, "my courses");
  await openPythonBasics(page);
  await expectNoViolations(page, "course");
  await page.getByRole("link", { name: /Loops with for and while/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoViolations(page, "lesson");
  await page.goBack();
  await page.getByRole("link", { name: /Times table with a loop/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoViolations(page, "assignment");
});

test("a teacher's course page is accessible", async ({ page }) => {
  await signInAs(page, "Salma");
  await openPythonBasics(page);
  await expectNoViolations(page, "teacher course");
});
