# Project profile, byronwade.com

Completed adaptation of `PROJECT_PROFILE_TEMPLATE.md`. `DESIGN.md` and
`AGENTS.md` are only authoritative once this file is accurate; keep it current
when owners, commands, or dependencies change.

Every entry below was verified against the repository, not assumed.

## Identity

- **Project name:** byronwade.com
- **One-sentence purpose:** Byron Wade's personal site for day-to-day plumbing,
  *Leaks & Logic*, two upcoming books, field notes, a résumé, and contact.
- **Product maturity:** pre-production, single owner. Internal backward
  compatibility is not a default requirement.
- **Primary platforms:** web
- **Public or private surfaces:** entirely public. There is no authenticated
  area, no user accounts, and no database.
- **Regulatory, legal, privacy, or security constraints:** contact details are
  deliberately obfuscated (`docs/SPAM_PROTECTION.md`); the contact form sends
  through Resend; `/privacy` and `/terms` are published. The site runs no
  analytics and sets no tracking cookies. No PII is stored.

## Users and jobs

| User or role | Core job | Frequency | Environment | Main risk or failure cost |
| --- | --- | --- | --- | --- |
| Homeowner or trades viewer | Watch a Leaks & Logic episode, then find the matching field note or ask a question | Once, maybe twice | Phone more often than desktop | They never find Subscribe, the catalog, or contact |
| Book or education reader | Understand *Plumbing Code Playbook* and *The Trust Sale* without invented prices or dates | Occasional | Desktop or phone | Commerce claims that are not true |
| Press, sponsor, or speaking contact | Reach Byron for an episode, partnership, or plumbing inquiry | Rare | Desktop, often from YouTube | Wrong topics or leftover software positioning |
| Recruiter or licensing contact | Pull licenses, field skills, and dates quickly, often to PDF | Once | Desktop, skimming, frequently printing | Resume still reads as a software hire |
| Byron | Publish a field note or sync the YouTube catalog | Weekly-ish | Local editor or the Worker's twice-daily cron | Publishing requires touching component code |

The site has no repeat operational user. That single fact removes Workbench
from the profile and makes first-visit clarity the dominant design concern.

## Product personality

- **Primary traits:** direct, evidence-first, quietly confident, technically
  literate
- **Traits to avoid:** salesy, playful, corporate, mysterious, hype-driven
- **Canvas:** Thorbis light and dark themes retinted to a cool sky hue for the
  space theme (DESIGN.md §5.1): daylight and deep space
- **Density level:** comfortable for reading, compact for indexes. Never sparse
  for its own sake.
- **Motion personality:** crisp and near-still. Motion confirms and orients; it
  never performs.
- **Writing voice:** first person, plain, specific. Numbers where numbers help.
  No superlatives without evidence.
- **Reference products and the exact principle borrowed:**
  - Linear: quiet chrome, strong alignment, dense indexes that still breathe
  - Cursor: the real work is the proof; atmosphere frames it, never replaces it
  - Visitors: each page gets its own organizing move rather than one template
  - Apple HIG: direct manipulation, immediate response, reduced motion respected
- **Visual identities that must not be copied:** any of the above. Borrow the
  principle, express it through Thorbis Design, as explicitly directed by Byron.

## Surface profiles

| Profile | Used? | Owners or routes | Notes |
| --- | --- | --- | --- |
| Workbench | No | - | No authenticated or repeat-use operational surface exists |
| Guided | Yes | `/contact`, `/search`, the header search panel | Single focused task, interruption- and failure-aware |
| Evidence | Yes | `/resume`, `/blog/$slug`, `/books/$slug`, `/privacy`, `/terms` | Reader has a specific question; supports an executive and an audit read |
| Showcase | Yes | `/blog`, `/videos`, `/books` | The dominant profile for this site |
| Shared | Yes | 404, route error, `src/components/ui/`, `src/styles/globals.css` | System pages, plus one token system and one primitive set across all profiles |

