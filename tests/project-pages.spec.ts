import { test, expect } from "@playwright/test";

test.describe("project case-study page", () => {
  test("shows title, role, stack, cover and case-study body", async ({ page }) => {
    const response = await page.goto("/projects/complaint-management");
    expect(response?.status()).toBe(200);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Complaint Management");
    await expect(page.getByText("Solo developer")).toBeVisible();

    const stack = page.getByRole("list", { name: "Tech stack" });
    await expect(stack.getByRole("listitem")).toHaveText(["Android", "Java", "Firebase"]);

    const cover = page.getByRole("img", { name: /Complaint Management/ });
    await expect(cover).toBeVisible();
    // Natural size > 0 means the optimised image actually loaded.
    expect(await cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

    for (const section of ["Problem", "Approach", "Outcome"]) {
      await expect(page.getByRole("heading", { level: 2, name: section })).toBeVisible();
    }
  });

  test("uses the project's title and summary for page title and meta description", async ({ page }) => {
    await page.goto("/projects/resume-creator");
    await expect(page).toHaveTitle(/Resume Creator/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      "An Android app that turns a user's details into a resume saved as a PDF.",
    );
  });

  test("links to the code, and no live demo, when only repoUrl is set", async ({ page }) => {
    await page.goto("/projects/complaint-management");
    await expect(page.getByRole("link", { name: "View code" })).toHaveAttribute(
      "href",
      "https://github.com/sageAdi/CollageComplaintsRegister",
    );
    await expect(page.getByRole("link", { name: "Live demo" })).toHaveCount(0);
  });

  test("labels early work", async ({ page }) => {
    await page.goto("/projects/resume-creator");
    await expect(page.getByText("Early work", { exact: true })).toBeVisible();
  });

  test("links back to the works section of the home page", async ({ page }) => {
    await page.goto("/projects/resume-creator");
    const back = page.getByRole("link", { name: /back to works/i });
    await expect(back).toHaveAttribute("href", "/#works");
    await back.click();
    await expect(page).toHaveURL(/\/#works$/);
    await expect(page.getByRole("heading", { name: "A selection of my work" })).toBeInViewport();
  });

  test("both seed projects are served", async ({ page }) => {
    for (const slug of ["complaint-management", "resume-creator"]) {
      const response = await page.goto(`/projects/${slug}`);
      expect(response?.status(), slug).toBe(200);
    }
  });
});
