// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// Absolute site URL for canonical and Open Graph links. SITE_URL wins (e.g. a custom domain),
// then Netlify's build-time URL (the site's primary address; `URL` is only trusted on Netlify,
// as other tools set it too), then the current Netlify address.
const netlifyUrl = process.env.NETLIFY === "true" ? process.env.URL : undefined;
const site = process.env.SITE_URL || netlifyUrl || "https://sageadiportfolio.netlify.app";

export default defineConfig({
  site,
  output: "static",
  // Share previews need PNGs, and project covers are SVGs. Safe here: every SVG is our own,
  // committed to the repo (the risk this guards against is untrusted, crafted SVGs).
  image: { dangerouslyProcessSVG: true },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
