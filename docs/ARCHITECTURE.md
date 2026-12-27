# Architecture

Personal site for Byron Wade: Leaks & Logic on YouTube, two upcoming plumbing
books, field notes, a resume, and contact. TanStack Start (React 19, TanStack
Router file routes, Vite 8) running as one Cloudflare Worker. The site moved
from Next.js 16 on Vercel on 2026-12-26; sections marked *historical* describe
the earlier build.

## Runtime

- **Worker:** `origin-byronwade-com` (`wrangler.jsonc`), entry `src/server.ts`.
  Custom domains `www.byronwade.com` and `byronwade.com`. Compatibility flags
  `nodejs_compat` and `global_fetch_strictly_public`; smart placement; logs on.
- **Static files:** `public/` is served through the `ASSETS` binding. Headers come
  from `public/_headers` (`/assets/*` immutable for a year; `/fonts/*` and `/og/*`
  seven days with stale-while-revalidate; `/channel/*` one hour; the resume PDF one
  hour, revalidated, `noindex`).
- **Entry (`src/server.ts`):** `fetch` answers redirects first (all 308), then
  serves `/` from the static channel page (`public/channel/index.html`, imported
  as raw text with its own CSP and `Cache-Control: public, max-age=0, must-revalidate`).
  Everything else goes to the TanStack handler. Every response gets
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and
  `X-XSS-Protection`; `X-Powered-By` is removed; HTML defaults to
  `public, max-age=0, must-revalidate`.
- **Redirects (`src/lib/redirects.ts`):** `/rss.xml` to `/feed.xml`, retired paths,
  trailing slashes, the Field Notes episode slug to its authored post,
  `/blog/topic` to `/blog`, and `/projects/*` to `/books/*`. The apex to www
  redirect is a Cloudflare Dynamic Redirect Rule; the Worker keeps a 308 fallback.
- **Scheduled handler:** `scheduled()` runs the YouTube catalog sync (see Data).
- **Secrets:** Worker secrets set with `wrangler secret put` and declared in
  `src/env.d.ts`: `RESEND_API_KEY`, `CRON_SECRET`, `GITHUB_SYNC_TOKEN`,
  `GITHUB_SYNC_OWNER`, `GITHUB_SYNC_REPO`, `GITHUB_SYNC_BRANCH`, `YOUTUBE_API_KEY`.
  Local development reads `.dev.vars` (gitignored).

## Framework and build

- **Vite plugins (`vite.config.ts`):** `@cloudflare/vite-plugin` with
  `viteEnvironment: { name: "ssr" }`, `tanstackStart()`, `@tailwindcss/vite`,
  `@vitejs/plugin-react`, and the React Compiler through
  `@rolldown/plugin-babel` with `reactCompilerPreset()`.
- **Path alias:** `@/*` resolves to `./src/*` (`tsconfig.json`, `vite.config.ts`).
- **Routes:** `src/routes/`, flat TanStack names. `src/routeTree.gen.ts` is
  generated and committed. `src/router.tsx` creates the router with not-found and
  error components.
- **Data loading:** route loaders call server functions in `src/server/*.ts`
  (`createServerFn` with `.validator()`). There are no React Server Components.
- **Layout:** `src/components/**` (components), `src/lib/**` (domain and data),
  `src/hooks/**` (client behavior), `src/styles/{globals,app,channel}.css`.
- **Build:** `npm run build` runs `prebuild` (`scripts/sync-youtube.mjs --from-catalog`),
  then `vite build`, which writes `dist/client` and `dist/server`.

## Layout

Every page is wrapped by `src/components/layout/site-layout.tsx` (`SiteLayout`),
which renders the fixed header, the page `main`, and the footer. `src/components/layout/site-header.tsx`
combines `nav-dock.tsx` navigation (which draws the brand link) with the
`dock-toolbar.tsx` search and theme controls. Base UI owns the anchored menu and
search panels (`header-popover.tsx`, `header-popover-content.tsx`,
`header-search-panel.tsx`). Content width and gutters come from
`src/components/layout/site-shell.tsx`.

On extra-wide screens a breadcrumb sits beside the header. `breadcrumb-trail.ts`
takes labels from the search index and links only parent paths that are real
pages. URLs that are not pages show no trail, so a label taken from the path
cannot differ from the static 404 shell.

Theme is light/dark with a toggle in the header. An inline script in
`src/routes/__root.tsx` sets the class before paint (`theme-provider.tsx`,
`use-theme-toggle.ts`).

