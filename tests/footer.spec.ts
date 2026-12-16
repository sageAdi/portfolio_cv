import { test, expect } from "@playwright/test";

test.describe("footer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows the copyright line with the current year", async ({ page }) => {
    // The year is fixed at build time; tolerate a build and test run straddling New Year.
    const year = new Date().getFullYear();
    await expect(page.getByRole("contentinfo")).toContainText(
      new RegExp(`Copyright © (${year}|${year - 1}) \\| Aditya Maurya`),
    );
  });

  test("links to GitHub and LinkedIn only, as named icon links", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/sageAdi",
    );
    await expect(footer.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/sageadi/",
    );
    await expect(footer.getByRole("link")).toHaveCount(2);
    for (const link of await footer.getByRole("link").all()) {
      await expect(link.locator("svg")).toHaveCount(1);
      await expect(link).toBeVisible();
    }
    await expect(footer).not.toContainText(/facebook|instagram/i);
  });
});
