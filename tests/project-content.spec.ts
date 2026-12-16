import { test, expect } from "@playwright/test";
import { rm } from "node:fs/promises";
import { buildFixtureSite, projectFile } from "./support/fixture-site";

// These tests build throwaway copies of the site, so they don't need a browser
// per device: run them once, serially, with a generous timeout.
test.describe.configure({ mode: "serial", timeout: 180_000 });
test.skip(({ isMobile }) => isMobile, "build-level tests run once");

test.describe("project content validation", () => {
  test("a project file with a missing required field fails the build, naming the file and field", async ({}, testInfo) => {
    const dir = testInfo.outputPath("site");
    try {
      const build = await buildFixtureSite(dir, {
        "broken-project.md": projectFile({ title: undefined }),
      });
      expect(build.ok).toBe(false);
      expect(build.output).toContain("broken-project");
      expect(build.output).toMatch(/title/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("a project file with a wrongly typed field fails the build", async ({}, testInfo) => {
    const dir = testInfo.outputPath("site");
    try {
      const build = await buildFixtureSite(dir, {
        "typo-project.md": projectFile({ order: "first" }),
      });
      expect(build.ok).toBe(false);
      expect(build.output).toContain("typo-project");
      expect(build.output).toMatch(/order/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("optional links and the early-work label follow the frontmatter", async ({ page }, testInfo) => {
    const dir = testInfo.outputPath("site");
    try {
      const build = await buildFixtureSite(dir, {
        "live-only.md": projectFile({ liveUrl: "https://example.com/demo" }),
        "no-links.md": projectFile({ title: "No Links", order: "2" }),
      });
      expect(build.ok, build.output).toBe(true);

      await page.setContent(await build.page("projects/live-only"));
      await expect(page.getByRole("link", { name: "Live demo" })).toHaveAttribute(
        "href",
        "https://example.com/demo",
      );
      await expect(page.getByRole("link", { name: "View code" })).toHaveCount(0);
      await expect(page.getByText("Early work", { exact: true })).toHaveCount(0);

      await page.setContent(await build.page("projects/no-links"));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("No Links");
      await expect(page.getByRole("link", { name: /Live demo|View code/ })).toHaveCount(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
