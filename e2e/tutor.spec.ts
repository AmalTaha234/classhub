// The tutor panel, end to end in the browser. /api/tutor is replaced with a
// fixed answer here, so the test checks the page, not Gemini (the API has its
// own unit and integration tests).
import { expect, test } from "@playwright/test";
import { openPythonBasics, signInAs } from "./helpers";

test("the answer shows with a link to its lesson, and the counter goes down", async ({ page }) => {
  await signInAs(page, "Omar");
  const courseUrl = await openPythonBasics(page);
  const lessonId = await page.getByRole("link", { name: /Loops with for and while/ }).getAttribute("href");

  await page.route("**/api/tutor", (route) => route.fulfill({
    json: { answer: "range(1, 11) gives the numbers 1 to 10.", remaining: 9,
      sources: [{ lessonId: lessonId!.split("/").pop(), title: "Loops with for and while", position: 3 }] },
  }));
  await page.getByLabel("Your question").fill("What does range(1, 11) give?");
  await page.getByRole("button", { name: "Ask" }).click();

  await expect(page.getByText("range(1, 11) gives the numbers 1 to 10.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Lesson 3: Loops with for and while" })).toHaveAttribute("href", lessonId!);
  await expect(page.getByText("9 of 10 questions left today")).toBeVisible();
  expect(page.url()).toBe(courseUrl);
});

test("at the daily limit the message shows and Ask turns off", async ({ page }) => {
  await signInAs(page, "Omar");
  await openPythonBasics(page);
  await page.route("**/api/tutor", (route) => route.fulfill({
    status: 429, json: { error: { code: "rate_limited", message: "limit", details: { reason: "daily_limit" } } },
  }));
  await page.getByLabel("Your question").fill("What is a variable?");
  await page.getByRole("button", { name: "Ask" }).click();
  await expect(page.getByRole("region", { name: "Ask the tutor" }).getByRole("alert")).toHaveText("You have used today's questions. Try again tomorrow.");
  await expect(page.getByRole("button", { name: "Ask" })).toBeDisabled();
});
