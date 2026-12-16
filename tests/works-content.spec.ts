import { test as base, expect } from "@playwright/test";
import { rm } from "node:fs/promises";
import { buildFixtureSite, projectFile, type FixtureBuild } from "./support/fixture-site";

// Builds a throwaway copy of the site with its own projects (see project-content.spec.ts).
const test = base.extend<{ buildFixture: (projects: Record<string, string>) => Promise<FixtureBuild> }>({
  buildFixture: async ({}, use, testInfo) => {
    const dir = testInfo.outputPath("site");
    await use((projects) => buildFixtureSite(dir, projects));
    if (testInfo.status === testInfo.expectedStatus) {
      await rm(dir, { recursive: true, force: true });
    }
  },
});

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "build-level tests run once");

test("Works lists only featured projects, by ascending order rather than file name", async ({
  page,
  buildFixture,
}) => {
  const build = await buildFixture({
    "a-third.md": projectFile({ title: "Third", order: "30" }),
    "b-first.md": projectFile({ title: "First", order: "1" }),
    "c-hidden.md": projectFile({ title: "Hidden", order: "2", featured: "false" }),
    "d-second.md": projectFile({ title: "Second", order: "10", featured: "true" }),
  });
  expect(build.ok, build.output).toBe(true);

  await page.setContent(await build.page(""));
  const cards = page.locator("section#works").getByRole("article");
  await expect(cards.getByRole("heading", { level: 3 })).toHaveText(["First", "Second", "Third"]);
  const hrefs = await cards.getByRole("link").evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  );
  expect(hrefs).toEqual(["/projects/b-first", "/projects/d-second", "/projects/a-third"]);
});

test("Works shows a message instead of an empty list when no project is featured", async ({
  page,
  buildFixture,
}) => {
  const build = await buildFixture({
    "hidden.md": projectFile({ title: "Hidden", order: "1", featured: "false" }),
  });
  expect(build.ok, build.output).toBe(true);

  await page.setContent(await build.page(""));
  const works = page.locator("section#works");
  await expect(works.getByRole("article")).toHaveCount(0);
  await expect(works.getByRole("list")).toHaveCount(0);
  await expect(works.getByText(/new projects are on their way/i)).toBeVisible();
});
