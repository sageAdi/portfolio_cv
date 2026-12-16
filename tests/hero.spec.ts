import { test, expect } from "@playwright/test";

test("hero introduces Aditya under the header anchor", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("#header");
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText(
    "Hi, I’m Aditya. I develop awesome websites.",
  );
});

test("Download CV serves the resume PDF", async ({ page, request }) => {
  await page.goto("/");
  const cv = page.locator("#header").getByRole("link", { name: "Download CV" });
  await expect(cv).toBeVisible();
  await expect(cv).toHaveAttribute("download", /.*/);

  const href = await cv.getAttribute("href");
  expect(href).toBeTruthy();
  const response = await request.get(href!);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/pdf");
});

const illustrationName = /working at a desk/i;

// Counts looping animations (the waving arm and leaves), not the one-off fade-in.
const runningAnimations = (el: Element) =>
  el
    .getAnimations({ subtree: true })
    .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity)
    .length;

test("desk-scene illustration renders and animates", async ({ page }) => {
  await page.goto("/");
  const illustration = page.locator("#header").getByRole("img", { name: illustrationName });
  await expect(illustration).toBeVisible();
  expect(await illustration.evaluate(runningAnimations)).toBeGreaterThan(0);
});

const roles = ["Frontend Developer", "Backend Developer", "Responsive Designer"];

test("hero types out each role in turn", async ({ page }) => {
  await page.goto("/");
  const typed = page.locator("#header").getByTestId("typed-role");
  for (const role of roles) {
    await expect(typed).toHaveText(role, { timeout: 10_000 });
  }
  // Loops back to the first role.
  await expect(typed).toHaveText(roles[0], { timeout: 10_000 });
});

test("screen readers get every role as plain text", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#header")).toContainText(
    "Frontend Developer, Backend Developer and Responsive Designer",
  );
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("hero shows the first role without typing", async ({ page }) => {
    await page.goto("/");
    const typed = page.locator("#header").getByTestId("typed-role");
    await expect(typed).toHaveText(roles[0]);
    await page.waitForTimeout(2_500);
    await expect(typed).toHaveText(roles[0]);
  });

  test("desk-scene illustration is still", async ({ page }) => {
    await page.goto("/");
    const illustration = page.locator("#header").getByRole("img", { name: illustrationName });
    await expect(illustration).toBeVisible();
    expect(await illustration.evaluate(runningAnimations)).toBe(0);
  });
});