Every route declares its profile through `SiteShell`'s required `profile` prop
(`src/components/layout/site-shell.tsx`), which renders `data-profile` on the page
container. `tests/design-system.test.mjs` checks that routes declare one. Header
and footer use the channel chrome (`max-w-[71.25rem]`); `SiteShell` keeps the
42rem reading measure and the step between a page's regions. `/` is the static
channel page (`public/channel/index.html`, served by `src/server.ts`), not a
`SiteShell` route.

## Repository ownership

- **Root design authority:** `DESIGN.md`
- **Root agent protocol:** `AGENTS.md` (`CLAUDE.md` points at it; it holds no rules of its own)
- **Nested instruction locations:** none currently
- **Architecture decisions:** `docs/ARCHITECTURE.md`
- **Runtime token owner:** `src/styles/globals.css` for the site shell and routes,
  `src/styles/channel.css` for the static `/` channel page. `src/styles/app.css`
  imports both. `@theme inline` surfaces the values to Tailwind.
  The share card (`src/routes/api/og.tsx`) needs sRGB hex values for its own
  drawing; `tests/share-card.test.mjs` covers the OG font files.
- **Component/primitives owner:** `src/components/ui/`
- **Recipes/patterns owner:** feature folders under `src/components/` (`blog/`,
  `books/`, `videos/`, `layout/`, `common/`, `contact/`, `resume/`).
- **Icon owner and approved family:** `@phosphor-icons/react`, reached through the
  pure `src/lib/icons.tsx` facade; individual wrappers in `src/lib/icons/`.
- **Typography owner and loading strategy:** `src/styles/globals.css` declares the
  Thorbis Inter and Geist Mono faces plus the resume signature. Self-hosted woff2
  files live in `public/fonts/`. The root document preloads the Latin Inter subset
  (`/channel/inter.woff2` for the channel page; see `src/lib/root-head.ts`). Share
  cards render static TrueType instances of Latin Inter from `public/og/`, built
  by `scripts/build-og-fonts.py`.
- **Motion token owner:** `src/styles/globals.css` (`--motion-*`), with SSR
  fallbacks in `src/lib/motion.ts`.
- **Theme owner:** inline script in `src/routes/__root.tsx`, `src/components/common/theme-provider.tsx`,
  toggled from the header through `src/hooks/use-theme-toggle.ts`. next-themes is removed.
- **Content/terminology owner:** `content/blog/*.md`,
  `content/youtube/videos.json`, read through `src/lib/blog.ts`,
  `src/lib/youtube.ts`, and `src/lib/books.ts`.
- **Accessibility owner:** `docs/UI_GUIDELINES.md`
- **Performance target owner:** `docs/PERFORMANCE.md` (targets, no enforcing script)

## Architecture and boundaries

- **Package/application map:** single TanStack Start application on one Cloudflare
  Worker. `src/routes/` file routes and server routes, `src/server.ts` Worker
  entry, `src/server/` server functions, `src/components/` UI, `src/lib/` domain
  and data, `src/hooks/` client behavior, `src/types/` third-party payload shapes,
  `src/styles/` CSS, `content/` Markdown, `public/` static files.
- **Allowed dependency direction:** `src/routes/` → `src/components/` → `src/lib/` →
  `src/types/`, with `src/server/` called from loaders.
- **Forbidden imports or cross-app access:** `src/lib/` must never import from
  `src/components/` or `src/routes/`. Enforced by `noImportCycles` plus review.
- **Server/client boundary rules:** no `"use client"` directives exist; routes are
  isomorphic. Secrets stay in server code (`src/server/`, `src/lib/youtube-sync.ts`,
  `src/lib/cron-auth.ts`). Node-only modules must not reach the Worker bundle.
- **Public API stability requirements:** published route URLs, `/api/*`,
  `/feed.xml`, `/sitemap.xml` and `/llms*.txt` response shapes, and `content/`
  front-matter keys are stable contracts.
