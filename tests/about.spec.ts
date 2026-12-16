import { test, expect } from "@playwright/test";

test.describe("About section", () => {
  test("is reachable at the #about anchor with its heading and intro", async ({ page }) => {
    await page.goto("/#about");
    const about = page.locator("section#about");
    await expect(about).toBeVisible();
    await expect(about.getByRole("heading", { name: "A little about me" })).toBeVisible();
    await expect(about).toContainText("Hello,");
    await expect(about).toContainText(
      "I’m a hard-working and passionate developer with a keen eye for detail",
    );
  });

  test("lists skills grouped by area", async ({ page }) => {
    await page.goto("/");
    const about = page.locator("section#about");

    const groups: Record<string, string[]> = {
      Frontend: ["React", "Next.js", "Tailwind CSS"],
      Backend: ["Node.js", "Java"],
      Mobile: ["React Native"],
      "Design & tools": ["Figma"],
    };

    for (const [area, skills] of Object.entries(groups)) {
      const group = about.getByRole("list", { name: area });
      await expect(group).toBeVisible();
      for (const skill of skills) {
        await expect(group.getByRole("listitem").filter({ hasText: skill }).first()).toBeVisible();
      }
    }
  });

  test("shows no percentages or progress bars", async ({ page }) => {
    await page.goto("/");
    const about = page.locator("section#about");
    await expect(about).toBeVisible();
    await expect(about).not.toContainText("%");
    await expect(about.getByRole("progressbar")).toHaveCount(0);
    await expect(about.locator("progress, meter")).toHaveCount(0);
  });
});
