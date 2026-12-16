import { test, expect, type Page } from "@playwright/test";

// Cross-cutting checks over every page a visitor can reach: the home page
// plus each project page linked from the Works section.
async function sitePages(page: Page): Promise<string[]> {
  await page.goto("/");
  const hrefs = await page
    .locator("#works a[href^='/projects/']")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
  expect(hrefs.length, "works section links to at least one project").toBeGreaterThan(0);
  return ["/", ...new Set(hrefs)];
}

async function metaContent(page: Page, selector: string): Promise<string> {
  const content = await page.evaluate(
    (sel) => document.querySelector(sel)?.getAttribute("content"),
    selector,
  );
  expect(content, selector).toBeTruthy();
  return content!;
}

test("each page has its own title, description and Open Graph tags", async ({ page, request }) => {
  const routes = await sitePages(page);
  const seen = { title: new Set<string>(), description: new Set<string>(), ogImage: new Set<string>() };

  for (const route of routes) {
    await page.goto(route);
    const title = await page.title();
    const description = await metaContent(page, 'meta[name="description"]');

    expect(await metaContent(page, 'meta[property="og:title"]'), route).toBe(title);
    expect(await metaContent(page, 'meta[property="og:description"]'), route).toBe(description);
    expect(await metaContent(page, 'meta[property="og:type"]'), route).toBeTruthy();
    expect(await metaContent(page, 'meta[property="og:url"]'), route).toMatch(/^https?:\/\//);

    expect(await metaContent(page, 'meta[property="og:image:alt"]'), route).toBeTruthy();
    const ogImage = await metaContent(page, 'meta[property="og:image"]');
    expect(ogImage, `${route} og:image is absolute`).toMatch(/^https?:\/\//);
    // Share previews need a raster image; check the build actually serves it.
    const image = await request.get(new URL(ogImage).pathname);
    expect(image.status(), ogImage).toBe(200);
    expect(image.headers()["content-type"], ogImage).toMatch(/^image\/(png|jpeg|webp)/);

    expect(seen.title.has(title), `${route} title is unique`).toBe(false);
    expect(seen.description.has(description), `${route} description is unique`).toBe(false);
    expect(seen.ogImage.has(ogImage), `${route} og:image is unique`).toBe(false);
    seen.title.add(title);
    seen.description.add(description);
    seen.ogImage.add(ogImage);
  }
});

test("every nav link scrolls to an existing section", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  const links = nav.getByRole("link", { includeHidden: true });
  const menu = nav.getByRole("button", { name: "Menu" });
  const count = await links.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i++) {
    const link = links.nth(i);
    const href = (await link.getAttribute("href"))!;
    expect(href, "nav links are in-page anchors").toMatch(/^#./);
    const target = page.locator(href);
    await expect(target, `${href} exists`).toHaveCount(1);

    // Start from the bottom of the page so every link has to scroll.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    // On mobile the links sit behind the menu button.
    if (await link.isHidden()) await menu.click();
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(target, `${href} scrolled into view`).toBeInViewport();
  }
});

test("each page has one h1, no skipped heading levels, and alt text on every image", async ({
  page,
}) => {
  for (const route of await sitePages(page)) {
    await page.goto(route);
    await expect(page.locator("h1"), `${route} has exactly one h1`).toHaveCount(1);

    const levels = await page
      .locator("h1, h2, h3, h4, h5, h6")
      .evaluateAll((headings) => headings.map((h) => Number(h.tagName[1])));
    expect(levels[0], `${route} starts with its h1`).toBe(1);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i] - levels[i - 1], `${route} heading ${i} skips no level`).toBeLessThanOrEqual(1);
    }

    const alts = await page
      .locator("img")
      .evaluateAll((imgs) => imgs.map((img) => img.getAttribute("alt")?.trim() ?? ""));
    expect(alts.length, `${route} has images`).toBeGreaterThan(0);
    for (const alt of alts) expect(alt, `${route} img alt`).not.toBe("");
  }
});

test("keyboard focus is visible on every link, button and form field", async ({ page }) => {
  for (const route of await sitePages(page)) {
    await page.goto(route);
    const visited = new Set<string>();
    const kinds = new Set<string>();

    // Tab through the page until focus wraps around to an element seen before.
    for (let step = 0; step < 100; step++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        const outlined =
          style.outlineStyle !== "none" &&
          parseFloat(style.outlineWidth) > 0 &&
          style.outlineColor !== "rgba(0, 0, 0, 0)";
        const ringed = style.boxShadow !== "none";
        const index = [...document.querySelectorAll("*")].indexOf(el);
        return {
          key: `${el.tagName}#${index}`,
          kind: el.tagName.toLowerCase(),
          name: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40),
          visible: outlined || ringed,
        };
      });
      if (!focused || visited.has(focused.key)) break;
      visited.add(focused.key);
      kinds.add(focused.kind);
      expect(focused.visible, `${route}: focus on ${focused.kind} "${focused.name}" is visible`).toBe(
        true,
      );
    }

    expect(kinds.has("a"), `${route} tabbed through links`).toBe(true);
    if (route === "/") {
      for (const kind of ["input", "textarea", "button"]) {
        expect(kinds.has(kind), `${route} tabbed through a ${kind}`).toBe(true);
      }
    }
  }
});

test.describe("with reduced motion emulated", () => {
  test.use({ reducedMotion: "reduce" });

  // CSS animations and transitions currently playing, by the element they animate.
  const runningAnimations = (page: Page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === "running")
        .map((a) => {
          const target = (a.effect as KeyframeEffect | null)?.target;
          return `${a.constructor.name} on ${target?.tagName.toLowerCase()}.${target?.getAttribute("class") ?? ""}`;
        }),
    );

  test("no CSS animations run", async ({ page }) => {
    for (const route of await sitePages(page)) {
      await page.goto(route);
      await page.waitForLoadState("load");
      expect(await runningAnimations(page), route).toEqual([]);
    }
  });

  test("hovering links and buttons plays no transitions", async ({ page, isMobile }) => {
    test.skip(isMobile, "hover needs a mouse");
    await page.goto("/");
    const targets = [
      page.getByRole("link", { name: "Download CV" }),
      page.locator("#works").getByRole("link").first(),
      page.getByRole("button", { name: "Send message" }),
      page.getByRole("contentinfo").getByRole("link").first(),
    ];
    for (const target of targets) {
      await target.hover();
      expect(await runningAnimations(page)).toEqual([]);
    }
  });
});

test.describe("at a 375px-wide phone viewport", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("no page scrolls horizontally", async ({ page }) => {
    for (const route of await sitePages(page)) {
      await page.goto(route);
      await page.waitForLoadState("load");
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `${route} is no wider than the screen`).toBeLessThanOrEqual(
        overflow.clientWidth,
      );
    }
  });
});