- **Persisted data compatibility requirements:** none, no database.
- **Pre-production migration policy:** prefer the better contract, migrate every
  caller, delete the old path. Do not keep parallel implementations.
- **Generated-code ownership:** `src/routeTree.gen.ts` is generated by the TanStack
  router plugin and committed. `worker-configuration.d.ts` is generated by
  `npm run cf-typegen` and committed. Do not edit either by hand.

## Canonical UI

- **Application shell:** `src/components/layout/site-layout.tsx` (`SiteLayout`), with
  `site-shell.tsx` for page regions.
- **Navigation:** `src/components/layout/nav-dock.tsx`, config in `nav-config.ts`
- **Page header/location bar:** `src/components/layout/app-breadcrumb.tsx`
- **View controls/tabs:** none installed; `src/components/ui/pill.tsx` for filter pills
- **Buttons:** `src/components/ui/button.tsx` (native elements), `button-variants.ts` for link styling
- **Forms and validation:** `src/components/ui/input.tsx`, `textarea.tsx`, `label.tsx`,
  `native-select.tsx`; shared submission state in `src/hooks/use-contact-form.ts`,
  validation in `src/lib/contact-form.ts`, delivery through `src/server/contact.ts`
- **Search:** header search panel (`src/components/layout/header-search-panel.tsx`),
  server glyph slots in `dock-toolbar.tsx`, interaction in `dock-toolbar-client.tsx`,
  index built by `src/lib/search-index.ts` and served by `src/server/search.ts`
- **Filters and saved views:** none, no surface needs them yet
- **Tables/lists:** none, no tabular data on this site
- **Cards/panels:** none. There is no card primitive: counts and sections are type and space, never boxes.
  (`components/layout/sheet.tsx` was removed with the unused home sections.)
- **Dialogs/sheets/popovers/tooltips:** `src/components/ui/popover.tsx`. There is no dialog primitive.
- **Inspectors:** `src/components/common/page-toc.tsx` (field notes)
- **Charts/data visualization:** none installed
- **Toasts/notifications:** `sonner` via `src/components/ui/sonner.tsx`
- **Drag and drop:** none
- **Virtualization:** none. No list is long enough to justify it.
- **AI surfaces:** none
- **Empty/loading/error patterns:** `src/components/common/empty-state.tsx`,
  `src/components/common/error-boundary.tsx`, `route-error.tsx`, `not-found.tsx`

## Approved dependencies

| Capability | Approved owner | Version/range | Why | Replacement or overlap policy |
| --- | --- | --- | --- | --- |
| Framework | `@tanstack/react-start`, `@tanstack/react-router` | ^1.170.3 / ^1.172.1 | File routes, server functions, Worker output | Next.js removed; do not reintroduce |
| Build | `vite` with `@cloudflare/vite-plugin`, `@tailwindcss/vite`, `@rolldown/plugin-babel` | ^8.4.6 / ^1.72.4 / ^4.3.5 / ^0.3.2 | Vite environment `ssr` drives the Worker build | No PostCSS config |
| Accessible primitives | `@base-ui/react` | ^1.5.0 | Popovers and menus; `Button`/`Input` are native HTML | No second primitive library |
| Motion | CSS and Web Animations API | platform | Thorbis transitions | No motion package |
| Command menu | Base UI popover + in-house search matching (`dock-toolbar`) | - | Anchored search shares focus, dismissal and scroll ownership with Base UI | Do not reintroduce a command-menu dependency |
| Toasts | `sonner` | ^2.0.5 | Already standardized | - |
| Charts | none | - | No data visualization on this site | Adding one requires a reader question first (`DESIGN.md` §9.12) |
| Virtualization | none | - | Not needed at this scale | - |
| State management | React and URL/search params | platform | No global store | Use a query-state library only for a real URL-state surface |
| Class/variant composition | `clsx` + `tailwind-merge` (`cn`) + `class-variance-authority` | - | `cn()` in `src/lib/utils.ts` is canonical | Never hand-concatenate class strings |
| Theme management | inline script + `theme-provider.tsx` | - | Light/dark with header toggle | next-themes removed |
| Markdown | `gray-matter`, `js-yaml` 3.15.2, `react-markdown`, `remark-gfm`, `rehype-highlight` | 3.15.2 pin for js-yaml | gray-matter parses front matter with js-yaml 3; the pin rejects impossible calendar dates | Do not add js-yaml 4 for app code |
| Email | `resend` | ^4.6.0 | Contact form delivery | - |
| Share cards | `satori`, `@resvg/resvg-wasm` | ^0.67.1 / ^2.6.2 | OG images on the Worker | - |
| Icons | `@phosphor-icons/react` | ^2.1.10 | Single icon family | - |
| Dev-only | `react-scan` (dev diagnostic), `puppeteer-core` (resume PDF script only, `scripts/generate-resume-pdf.mjs`) | ^0.5.7 / ^26.3.0 | Diagnostics; PDF generation outside the runtime | Not in the Worker bundle |

