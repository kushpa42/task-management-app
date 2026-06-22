import { expect, type Page } from "@playwright/test";

let counter = 0;

export function uniqueEmail(prefix = "user"): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}@example.test`;
}

export async function register(page: Page, email: string, password = "password123!") {
  await page.goto("/register");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/tasks$/);
}

export async function login(page: Page, email: string, password = "password123!") {
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function createTask(page: Page, title: string, opts: {
  priority?: "low" | "medium" | "high";
  dueDate?: string;
  description?: string;
} = {}) {
  await page.getByRole("button", { name: "+ New task" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#title").fill(title);
  if (opts.description) await dialog.locator("#description").fill(opts.description);
  if (opts.dueDate) await dialog.locator("#dueDate").fill(opts.dueDate);
  if (opts.priority) await dialog.locator("#priority").selectOption(opts.priority);
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(dialog).toBeHidden();
}
