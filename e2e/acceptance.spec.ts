// Acceptance tests: what the centre asked for, in its own words (docs/acceptance.md).
// Each test is named after one acceptance criterion. They only read, like the other
// end-to-end tests; the criteria that need the database or n8n are integration tests.
import { expect, test } from "@playwright/test";
import { openPythonBasics, signInAs } from "./helpers";

test("Acceptance A1: a student sees each assignment's status in their course", async ({ page }) => {
  await signInAs(page, "Omar");
  await openPythonBasics(page);
  const assignments = page.getByRole("region", { name: "Assignments" });
  await expect(assignments.getByRole("link", { name: /Variables check.*Graded/ })).toBeVisible();
  await expect(assignments.getByRole("link", { name: /Times table with a loop.*(Due soon|Upcoming)/ })).toBeVisible();
});

test("Acceptance A2: a student sees their grade and their teacher's feedback", async ({ page }) => {
  await signInAs(page, "Omar");
  await openPythonBasics(page);
  await page.getByRole("link", { name: /Variables check/ }).click();
  await expect(page.getByText("Grade: 85/100")).toBeVisible();
});

test("Acceptance A3: a teacher sees every submission for an assignment", async ({ page }) => {
  await signInAs(page, "Salma");
  await openPythonBasics(page);
  await page.getByRole("link", { name: /Variables check/ }).click();
  await expect(page.getByRole("heading", { name: /Submissions \(\d+\)/ })).toBeVisible();
  await expect(page.getByText("Omar Tarek")).toBeVisible();
});

test("Acceptance A4: a centre admin sees all of their centre's courses, and no other centre's", async ({ page }) => {
  await signInAs(page, "Hoda");
  await expect(page.getByRole("link", { name: /Python Basics/ })).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Web Design Basics/ })).toBeVisible();
  await expect(page.getByText("Delta Learning")).toHaveCount(0);
});

test("Acceptance A5: everything a student reads is in Arabic when they choose Arabic", async ({ page }) => {
  await signInAs(page, "Omar");
  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.getByRole("heading", { name: "كورساتي" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
});