## Design tokens and defaults

Values live in `src/styles/globals.css` (site) and `src/styles/channel.css` (`/`).
Recorded here only so an agent can find and use them correctly.

- **Color model and semantic families:** OKLCH. Families: surface
  (`background`/`card`/`popover`/`muted`), text (`foreground`/`muted-foreground`),
  structural (`border`/`input`/`ring`), `brand` (Thorbis electric blue),
  `success`, `warning`, `destructive`, and a `dock` family for the dark chrome.
- **Light/dark policy:** dark default (the space theme); `.dark` is a deliberate
  re-mapping, not an inversion. No separate high-contrast theme.
- **Spacing scale:** Tailwind's 4px grid, 8px dominant rhythm.
- **Radius scale:** derived from `--radius: 0.625rem` through `--radius-sm` … `4xl`.
- **Elevation scale:** `.shadow-card` and `.shadow-float` utilities in `globals.css`.
- **Control-size scale:** owned by `button.tsx` variants. Touch targets ≥44px on Guided surfaces.
- **Type roles:** `--font-sans` body/heading, `--font-geist-mono` for data and
  code, `--font-signature` for the resume signature only.
- **Motion curve:** Thorbis `--ease-out`.
- **Motion duration scale:** `--motion-fast` (120ms), `--motion-overlay` (180ms).
- **Reduced-motion behavior:** a global `prefers-reduced-motion` block in
  `globals.css` reduces animations and transitions to ~0ms.
- **Reduced-transparency/high-contrast behavior:** not implemented. Recorded as known debt below.

## Commands and verification

- **Install:** `npm ci`
- **Node runtime:** 24.x, declared in `package.json` `engines`.
- **Development:** `npm run dev` (`vite dev`).
- **Build:** `npm run build` (`prebuild` runs `scripts/sync-youtube.mjs --from-catalog`, then `vite build`, writing `dist/client` and `dist/server`).
- **Preview:** `npm run preview` (`vite preview`, workerd through the Cloudflare plugin).
- **Deploy:** `npm run deploy` (build, then `wrangler deploy`). Requires deploy permission.
- **Type check:** `npm run type-check` (`tsc --noEmit`, strict + `noUncheckedIndexedAccess`).
- **Lint/format:** `npm run lint` (`ultracite check`, Biome underneath); `npm run format` writes.
- **Dead code:** `npm run knip`, must stay clean.
- **Combined static check:** `npm run check` (lint, type-check, knip). It does not run tests.
- **Tests:** `npm test` (`vitest run`, `tests/**/*.test.mjs`, `vitest.config.ts`).
- **Browser checks:** no scripted rendered suite remains. Lighthouse and axe runs against `npm run preview` are manual.
- **Resume PDF:** `npm run generate:resume-pdf` prints `public/byron-wade-resume.pdf`
  with `puppeteer-core` and a local Chrome (A4, 0.5in margins) against `npm run preview`.
  `GET /api/resume-pdf` serves that file as an attachment named `byron-wade-resume.pdf`.
  No browser runs at request time.
