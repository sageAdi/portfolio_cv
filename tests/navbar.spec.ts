import { test, expect } from "@playwright/test";

const sections = [
  { name: "Home", href: "#header" },
  { name: "Services", href: "#services" },
  { name: "About", href: "#about" },
  { name: "Works", href: "#works" },
  { name: "Contact", href: "#contact" },
];

test("navbar is fixed and links to every home page section", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toBeAttached();

  const position = await nav.evaluate((el) => {
    for (let node: Element | null = el; node; node = node.parentElement) {
      if (getComputedStyle(node).position === "fixed") return "fixed";
    }
    return "not fixed";
  });
  expect(position).toBe("fixed");

  for (const { name, href } of sections) {
    // On mobile the links sit behind the closed menu, so include hidden ones.
    const link = nav.getByRole("link", { name, exact: true, includeHidden: true });
    await expect(link).toHaveAttribute("href", href);
  }
});

test.describe("on a mobile viewport", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile-only behaviour");

  test("the menu button opens and closes the links", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const menu = nav.getByRole("button", { name: "Menu" });
    const services = nav.getByRole("link", { name: "Services", exact: true });

    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(services).toBeHidden();

    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(services).toBeVisible();

    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(services).toBeHidden();
  });

  test("following a link closes the menu", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const menu = nav.getByRole("button", { name: "Menu" });

    await menu.click();
    await nav.getByRole("link", { name: "About", exact: true }).click();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/#about$/);
  });

  test("clicking outside the menu closes it", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    const menu = nav.getByRole("button", { name: "Menu" });

    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    // A point near the bottom of the screen, well clear of the open menu.
    const viewport = page.viewportSize()!;
    await page.mouse.click(viewport.width / 2, viewport.height - 20);
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(nav.getByRole("link", { name: "Services", exact: true })).toBeHidden();
  });
});

test.describe("on a desktop viewport", () => {
  test.skip(({ isMobile }) => isMobile, "desktop-only behaviour");

  test("links are visible without a menu button", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("button", { name: "Menu" })).toBeHidden();
    await expect(nav.getByRole("link", { name: "Contact", exact: true })).toBeVisible();
  });
});
