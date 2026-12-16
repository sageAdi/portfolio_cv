import { test as base, expect } from "@playwright/test";
import { rm } from "node:fs/promises";
import { buildFixtureSite, projectFile, type FixtureBuild } from "./support/fixture-site";

// Each test builds a throwaway copy of the site in its own output folder,
// deleted afterwards (kept on failure, for debugging).
const test = base.extend<{ buildFixture: (projects: Record<string, string>) => Promise<FixtureBuild> }>({
  buildFixture: async ({}, use, testInfo) => {
    const dir = testInfo.outputPath("site");
    await use((projects) => buildFixtureSite(dir, projects));
    if (testInfo.status === testInfo.expectedStatus) {
      await rm(dir, { recursive: true, force: true });
    }
  },
});

// Build-level tests don't depend on the device: run them once, serially.
test.describe.configure({ mode: "serial", timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "build-level tests run once");

test.describe("project content validation", () => {
  test("a project file with a missing required field fails the build, naming the file and field", async ({
    buildFixture,
  }) => {
    const build = await buildFixture({ "missing-title.md": projectFile({ title: undefined }) });
    expect(build.ok, build.output).toBe(false);
    expect(build.output).toContain("missing-title");
    expect(build.output).toMatch(/title/);
  });

  test("a project file with a wrongly typed field fails the build", async ({ buildFixture }) => {
    const build = await buildFixture({ "wrong-type-order.md": projectFile({ order: "first" }) });
    expect(build.ok, build.output).toBe(false);
    expect(build.output).toContain("wrong-type-order");
    expect(build.output).toMatch(/order/);
  });

  test("a date that is not a calendar date fails the build", async ({ buildFixture }) => {
    const build = await buildFixture({ "year-only-date.md": projectFile({ date: "2024" }) });
    expect(build.ok, build.output).toBe(false);
    expect(build.output).toContain("year-only-date");
    expect(build.output).toMatch(/date/);
  });

  test("optional links and the early-work label follow the frontmatter", async ({ page, buildFixture }) => {
    const build = await buildFixture({
      "live-only.md": projectFile({ liveUrl: "https://example.com/demo" }),
      "no-links.md": projectFile({ title: "No Links", order: "2" }),
      "both-links.md": projectFile({
        order: "3",
        liveUrl: "https://example.com/demo",
        repoUrl: "https://example.com/repo",
      }),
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

    await page.setContent(await build.page("projects/both-links"));
    await expect(page.getByRole("link", { name: "Live demo" })).toHaveCount(1);
    await expect(page.getByRole("link", { name: "View code" })).toHaveAttribute(
      "href",
      "https://example.com/repo",
    );
  });
});
