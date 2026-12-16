# Portfolio

Personal portfolio of Aditya Maurya, built with [Astro](https://astro.build), Tailwind CSS and React islands. Deployed on Netlify on every push to `main`.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (Node 22.23+ required) |
| `npm run dev` | Start the dev server at `http://localhost:4321` |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm test` | Build, then run the Playwright tests against the built site |
| `npm run test:e2e` | Run the Playwright tests against an existing build |

First run of the tests needs a browser: `npx playwright install chromium`.