- **YouTube sync:** `npm run sync:youtube` (local, file adapter). The Worker runs
  the same core logic on cron `0 6,18 * * *` and through `GET /api/cron/sync-youtube`
  with `Authorization: Bearer <CRON_SECRET>`.
- **Cloudflare types:** `npm run cf-typegen` regenerates `worker-configuration.d.ts`.
- **Repository diff check:** `git diff --check`
- **Release policy:** type-check, lint, knip, test, build, and a preview smoke, run locally. No automatic GitHub Actions CI; `.github/workflows/ci.yml` is manual only.

## Performance targets

Targets from `docs/PERFORMANCE.md`. No script enforces them now; they are checked
by hand with Lighthouse against `npm run preview`, and a pass must be reported
with its measurement.

| Surface | Metric | Target | Measurement method | Environment |
| --- | --- | --- | --- | --- |
| All routes | LCP | 3000ms (tighten toward 2500ms) | Lighthouse, manual | Local `npm run preview` |
| All routes | FCP | 2000ms | Lighthouse, manual | Local `npm run preview` |
| All routes | CLS | 0.1 | Lighthouse, manual | Local `npm run preview` |
| All routes | Total blocking time | 300ms | Lighthouse, manual | Local `npm run preview` |

Field data (Speed Insights) is no longer collected.

## Operating-mode exceptions

| Operation | Allowed scope | Trigger | Safeguard | Owner |
| --- | --- | --- | --- | --- |
| `wrangler types` | `worker-configuration.d.ts` | `npm run cf-typegen` | Committed; regenerated, not hand-edited | Cloudflare |
| `ultracite fix` | Formatting and safe lint fixes | Explicit run, or after an implementation-mode edit | Never `--unsafe` without reading the diff and running type-check plus build | `biome.jsonc` |

No standing permission exists for commits, pushes, or deployments. Those follow
the user's instruction each time.

## Known debt and ratchets

| Area | Current baseline | New violations blocked? | Reduction rule | Tracking location |
| --- | --- | --- | --- | --- |
| Automated tests | Vitest unit and contract tests; no browser suite | Contract tests run in `npm test` | Add focused regressions when changing behavior | `tests/` |
| Browser and accessibility checks | Manual only (Lighthouse, axe, keyboard) | No | Reinstate a scripted check when a regression recurs | This table |
| Automatic CodeQL setup | GitHub default setup triggers dynamic Actions runs despite the manual-only workflow file | Source cannot disable this repository setting | Owner must move scanning off Actions; agents cannot change GitHub settings | GitHub settings |
| Visual regression | None automated | No | Add a sensor only with a reader-facing reason | This table |
| Reduced transparency / high contrast | Not implemented | No | Implement when a surface depends on translucency for legibility | This table |
| `npm audit` advisories | Not rechecked since the migration | - | Run `npm audit` before the next release and record the result here | This table |
| React Compiler bailouts | Functions that wrap `await` in `try`/`catch` | No | Leave unless the surrounding code is rewritten anyway | `AGENTS.md` § Audit tooling |

## Explicit exceptions

| Exception | Reason | Owner | Review date | Replacement plan |
| --- | --- | --- | --- | --- |
| `src/components/ui/**` a11y rule relaxations | Base UI primitives forward props, so the control an a11y rule looks for is at the call site | `biome.jsonc` | On any primitive rewrite | Keep call sites correct; the relaxation never applies to application UI |
| `ObfuscatedPhone` exported but unused | Documented public API of the spam-protection module; the phone channel is kept ready | `src/components/ui/obfuscated-contact.tsx` | If still unused after the redesign | Delete and update `docs/SPAM_PROTECTION.md` together |
| `noLeakedRender` disabled | Every `&&` render tests a string or object; no numeric conditions exist, and there is no autofix | `biome.jsonc` | If numeric conditions appear in JSX | Re-enable and convert the affected sites |
