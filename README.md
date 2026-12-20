# byronwade.com

Personal site for Byron Wade: day-to-day plumbing, [*Leaks & Logic*](https://www.youtube.com/@LeaksAndLogic) on YouTube, two upcoming books (*Plumbing Code Playbook* and *The Trust Sale*), field notes, a résumé, and contact.

## Quick start

Use Node.js 24.x, as declared in `package.json`. The same declaration selects the
Vercel build and function runtime.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Routes

| Route | Purpose |
| ------- | --------- |
| `/` | Static *Leaks & Logic* channel homepage (`public/channel/index.html`) |
| `/videos`, `/videos/[id]` | Public catalog from `content/youtube/videos.json` |
| `/books`, `/books/[slug]` | Upcoming books |
| `/blog`, `/blog/[slug]` | Field notes from Markdown (`content/blog/`) |
| `/resume` | Résumé (with PDF export) |
| `/contact` | Contact form (Resend) |
| `/privacy`, `/terms` | Legal |

Retired software routes (`/projects`, `/portfolio`, `/work`) permanently redirect home. `/projects/plumbing-code-playbook` permanently redirects to `/books/plumbing-code-playbook`.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full folder map.

## Governance

This repository uses [Thorbis Design](https://design.thorbis.com), ported from
[byronwade/thorbis-design](https://github.com/byronwade/thorbis-design).
See [the source map and sync guide](docs/THORBIS-DESIGN-PORT.md) for the pinned
revision and CSS/Tailwind adapters. Site-specific governance stays here.

| File | Owns | Read it when |
| --- | --- | --- |
| [`PROJECT_PROFILE.md`](PROJECT_PROFILE.md) | Users, owners, dependencies, commands, budgets, exceptions | **First.** The other two are only authoritative once this is accurate |
| [`DESIGN.md`](DESIGN.md) | Design judgment, composition, density, motion, accessibility, the quality gate | Any change that renders UI |
| [`AGENTS.md`](AGENTS.md) | How work is done, operating modes, reuse ladder, cleanup bounds, verification | Every task |
| [`docs/DESIGN_RESEARCH_BASIS.md`](docs/DESIGN_RESEARCH_BASIS.md) | Why the standard says what it says | Only when revising the standard |

Two rules do most of the work:

- **A reference is not a write.** Asking to look at, review, or audit something
  is read-only. A URL or an available write tool does not grant permission to
  edit. `AGENTS.md` opens with the mode table.
- **One source of truth per value.** `app/globals.css` owns every design value,
  including the `--motion-*` curves and durations. Page-local constants and
  second scales are drift, not style.

Design values are never duplicated into Markdown. These files describe decisions
and point at the code that holds the values.

## Scripts

| Command | Description |
| --------- | ------------- |
| `npm run dev` | Dev server |
| `npm run dev:turbo` | Dev with Turbopack |
| `npm run sync:youtube` | Refresh `content/youtube/videos.json` from YouTube (Data API v3 or public feeds) |
| `npm run build` | Production build (runs `prebuild` catalog → homepage patch) |
| `npm run lint` / `lint:fix` | Ultracite over Biome ,  **local release gate** |
| `npm run type-check` | `next typegen` + strict TypeScript ,  **local release gate** |
| `npm run knip` | Unused files, exports, types, deps ,  **local release gate**, at zero |
| `npm run check` | Lint, then type-check and knip |
| `npm test` | Contact, YouTube catalog, content-date, and front-matter regressions; no live services (Node 22.18+) |
| `npm run test:rendered` | Browser contracts after `npm run build` |
| `npm run audit:react` | react-doctor. React codebase health |
| `npm run audit:ui` | shadcn registry/config check |
| `npm run audit:deploy` | `vercel build` (needs a linked project) |
| `npm run perf:budget` | Build + Lighthouse against `lighthouse-budget.json` |
| `npm run clear` | Remove `.next` and `node_modules` |

Run all four release gates locally before publishing, plus `npm test` for contact
or catalog changes and `npm run test:rendered` after the build. The checked-in
Actions workflow is manual-only; local checks or Depot are the release gate.

Publication dates are calendar days. Use `safeFormatDate` / `safeISODate` from
`lib/markdown-utils.ts` for content dates and year groups, including serialized
UTC-midnight YAML dates. Direct local formatting of those ISO strings can display
the previous day or year. Non-midnight timestamps retain local-time formatting.
An impossible calendar day is rejected whether or not it is quoted; it is not
moved to the next real day.

## Tech

Next.js 16 (App Router, React Compiler) · React 19 · TypeScript strict with
`noUncheckedIndexedAccess` · Tailwind CSS v4 · Base UI primitives · Ultracite
over Biome · knip · Vercel.

`PROJECT_PROFILE.md` holds the approved-dependency table, including why each one
is there and what it replaces.

## Environment

Create `.env.local`. All are server-only except `NEXT_PUBLIC_BASE_URL`:

| Variable | Used for |
| --- | --- |
| `RESEND_API_KEY` | Contact form delivery |
| `YOUTUBE_API_KEY` | Optional. YouTube Data API v3 for `scripts/sync-youtube.mjs` and `/api/cron/sync-youtube`. Without it, the sync uses public channel pages, Atom feeds, and oEmbed |
| `CRON_SECRET` | Required for `/api/cron/sync-youtube`. Vercel Cron sends `Authorization: Bearer ${CRON_SECRET}`. Unset returns 503 |
| `GITHUB_SYNC_TOKEN` | Optional. GitHub REST token so the cron can commit catalog, homepage, and episode field-note updates to `main` |
| `VERCEL_DEPLOY_HOOK_URL` | Optional. If the catalog changed and no GitHub token is set, the cron POSTs this hook instead |
| `NEXT_PUBLIC_BASE_URL` | Overrides the site origin in canonical URLs, the sitemap, the feed and metadata. Defaults to `https://www.byronwade.com`, the host production serves; leave it unset in production |

Every YouTube fetch degrades to a usable fallback, so the site builds and runs
with these unset. The twice-daily cron is a no-op until `CRON_SECRET` is set.
