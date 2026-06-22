import { expect, test } from "@playwright/test";
import { createTask, register, uniqueEmail } from "./helpers";

test("create, toggle, edit, and delete a task end-to-end", async ({ page }) => {
  await register(page, uniqueEmail());
  await expect(page.getByText("No tasks yet")).toBeVisible();

  await createTask(page, "Buy milk", { priority: "high", dueDate: "2026-12-31" });

  const row = page.locator(".task", { has: page.getByText("Buy milk") });
  await expect(row).toBeVisible();
  await expect(row.locator(".badge.high")).toBeVisible();

  // Toggle complete.
  await row.locator('input[type="checkbox"]').click();
  await expect(row).toHaveClass(/\bdone\b/);

  // Edit title.
  await row.getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#title").fill("Buy oat milk");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  const editedRow = page.locator(".task", { has: page.getByText("Buy oat milk") });
  await expect(editedRow).toBeVisible();

  // Delete with confirm. The row is gone afterwards.
  await editedRow.getByRole("button", { name: "Delete" }).click();
  const confirm = page.getByRole("dialog");
  await expect(confirm.getByText("Delete task?")).toBeVisible();
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(confirm).toBeHidden();
  await expect(editedRow).toBeHidden();
  await expect(page.getByText("No tasks yet")).toBeVisible();
});

test("empty title shows an inline validation error and does not create a task", async ({ page }) => {
  await register(page, uniqueEmail());

  await page.getByRole("button", { name: "+ New task" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Create" }).click();

  await expect(dialog.getByText("Title is required.")).toBeVisible();
  // Modal stays open; no task appears.
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("No tasks yet")).toBeVisible();
});
