// Regression tests: each one pins a bug that was found and fixed, so it can never
// come back unnoticed. Add one here every time you fix a bug a person could see.
import { expect, test } from "@playwright/test";
import { openPythonBasics, signInAs } from "./helpers";

test("Regression: students see their teacher's name on the course card", async ({ page }) => {
  // The bug: students saw an empty teacher name, because profiles allowed reading
  // only your own. Fixed with the policy "read the teachers of my courses".
  await signInAs(page, "Omar");
  await expect(page.getByRole("link", { name: /Python Basics/ })).toContainText("Salma Nabil");
});

test("Regression: another centre's student cannot open a course by its address", async ({ page }) => {
  // A common bug: one account reading another's data.
  await signInAs(page, "Omar");
  const nileCourse = await openPythonBasics(page);
  await page.getByRole("button", { name: "Sign out" }).click();

  await signInAs(page, "Youssef");
  await expect(page.getByRole("link", { name: /Python Basics/ })).toContainText("Delta Learning");
  await page.goto(nileCourse);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("Regression: Arabic turns the page right to left and mirrors the back arrow", async ({ page }) => {
  await signInAs(page, "Laila");
  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.getByRole("heading", { name: "كورساتي" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await openPythonBasicsArabic(page);
});

async function openPythonBasicsArabic(page: import("@playwright/test").Page) {
  await page.getByRole("link", { name: /Python Basics/ }).first().click();
  const arrow = page.getByRole("link", { name: /كورساتي/ }).locator("span[aria-hidden]");
  await expect(arrow).toHaveClass(/rtl:rotate-180/);
}
