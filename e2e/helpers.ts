// Shared steps for the end-to-end tests.
import { expect, type Page } from "@playwright/test";

/** Signs in with a demo account button on the sign-in page, e.g. "Omar". */
export async function signInAs(page: Page, name: "Omar" | "Laila" | "Salma" | "Hoda" | "Youssef") {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: new RegExp(`^${name} ·`) }).click();
  await expect(page.getByRole("heading", { name: "My courses" })).toBeVisible();
}

/** Opens Nile Academy's Python Basics from My courses and returns its address. */
export async function openPythonBasics(page: Page): Promise<string> {
  await page.getByRole("link", { name: /Python Basics/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Python Basics" })).toBeVisible();
  return page.url();
}
