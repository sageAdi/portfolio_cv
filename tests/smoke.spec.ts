import { test, expect } from "@playwright/test";

test("home page loads", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Aditya Maurya/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aditya");
});
