# AGENTS.md

Personal portfolio site: Astro (static output) + Tailwind CSS v4, with React used only for interactive islands. Deployed to Netlify on push to `main`. The rebuild is specified in issue #1 and broken into sub-issues.

## Commands

- `npm run dev`: dev server
- `npm run build`: `astro check` + static build into `dist/`
- `npm test`: build, then Playwright end-to-end tests against the built site (served by `astro preview`)

## Conventions

- Test only at one level: Playwright against the built site. Assert on what a visitor sees and on the HTML output, never on component internals or class names.
- Design tokens (colours, fonts) live in the Tailwind `@theme` block of the global stylesheet; use them instead of hard-coded values.
- Projects are Markdown files in an Astro content collection, validated by schema at build time. No database, no admin panel.
- Ship no JavaScript by default; hydrate React islands only where interaction is needed, and respect `prefers-reduced-motion`.
- Pin dependencies to exact versions, choosing releases at least two weeks old.
- `legacy/` holds assets from the old site awaiting porting; it is not part of the build.

## Agent skills

### Issue tracker

GitHub Issues on sageAdi/portfolio_cv, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
