import { test, expect, type Page } from "@playwright/test";

test.describe("Services section", () => {
  test("is reachable at the #services anchor with its heading", async ({ page }) => {
    await page.goto("/#services");
    const services = page.locator("section#services");
    await expect(services).toBeVisible();
    await expect(
      services.getByRole("heading", { name: "What I do the best" }),
    ).toBeVisible();
  });

  test("shows three service cards, each with a title and an icon", async ({ page }) => {
    await page.goto("/");
    const services = page.locator("section#services");
    const cards = services.getByRole("listitem");
    await expect(cards).toHaveCount(3);

    for (const [i, title] of ["Frontend", "Backend", "Responsive Design"].entries()) {
      const card = cards.nth(i);
      await expect(card.getByRole("heading", { name: title })).toBeVisible();
      await expect(card.locator("svg")).toBeVisible();
    }
  });

  // Names of the CSS animations currently running inside each service icon.
  const runningAnimationsPerIcon = (page: Page) =>
    page.locator("section#services svg").evaluateAll((icons) =>
      icons.map((icon) =>
        icon.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
      ),
    );

  test("every service icon is animated", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const counts = await runningAnimationsPerIcon(page);
    expect(counts).toHaveLength(3);
    for (const count of counts) expect(count).toBeGreaterThan(0);
  });

  test("service icons stay still when the visitor prefers reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("section#services svg")).toHaveCount(3);
    expect(await runningAnimationsPerIcon(page)).toEqual([0, 0, 0]);
  });
});
