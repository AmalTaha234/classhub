// A student's main journey: sign in, open a course, read lessons, see assignments.
import { expect, test } from "@playwright/test";
import { openPythonBasics, signInAs } from "./helpers";

test("Omar opens his course and reads a lesson", async ({ page }) => {
  await signInAs(page, "Omar");
  await openPythonBasics(page);

  const lessons = page.getByRole("region", { name: "Lessons" }).getByRole("listitem");
  await expect(lessons).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Assignments" }).getByText("Times table with a loop")).toBeVisible();

  await page.getByRole("link", { name: /Loops with for and while/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Loops with for and while" })).toBeVisible();
  await page.getByRole("link", { name: /Functions/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Functions" })).toBeVisible();
});

test("a student does not see the teacher's tools", async ({ page }) => {
  await signInAs(page, "Omar");
  await openPythonBasics(page);
  await expect(page.getByRole("link", { name: "Add a lesson" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Tutor questions" })).toHaveCount(0);
});

test("Salma, the teacher, sees her tools and the submissions", async ({ page }) => {
  await signInAs(page, "Salma");
  await openPythonBasics(page);
  await expect(page.getByRole("link", { name: "Add a lesson" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tutor questions" })).toBeVisible();
  await page.getByRole("link", { name: /Variables check/ }).click();
  await expect(page.getByRole("heading", { name: /Submissions \(\d+\)/ })).toBeVisible();
});
