import { expect, test } from "@playwright/test";
import { createTask, register, uniqueEmail } from "./helpers";

// Server-side ownership is covered by the backend integration tests. This
// spec verifies the seam: that the frontend correctly sends each user's JWT
// and that what shows up in the UI is scoped to the signed-in account.
test("a user only sees their own tasks", async ({ browser }) => {
  const alice = await browser.newContext();
  const bob = await browser.newContext();
  const alicePage = await alice.newPage();
  const bobPage = await bob.newPage();

  await register(alicePage, uniqueEmail("alice"));
  await register(bobPage, uniqueEmail("bob"));

  await createTask(alicePage, "Alice's groceries");
  await createTask(bobPage, "Bob's haircut");

  await expect(alicePage.getByText("Alice's groceries")).toBeVisible();
  await expect(alicePage.getByText("Bob's haircut")).toBeHidden();

  await expect(bobPage.getByText("Bob's haircut")).toBeVisible();
  await expect(bobPage.getByText("Alice's groceries")).toBeHidden();

  await alice.close();
  await bob.close();
});