Errors: `src/components/common/error-boundary.tsx` and `route-error.tsx` keep the
shell on a route failure and offer a retry. `error-notice.tsx` holds the
recovery wording and the full-navigation homepage link. Neither boundary schedules
reloads, so a persistent render failure cannot cause a navigation loop.

## Homepage

`/` is the Leaks & Logic channel page: static HTML from `public/channel/index.html`,
served by `src/server.ts`. Its assets live under `/channel/` (`site.css`, `site.js`,
`navigation.css`, `inter.woff2`, `leaks-and-logic.webp`). The page is not a
`SiteShell` route. `public/channel/index.html` carries Person and Organization
`sameAs` links (YouTube, not Facebook) and VideoObjects for current episodes,
recent Shorts, and both forthcoming books. The YouTube sync rewrites the section
between the `YOUTUBE_*` comment markers.

## Route map

| Route | File | Purpose |
|-------|------|---------|
| `/` | `public/channel/index.html` via `src/server.ts` | Static channel homepage |
| `/videos`, `/videos/$id` | `src/routes/videos.index.tsx`, `videos.$id.tsx` | Catalog from `content/youtube/videos.json` |
| `/books`, `/books/$slug` | `src/routes/books.index.tsx`, `books.$slug.tsx` | Upcoming books (Plumbing Code Playbook, The Trust Sale) |
| `/blog`, `/blog/$slug` | `src/routes/blog.index.tsx`, `blog.$slug.tsx` | Field notes from `content/blog/`. Unknown slugs and drafts 404 in production |
| `/blog/topic/$topic` | `src/routes/blog.topic.$topic.tsx` | Topic pages from `src/lib/blog-topic.ts` |
| `/resume` | `src/routes/resume.tsx` | Resume, with print rules that also shape the PDF |
| `/contact` | `src/routes/contact.tsx` | Contact form, server function `src/server/contact.ts` |
| `/search` | `src/routes/search.tsx` | Site search. `?q=` uses `src/lib/search-match.ts`. Server data from `src/server/search.ts`. `noindex` |
| `/privacy`, `/terms` | `src/routes/privacy.tsx`, `terms.tsx` | Legal pages |
| `/sitemap.xml` | `src/routes/sitemap[.]xml.ts` | Built by `src/lib/sitemap.ts` |
| `/feed.xml` | `src/routes/feed[.]xml.ts` | RSS, built by `src/lib/feed.ts` |
| `/robots.txt` | `src/routes/robots[.]txt.ts` | Built by `src/lib/robots.ts` |
| `/llms.txt`, `/llms-full.txt` | `src/routes/llms[.]txt.ts`, `llms-full[.]txt.ts` | Built by `src/lib/llms-txt.ts` |
| `/api/og` | `src/routes/api/og.tsx` | Share cards (Satori and resvg on the Worker) |
| `/api/resume-pdf` | `src/routes/api/resume-pdf.ts` | Serves `public/byron-wade-resume.pdf` as `byron-wade-resume.pdf` |
| `/api/cron/sync-youtube` | `src/routes/api/cron/sync-youtube.ts` | Secret-gated catalog sync |

Route metadata uses `routeHead()` from `src/lib/seo.ts`. Root meta and links are
in `src/lib/root-head.ts`. Canonical links appear on leaf routes only. Repeated
tags (article tags, authors, alternate locales) render through
`src/components/common/page-meta.tsx`. JSON-LD uses `src/components/common/json-ld.tsx`.

Every absolute address the site publishes derives from one site origin in
`src/lib/site.ts`, which defaults to `https://www.byronwade.com`. `tests/site-origin.test.mjs`
rejects a hardcoded origin elsewhere.

Crawlers obey the most specific robots.txt group that names them (RFC 9309), so
`src/lib/robots.ts` keeps shared rules in the `*` group. Share cards are
crawlable; other `/api/` routes are not. `tests/robots.test.mjs` checks the policy.

## Content and data

- **Markdown:** `content/blog/*.md` is read with `import.meta.glob` (no `node:fs`
  in the Worker) and parsed with `gray-matter` in `src/lib/blog.ts`. Markdown
  rendering and table-of-contents slugs use `src/lib/markdown.ts`,
  `src/lib/markdown-utils.ts`, and `src/server/markdown.tsx`.
