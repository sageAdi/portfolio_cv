import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// One Markdown file per project; the file name is the slug (`/projects/<slug>`).
// Images referenced in frontmatter are resolved relative to the Markdown file.
const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      role: z.string(),
      stack: z.array(z.string()).nonempty(),
      cover: image(),
      liveUrl: z.url().optional(),
      repoUrl: z.url().optional(),
      // YAML parses `2024-01-31` as a date; no coercion, so `2024` is rejected.
      date: z.date(),
      featured: z.boolean().default(true),
      order: z.number(),
      earlyWork: z.boolean().default(false),
    }),
});

export const collections = { projects };
