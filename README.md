# byronwade.com

Personal site for Byron Wade: day-to-day plumbing, [*Leaks & Logic*](https://www.youtube.com/@LeaksAndLogic)
on YouTube, two upcoming books (*Plumbing Code Playbook* and *The Trust Sale*), Field Notes, a
résumé, and contact.

One Cloudflare Worker serves all of it. TanStack Start renders the pages, Vite builds them, and
the same Worker runs the twice-daily YouTube sync. There is no Node server, no database, and no
browser in the runtime.

## Quick start

Use Node.js 24.x, as declared in `package.json`.

```bash
npm install
npm run dev        # http://localhost:5173, running in workerd through the Cloudflare Vite plugin
```

`npm run dev` and `npm run preview` both run the Worker in the real Workers runtime, so what you
see locally is what ships. Secrets for local work go in `.dev.vars`; that file is gitignored.

## How a request is served

```text
request ─▶ src/server.ts (Worker fetch)
            ├─ redirect?            308 from src/lib/redirects.ts (retired paths, trailing slash, apex)
            ├─ GET /                static channel page, public/channel/index.html (bundled ?raw)
            ├─ /assets, /fonts, …   static assets, headers from public/_headers
            └─ everything else      TanStack Start handler
                                     ├─ page routes      src/routes/*.tsx, loaders call server fns
                                     └─ server routes    sitemap, feed, robots, llms, /api/*
            ▼
          withSiteHeaders()         nosniff, frame DENY, X-Powered-By stripped, HTML cache default

cron 0 6,18 * * * ─▶ scheduled() ─▶ src/lib/youtube-sync.ts ─▶ commit catalog changes to GitHub
```

Content is Markdown and JSON in `content/`, loaded with `import.meta.glob` and bundled at build
time. The Worker never reads the filesystem. Publishing a post or a catalog change means
committing it and deploying.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Static *Leaks & Logic* channel homepage (`public/channel/index.html`) |
| `/videos`, `/videos/$id` | Public catalog from `content/youtube/videos.json` |
| `/blog`, `/blog/$slug`, `/blog/topic/$topic` | Field Notes from `content/blog/`, with reading time, table of contents and topic pages |
| `/books`, `/books/$slug` | Upcoming books |
| `/resume` | Résumé, with a PDF download |
| `/contact` | Contact form, delivered through Resend |
| `/search` | Site search over posts, videos, books and pages |
| `/privacy`, `/terms` | Legal |
| `/sitemap.xml`, `/feed.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` | Machine-readable endpoints |
| `/api/og` | Share card PNG (satori + resvg-wasm), cached with the Workers Cache API |
| `/api/resume-pdf` | `public/byron-wade-resume.pdf` as an attachment |
| `/api/cron/sync-youtube` | Manual YouTube sync, `Authorization: Bearer $CRON_SECRET` |

Every redirect is a permanent 308. Retired software routes (`/projects`, `/portfolio`, `/work`)
go home, `/projects/plumbing-code-playbook` goes to `/books/plumbing-code-playbook`, `/rss.xml`
goes to `/feed.xml`, and an auto-generated episode slug goes to the Field Note written from it.
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the full map.

## What it does

- **SEO on every route.** Title, description, canonical, Open Graph, Twitter and JSON-LD come from
  each route's `head()` through `routeHead()` in `src/lib/seo.ts`. Repeated tags such as
  `article:tag` render through `RepeatedMeta`, which React 19 hoists into `<head>`.
- **Field Notes from episodes.** The sync writes an episode post for each long-form video. When
  Byron writes his own Field Note for that episode, the authored post wins, the episode slug
  redirects to it, and the episode card sits above the prose.
- **YouTube sync.** The Data API v3 when `YOUTUBE_API_KEY` is set; otherwise public channel pages,
  Atom feeds and oEmbed. Every fetch degrades to a usable fallback, and an empty result never
  replaces a populated catalog.
- **Contact without exposed addresses.** The form posts to a server function that calls Resend
  with a UUID idempotency key and a request deadline. Email addresses render only through
  `ObfuscatedEmail` and decode after hydration
  ([docs/SPAM_PROTECTION.md](docs/SPAM_PROTECTION.md)).
- **Themes without a flash.** An inline script in the root head sets the theme class before first
  paint; a small React context handles the toggle.
- **No tracking.** No analytics, no tracking cookies.

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | [TanStack Start](https://tanstack.com/start) + TanStack Router | File routes, typed loaders and server functions, SSR on Workers |
| UI | React 19.2 with the React Compiler | No hand-written memoization |
| Build | Vite 8 + `@cloudflare/vite-plugin` | Dev, preview and production all run in workerd |
| Runtime | Cloudflare Workers + static assets | One deploy unit; smart placement; cron triggers |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), Thorbis Design tokens | One source of truth: `src/styles/globals.css` |
| Primitives | Base UI, Phosphor icons | Accessible behaviour without a component kit |
| Content | Markdown + gray-matter, `import.meta.glob` | Bundled at build time; zero runtime I/O |
| Share cards | satori + `@resvg/resvg-wasm` | PNGs rendered inside the Worker |
| Email | Resend | Contact form delivery |
| Quality | TypeScript strict (`noUncheckedIndexedAccess`), Ultracite over Biome, knip, Vitest | All four gate every change |

`PROJECT_PROFILE.md` holds the approved-dependency table: why each package is there and what it
replaces.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server in workerd |
| `npm run build` | `prebuild` syncs from the committed catalog, then Vite builds `dist/client` and `dist/server` |
| `npm run preview` | Serves the production build in workerd at `http://localhost:4173` |
| `npm run deploy` | Build, then `wrangler deploy` |
| `npm run type-check` | `tsc --noEmit`. **Release gate** |
| `npm run lint` | Ultracite over Biome. **Release gate** (`npm run format` applies fixes) |
| `npm run knip` | Unused files, exports, types and dependencies, held at zero. **Release gate** |
| `npm test` | Vitest: routing, SEO, content, contact, catalog, cron and design contracts. **Release gate** |
| `npm run check` | Lint, type-check and knip in one pass |
| `npm run sync:youtube` | Refresh `content/youtube/videos.json`, the homepage and episode posts from YouTube |
| `npm run generate:resume-pdf` | Print `/resume` from a running preview to `public/byron-wade-resume.pdf` |
| `npm run cf-typegen` | Regenerate `worker-configuration.d.ts` after editing `wrangler.jsonc` |

Run all four gates and `npm run build` before publishing. The GitHub Actions workflow is
manual-only; local runs are the release gate.

## Environment and secrets

Nothing is required to build or run locally. Each feature that needs a secret answers sensibly
without it. In production these are Worker secrets (`wrangler secret put NAME`); locally they go
in `.dev.vars`. They are declared for TypeScript in `src/env.d.ts`.

| Secret | Used for | When unset |
| --- | --- | --- |
| `RESEND_API_KEY` | Contact form delivery, read through `process.env` (`nodejs_compat`) | The form shows its delivery error; nothing is sent |
| `CRON_SECRET` | Bearer token for `/api/cron/sync-youtube` | The endpoint answers 503 |
| `YOUTUBE_API_KEY` | YouTube Data API v3 | The sync reads public pages, feeds and oEmbed |
| `GITHUB_SYNC_TOKEN` | Lets the sync commit the catalog, homepage and episode posts to `main` | The sync runs but persists nothing |
| `GITHUB_SYNC_OWNER`, `GITHUB_SYNC_REPO`, `GITHUB_SYNC_BRANCH` | Override the commit target | `byronwade` / `byronwade.com` / `main` |

The site origin is fixed at `https://www.byronwade.com` in `src/lib/site.ts`.

## Deployment

Production is the Worker `origin-byronwade-com`, configured in `wrangler.jsonc`:

- **Custom domains.** `www.byronwade.com` and `byronwade.com` are both attached as custom domains.
  The apex answers with a Cloudflare Dynamic Redirect Rule to `www`. The Worker keeps a 308
  fallback for the apex in case the rule is ever removed.
- **Cron.** `0 6,18 * * *` runs `scheduled()` in `src/server.ts`, which runs the same sync as
  `npm run sync:youtube` and commits any change through the GitHub API. The catalog is bundled,
  so a change reaches visitors on the next deploy, when `prebuild` bakes it in. Connect Workers
  Builds to the repository if a push to `main` should deploy on its own.
- **Caching.** Hashed `/assets/*` are immutable for a year. Fonts and share-card assets cache for a
  week with a month of stale-while-revalidate. HTML revalidates on every request. The feed,
  sitemap and llms files cache for an hour. Static asset rules live in `public/_headers`; Worker
  responses get their headers in `src/server.ts` and the route handlers.

```bash
npm run check && npm test   # gates
npm run deploy              # build + wrangler deploy
```

The résumé PDF is a static file. After changing the résumé, run `npm run build`, start
`npm run preview`, run `npm run generate:resume-pdf`, and commit the new PDF.

## Project layout

```text
content/
  blog/                  Field Notes (Markdown + front matter)
  youtube/videos.json    Public video catalog, written by the sync
public/
  _headers               Cache and security headers for static assets
  channel/               Static channel homepage served at /
  fonts/, og/            Self-hosted fonts; share-card fonts and background
  byron-wade-resume.pdf  Printed by scripts/generate-resume-pdf.mjs
scripts/
  sync-youtube.mjs       Filesystem adapter for the YouTube sync
  generate-resume-pdf.mjs
  build-og-fonts.py, build-space-band.py
src/
  server.ts              Worker entry: redirects, homepage, headers, scheduled()
  router.tsx             Router, not-found and error boundaries
  routes/                File routes: pages and server routes (TanStack naming)
  server/                Server functions: blog, videos, search, contact
  components/            UI by area: layout, blog, books, common, ui, …
  lib/                   Content, SEO, sitemap, feed, robots, redirects, YouTube sync core
  hooks/, styles/        Client hooks; globals.css owns every design value
  env.d.ts               Worker secret types
tests/                   Vitest suites and fixtures
wrangler.jsonc           Worker name, domains, cron, assets binding
vite.config.ts           Cloudflare, TanStack Start, Tailwind, React Compiler
```

## Governance

This repository uses [Thorbis Design](https://design.thorbis.com), ported from
[byronwade/thorbis-design](https://github.com/byronwade/thorbis-design). See
[the source map and sync guide](docs/THORBIS-DESIGN-PORT.md) for the pinned revision and
CSS/Tailwind adapters. Site-specific governance stays here.

| File | Owns | Read it when |
| --- | --- | --- |
| [`PROJECT_PROFILE.md`](PROJECT_PROFILE.md) | Users, owners, dependencies, commands, budgets, exceptions | **First.** The other two are only authoritative once this is accurate |
| [`DESIGN.md`](DESIGN.md) | Design judgment, composition, density, motion, accessibility, the quality gate | Any change that renders UI |
| [`AGENTS.md`](AGENTS.md) | How work is done, operating modes, reuse ladder, cleanup bounds, verification | Every task |
| [`docs/DESIGN_RESEARCH_BASIS.md`](docs/DESIGN_RESEARCH_BASIS.md) | Why the standard says what it says | Only when revising the standard |

Two rules do most of the work:

- **A reference is not a write.** Asking to look at, review, or audit something is read-only. A
  URL or an available write tool does not grant permission to edit. `AGENTS.md` opens with the
  mode table.
- **One source of truth per value.** `src/styles/globals.css` owns every design value, including
  the `--motion-*` curves and durations. Page-local constants and second scales are drift, not
  style.

Design values are never duplicated into Markdown. These files describe decisions and point at the
code that holds the values.

Publication dates are calendar days. Use `safeFormatDate` / `safeISODate` from
`src/lib/markdown-utils.ts` for content dates and year groups, including serialized UTC-midnight
YAML dates. Direct local formatting of those ISO strings can display the previous day or year. An
impossible calendar day is rejected whether or not it is quoted; it is not moved to the next real
day.