- **Drafts:** `draft: true` posts are excluded from production pages, search,
  feed, sitemap, and slugs.
- **Dates:** `src/lib/markdown-utils.ts` validates publication dates: complete ISO
  calendar strings, ISO timestamps with an explicit timezone, and valid YAML Date
  objects. Posts without a valid publication date are excluded and logged. No
  loader substitutes the build date. Static sitemap entries omit modification dates.
- **Front matter:** `src/lib/content-matter.ts` reads front matter as `unknown` and
  reads each field through `frontMatterFields`. A wrongly typed value is logged and
  read as absent. Impossible calendar dates such as `2026-02-30` are not shifted.
- **Field notes from episodes:** `content/blog/episode-*.md` with `autoGenerated: true`
  are generated from the catalog. An authored post for the same episode wins. The
  episode card sits above the prose.
- **YouTube catalog:** `content/youtube/videos.json`, read by `src/lib/youtube.ts`.
  Pages never fetch YouTube at request time. `scripts/sync-youtube.mjs` (Node file
  adapter, `npm run sync:youtube`) and `src/lib/youtube-sync.ts` (Worker adapter)
  both run the core logic in `src/lib/youtube-sync-core.mjs`. The core has no
  filesystem access. It uses the YouTube Data API v3 when `YOUTUBE_API_KEY` is set,
  otherwise public channel pages, Atom feeds, and oEmbed. Private, unlisted, and
  deleted videos are pruned. It never invents titles, descriptions, or chapters.
- **Catalog sync trigger:** the Worker cron (`0 6,18 * * *`) and
  `GET /api/cron/sync-youtube` with `Authorization: Bearer <CRON_SECRET>`. The route
  answers 503 when the secret is unset and 401 when it is wrong; the comparison is
  constant-time (`src/lib/cron-auth.ts`). When the catalog changed, the Worker
  commits it through `GITHUB_SYNC_TOKEN`. Without that token nothing is written.
- **Search:** `src/lib/search-index.ts` builds the index and `src/lib/search-text.ts`
  reads body text from the renderer's element tree. `src/lib/search-match.ts`
  applies the shared 120-character query limit.
- **Books:** `src/lib/books.ts` holds the upcoming book outlines.
- **SEO and JSON-LD:** `src/lib/seo.ts`. `src/lib/site.ts` holds public profiles.
  Share-card URLs come from one builder in `src/lib/seo.ts`; the fonts and
  background are described in `docs/PERFORMANCE.md`.

## Resume PDF

No browser runs in the Worker. `scripts/generate-resume-pdf.mjs`
(`npm run generate:resume-pdf`) prints `/resume` through `puppeteer-core` and a
local Chrome against `npm run preview`, with A4 and 0.5in margins. It waits for
`[data-resume-email]`. Its output, `public/byron-wade-resume.pdf`, is committed
and served as a static file. `GET /api/resume-pdf` returns it as an attachment
named `byron-wade-resume.pdf`. Changing the resume means regenerating that PDF.

## Contact

`src/server/contact.ts` validates input and sends through Resend
(`src/lib/send-email.ts`) with `RESEND_API_KEY`. Client state lives in
`src/hooks/use-contact-form.ts`. The email address is shown only through
`ObfuscatedEmail`. See `docs/SPAM_PROTECTION.md`.

## Components

```
src/components/
  layout/        # Header, navigation, search, footer, site shell, breadcrumb
  blog/          # Field notes UI
  books/         # Upcoming-book pages
  videos/        # Leaks & Logic catalog UI
  contact/       # Contact client component
  resume/        # Resume actions
  common/        # Theme, page meta, JSON-LD, markdown, page outline, error boundary, empty state
  ui/            # Generic primitives (Base UI popover; native button, input, textarea)
```

Article sharing and the contact form share `src/hooks/use-copy-to-clipboard.ts`.
`src/components/ui/obfuscated-contact.tsx` owns revealed-address wrapping.

## Historical: Next.js build

Before 2026-12-26 the site was a Next.js 16 App Router application on Vercel. It
used `app/` routes, `components/` and `lib/` folders, `next/font`, `next/image`,
`next-themes`, Vercel Analytics and Speed Insights, a Vercel cron, and a
Puppeteer-driven resume route. Those pieces were removed in the migration; the
Data Cache, `outputFileTracingIncludes`, prerender-manifest audits and Vercel CDN
policies described in earlier revisions of this file no longer apply.
