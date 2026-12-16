import { test, expect, type Page } from "@playwright/test";

const works = (page: Page) => page.locator("section#works");

test.describe("Works section", () => {
  test("is reachable at the #works anchor with its heading", async ({ page }) => {
    await page.goto("/#works");
    await expect(works(page)).toBeVisible();
    await expect(works(page).getByRole("heading", { name: "A selection of my work" })).toBeVisible();
  });

  test("lists the featured seed projects in ascending order, each linking to its case study", async ({
    page,
  }) => {
    await page.goto("/");
    const cards = works(page).getByRole("article");
    await expect(cards.getByRole("heading", { level: 3 })).toHaveText([
      "Complaint Management",
      "Resume Creator",
    ]);
    await expect(cards.nth(0).getByRole("link", { name: "Complaint Management" })).toHaveAttribute(
      "href",
      "/projects/complaint-management",
    );
    await expect(cards.nth(1).getByRole("link", { name: "Resume Creator" })).toHaveAttribute(
      "href",
      "/projects/resume-creator",
    );
  });

  test("each card shows the project's cover, summary and tech stack", async ({ page }) => {
    await page.goto("/");
    const card = works(page).getByRole("article").filter({ hasText: "Resume Creator" });

    const cover = card.getByRole("img", { name: /Resume Creator/ });
    await cover.scrollIntoViewIfNeeded();
    await expect(cover).toBeVisible();
    // Natural size > 0 means the optimised image actually loaded.
    await expect
      .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);

    await expect(
      card.getByText("An Android app that turns a user's details into a resume saved as a PDF."),
    ).toBeVisible();
    await expect(card.getByRole("list", { name: "Tech stack" }).getByRole("listitem")).toHaveText([
      "Android",
      "Java",
      "iText",
    ]);
  });

  test.describe("cover tilt", () => {
    test.skip(({ isMobile }) => isMobile, "tilt follows a mouse pointer");

    // The cover's on-screen transform: the image's own plus its ancestors' inside the card.
    const coverTransforms = (page: Page) =>
      works(page)
        .getByRole("img", { name: /Complaint Management/ })
        .evaluate((img) => {
          const transforms: string[] = [];
          for (let el: Element | null = img; el && el.tagName !== "ARTICLE"; el = el.parentElement) {
            transforms.push(getComputedStyle(el).transform);
          }
          return transforms.filter((t) => t !== "none");
        });

    // Moves the mouse to the top-left part of the cover, repeatedly until the island has hydrated.
    const hoverCover = async (page: Page) => {
      const cover = works(page).getByRole("img", { name: /Complaint Management/ });
      await cover.scrollIntoViewIfNeeded();
      const box = (await cover.boundingBox())!;
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2, { steps: 4 });
    };

    test("tilts the cover towards the pointer", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("/");
      await expect
        .poll(async () => {
          await page.mouse.move(0, 0);
          await hoverCover(page);
          return coverTransforms(page);
        })
        .not.toEqual([]);

      await page.mouse.move(0, 0);
      await expect.poll(() => coverTransforms(page)).toEqual([]);
    });

    test("keeps the cover still when the visitor prefers reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await hoverCover(page);
      // Give a client:visible island time to hydrate before asserting nothing moved.
      await page.waitForLoadState("networkidle");
      await hoverCover(page);
      await page.waitForTimeout(500);
      expect(await coverTransforms(page)).toEqual([]);
    });
  });
});
