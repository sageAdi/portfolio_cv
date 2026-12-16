import { execFile } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const repoRoot = path.resolve(import.meta.dirname, "../..");
const coverSvg = path.join(repoRoot, "src/content/projects/resume-creator-cover.svg");

export interface FixtureBuild {
  ok: boolean;
  output: string;
  /** Reads a built page, e.g. `page("/projects/foo")`. */
  page(route: string): Promise<string>;
}

/**
 * Builds a throwaway copy of the site whose projects collection holds only
 * the given Markdown files (name → contents). Every fixture can reference
 * `./cover.svg`. The real content folder is never touched.
 *
 * `dir` must sit inside the repo so the copy resolves the repo's node_modules.
 */
export async function buildFixtureSite(
  dir: string,
  projects: Record<string, string>,
): Promise<FixtureBuild> {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  for (const entry of ["src", "public", "astro.config.mjs", "tsconfig.json"]) {
    await cp(path.join(repoRoot, entry), path.join(dir, entry), { recursive: true });
  }

  const projectsDir = path.join(dir, "src/content/projects");
  await rm(projectsDir, { recursive: true });
  await mkdir(projectsDir);
  await cp(coverSvg, path.join(projectsDir, "cover.svg"));
  for (const [name, contents] of Object.entries(projects)) {
    await writeFile(path.join(projectsDir, name), contents);
  }

  const astro = path.join(repoRoot, "node_modules/.bin/astro");
  let ok = true;
  let output: string;
  try {
    const result = await run(astro, ["build", "--root", dir], { cwd: dir });
    output = result.stdout + result.stderr;
  } catch (error) {
    ok = false;
    const { stdout = "", stderr = "" } = error as { stdout?: string; stderr?: string };
    output = stdout + stderr;
  }

  return {
    ok,
    output,
    page: (route) => readFile(path.join(dir, "dist", route, "index.html"), "utf8"),
  };
}

/** Frontmatter for a valid project; override or drop (`undefined`) fields as needed. */
export function projectFile(
  overrides: Record<string, string | undefined> = {},
  body = "## Problem\n\nA fixture.\n",
): string {
  const fields: Record<string, string | undefined> = {
    title: "Fixture Project",
    summary: "A fixture project.",
    role: "Solo developer",
    stack: "[Astro]",
    cover: "./cover.svg",
    date: "2024-01-01",
    order: "1",
    ...overrides,
  };
  const frontmatter = Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  return `---\n${frontmatter}\n---\n\n${body}`;
}
