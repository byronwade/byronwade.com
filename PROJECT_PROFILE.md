# Project profile, byronwade.com

Completed adaptation of `PROJECT_PROFILE_TEMPLATE.md`. `DESIGN.md` and
`AGENTS.md` are only authoritative once this file is accurate; keep it current
when owners, commands, or dependencies change.

Every entry below was verified against the repository, not assumed.

## Identity

- **Project name:** byronwade.com
- **One-sentence purpose:** Byron Wade's personal site, the work, the writing,
  and a way to get in touch.
- **Product maturity:** pre-production, single owner. Internal backward
  compatibility is not a default requirement.
- **Primary platforms:** web
- **Public or private surfaces:** entirely public. There is no authenticated
  area, no user accounts, and no database.
- **Regulatory, legal, privacy, or security constraints:** contact details are
  deliberately obfuscated (`docs/SPAM_PROTECTION.md`); the contact form sends
  through Resend; `/privacy` and `/terms` are published. No PII is stored.

## Users and jobs

| User or role | Core job | Frequency | Environment | Main risk or failure cost |
| --- | --- | --- | --- | --- |
| Prospective client or employer | Decide within a couple of minutes whether Byron can solve their problem | Once, maybe twice | Desktop or phone, often mid-scan of several candidates | They leave without seeing evidence of real shipped work |
| Engineer or designer peer | Read a specific post or look at how something was built | Occasional, often deep-linked from social | Desktop, reading at length | Article body is slow, cramped, or hard to scan |
| Recruiter | Pull role, stack, and dates quickly, often to PDF | Once | Desktop, skimming, frequently printing | Resume is unreadable in print or hides the summary |
| Byron | Publish a post or project by adding Markdown | Weekly-ish | Local editor | Publishing requires touching component code |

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
| Guided | Yes | `/contact`, `/search`, the inline contact sheet | Single focused task, interruption- and failure-aware |
| Evidence | Yes | `/resume`, `/projects/[slug]`, `/blog/[slug]`, `/portfolio/figma/[key]`, `/privacy`, `/terms` | Reader has a specific question; supports an executive and an audit read |
| Showcase | Yes | `/work`, `/projects`, `/portfolio`, `/blog`, `/videos`, `/books` | The dominant profile for this site |
| Shared | Yes | 404, route error, `components/ui/`, `app/globals.css` | System pages, plus one token system and one primitive set across all profiles |

Every route declares its profile through `SiteShell`'s required `profile` prop,
which renders `data-profile` on the page container. `tests/design-system.test.mjs`
fails when a route entry does not declare one. Header and footer use the
channel chrome (`max-w-[71.25rem]`); `SiteShell` keeps the 42rem reading
measure and the step between a page's regions. `width="wide"` is reserved for
pages with a live artifact (project preview, Figma file), where only the
artifact spans and the text stays on `measureClass`. `/` is the static channel
page, not a `SiteShell` route.

## Repository ownership

- **Root design authority:** `DESIGN.md`
- **Root agent protocol:** `AGENTS.md` (`CLAUDE.md` points at it; it holds no rules of its own)
- **Nested instruction locations:** none currently
- **Architecture decisions:** `docs/ARCHITECTURE.md`
- **Runtime token owner:** `app/globals.css`, `:root` and `.dark` blocks, surfaced
  to Tailwind through `@theme inline`. The only place a design value is defined.
  The one derived copy is the share card (`app/api/og/route.tsx`), which needs sRGB
  hex values; `tests/share-card.test.mjs` fails when they drift from these tokens.
- **Component/primitives owner:** `components/ui/`
- **Recipes/patterns owner:** feature folders, `components/home/`, `blog/`,
  `project/`, `portfolio/`, `layout/`, `common/`. Each folder's `index.ts` is its
  public interface.
- **Icon owner and approved family:** `@phosphor-icons/react`, duotone by default
  and source regular weight in the shared Thorbis header, reached only
  through the pure `lib/icons.tsx` facade; individual wrappers in `lib/icons/`
  keep route-only glyphs out of the shared initial bundle. One family, no exceptions.
  The hand-rolled X/Twitter glyph is gone: Phosphor ships `XLogo`, so that exception
  no longer exists.
- **Typography owner and loading strategy:** `app/globals.css` declares the exact
  Thorbis Inter (`--font-inter`) and Geist Mono (`--font-geist-mono`) faces, plus
  the existing resume signature (`--font-signature`). The root layout preloads
  only Latin Inter. Other subsets, Mono and the signature load when used. All
  faces use swap; the token port script copies source assets and OFL licenses.
  Share cards render static TrueType instances of the same Latin Inter from
  `assets/og/`, built by `scripts/build-og-fonts.py` (`docs/PERFORMANCE.md`).
- **Motion token owner:** `app/globals.css` (`--motion-*`). Established as part of
  adopting this standard; before that the curve was copy-pasted in four files.
- **Theme owner:** `next-themes`, dark (deep space) default, system aware, toggled from the
  header through `hooks/use-theme-toggle.ts`.
- **Content/terminology owner:** `content/blog/*.md`, `content/projects/*.md`,
  `content/youtube/videos.json`, read through `lib/blog.ts`, `lib/projects.ts`,
  `lib/youtube.ts`, and `lib/books.ts`.
- **Accessibility owner:** `docs/UI_GUIDELINES.md`
- **Performance budget owner:** `lighthouse-budget.json`

## Architecture and boundaries

- **Package/application map:** single Next.js application. `app/` routes,
  `components/` UI, `lib/` domain and data, `hooks/` client behavior, `types/`
  third-party payload shapes, `content/` Markdown.
- **Allowed dependency direction:** `app/` → `components/` → `lib/` → `types/`.
  `hooks/` may be used by `app/` and `components/`, and may import `lib/`.
- **Forbidden imports or cross-app access:** `lib/` must never import from
  `components/` or `app/`. Enforced by `noImportCycles` plus review.
- **Server/client boundary rules:** Server Components by default. `"use client"`
  goes on the smallest leaf that needs it. Secrets and `next/font` loaders stay
  server-side.
- **Public API stability requirements:** published route URLs, `/api/*` and
  `/feed.xml` response shapes, and `content/` front-matter keys are stable
  contracts.
- **Persisted data compatibility requirements:** none, no database.
- **Pre-production migration policy:** prefer the better contract, migrate every
  caller, delete the old path. Do not keep parallel implementations.
- **Generated-code ownership:** `next-env.d.ts` and `.next/types` are generated by
  `next typegen` and gitignored; never edited by hand.

## Canonical UI

- **Application shell:** `components/layout/conditional-layout.tsx` (`SiteLayout`)
- **Navigation:** `components/layout/nav-dock.tsx`, config in `nav-config.ts`
- **Page header/location bar:** `components/layout/app-breadcrumb.tsx`
- **View controls/tabs:** `components/ui/tabs.tsx`
- **Buttons:** `components/ui/button.tsx`
- **Forms and validation:** `components/ui/input.tsx`, `textarea.tsx`, `label.tsx`;
  shared submission state in `hooks/use-contact-form.ts`, with validation in
  `lib/contact-form.ts` and delivery through `lib/actions/send-email.ts`
- **Search and command palette:** server glyph slots in
  `components/layout/dock-toolbar.tsx`, interaction in `dock-toolbar-client.tsx`,
  index built by `lib/search-index.ts`
- **Filters and saved views:** none, no surface needs them yet
- **Tables/lists:** none, no tabular data on this site
- **Cards/panels:** `components/layout/sheet.tsx`, the Thorbis specimen frame for
  real work (a live artifact, a product outline). There is no card primitive: counts
  and sections are type and space, never boxes
- **Dialogs/sheets/popovers/tooltips:** `components/ui/popover.tsx`. There is no dialog primitive; the one modal
  (fullscreen preview) is a portal in `full-width-project-preview-client.tsx`.
- **Inspectors:** `components/common/page-toc.tsx` (case studies and posts)
- **Charts/data visualization:** none installed
- **Toasts/notifications:** `sonner` via `components/ui/sonner.tsx`
- **Drag and drop:** `hooks/use-drag-resize.ts`, the preview width handle. Has a
  keyboard path (arrows, Home), which WCAG 2.2 requires.
- **Virtualization:** none. No list is long enough to justify it.
- **AI surfaces:** none
- **Empty/loading/error patterns:** `components/common/empty-state.tsx`,
  `components/common/error-boundary.tsx`

## Approved dependencies

| Capability | Approved owner | Version/range | Why | Replacement or overlap policy |
| --- | --- | --- | --- | --- |
| Accessible primitives | `@base-ui/react` | ^1.5.0 | Migration off Radix is complete; every surviving primitive that needs behavior uses it (`Button` is native HTML: the platform already covers it) | No second primitive library. Radix was removed entirely. |
| Motion | CSS and Web Animations API | platform | Thorbis transitions and existing theme behavior | No motion package; the capsule morph was removed with the old header |
| Command menu | Base UI popover + in-house search matching (`dock-toolbar`) | - | Anchored search shares focus, dismissal and scroll ownership with Base UI | Do not reintroduce a command-menu dependency |
| Toasts | `sonner` | ^2.0.5 | Already standardized | - |
| Charts | none | - | No data visualization on this site | Adding one requires a reader question first (`DESIGN.md` §9.12) |
| Drag and drop | in-house hook | - | One width handle; a library would be heavier than the behavior | - |
| Virtualization | none | - | Not needed at this scale | - |
| State management | React and URL/search params | platform | No query-state consumer exists; unused nuqs provider removed | Use nuqs when a real URL-state surface requires it; no global store |
| Class/variant composition | `clsx` + `tailwind-merge` (`cn`) + `class-variance-authority` | - | `cn()` in `lib/utils.ts` is canonical | Never hand-concatenate class strings |
| Theme management | `next-themes` | ^0.4.6 | Dark default, system aware | - |
| Server/client boundary | `server-only` | 0.0.1 | Next.js compiler marker rejects client imports of portfolio API code | Use the marker on the API module; keep static catalog data separate |
| Content front matter | `gray-matter` and `js-yaml` 3.15.2 | 3.15.2 | gray-matter already parses Markdown with js-yaml 3. The direct pin exposes that schema so impossible calendar days are rejected before they become Dates | Do not add js-yaml 4 for app code, and do not hand-roll a YAML parser |

## Design tokens and defaults

Values live in `app/globals.css`. Recorded here only so an agent can find and
use them correctly.

- **Color model and semantic families:** OKLCH. Families: surface
  (`background`/`card`/`popover`/`muted`), text (`foreground`/`muted-foreground`),
  structural (`border`/`input`/`ring`), `brand` (Thorbis electric blue),
  `success`, `warning`, `destructive`, and a `dock` family for the dark chrome.
- **Light/dark/high-contrast policy:** dark default (the space theme); `.dark` is a deliberate
  re-mapping, not an inversion. No separate high-contrast theme.
- **Spacing scale:** Tailwind's 4px grid, 8px dominant rhythm.
- **Radius scale:** derived from `--radius: 0.625rem` through `--radius-sm` … `4xl`.
- **Elevation scale:** `.shadow-card` and `.shadow-float` utilities in
  `globals.css`. Persistent regions use borders and tone; transient layers use
  `shadow-float`.
- **Control-size scale:** owned by `button.tsx` variants. Touch targets ≥44px on
  Guided surfaces.
- **Type roles:** `--font-sans` body/heading, `--font-geist-mono` for data and
  code, `--font-signature` for the resume signature only.
- **Motion curve:** Thorbis `--ease-out`, aliased by the existing motion names.
- **Motion duration scale:** `--motion-fast` (120ms), `--motion-overlay` (180ms); other duration names alias the overlay budget.
- **Spring defaults:** none. Nothing on this site is gesture-driven except the
  preview width handle, which tracks the pointer one-to-one with no easing.
- **Reduced-motion behavior:** a global `prefers-reduced-motion` block in
  `globals.css` reduces every animation and transition to ~0ms. Motion is
  therefore never load-bearing for comprehension.
- **Reduced-transparency/high-contrast behavior:** not implemented. Recorded as
  known debt below.

## Commands and verification

- **Install:** `npm ci`
- **Node runtime:** 24.x, declared in `package.json` and the lockfile root; this
  overrides Vercel's retired Node 20 project default without a dashboard change.
- **Development:** `npm run dev` (Turbopack); production uses Next webpack to
  keep requests within the existing Lighthouse budget.
- **Local preview development:** `npm run dev:preview -- --port 3407` uses
  `scripts/preview-fixture.mjs` as a Node preload in the CLI and its development
  workers. It replaces the capture credential and intercepts ScreenshotOne with
  labeled images at the canonical viewport sizes. `--fixture-state=retry` fails
  once per target URL/size; `error` keeps failing. The preload refuses build/start,
  is not imported by application code and adds no production switch. Normal
  development remains keyless unless a real key is configured. See README for
  cache/reset instructions; native subprocess checks cover routes and isolation.
- **Development diagnostics:** React Scan highlights renders without its upstream
  toolbar, whose 0.5.7 controls include an unnamed button. With your dev server
  running, set `DEVELOPMENT_ORIGIN` to its URL and run `npm run test:development`:
  active scanning, actual renders, keyboard search and whole-page axe at 390/1280
  in both themes. This is separate from the production rendered suite; production
  client checks reject React Scan's runtime symbols. The hidden toolbar's
  inspector and pause controls are deliberately unavailable; previously saved
  React Scan enabled/paused preferences still apply.
- **Affected tests:** `npm test`, contact-action/cache-refresh regressions with
  fixture operations, content-date regressions across five timezones, and Thorbis
  class merging/token/favicon contracts
- **Preview configuration:** `tests/project-preview-server.test.mjs` renders the real
  server wrapper, client and glyphs with React's static renderer. Missing, empty or
  whitespace-only keys produce no markup; synthetic keys preserve the preview,
  project link and caption without starting a capture or exposing the key. This
  native check covers keyless omission without a second Next build; the rendered
  suite below covers browser behavior on the placeholder-key build.
- **Rendered contracts:** `npm run test:rendered` after
  `SCREENSHOTONE_ACCESS_KEY=rendered-checks npm run build`, native
  submit semantics on `/contact` and exclusion of portfolio API/cache code from
  production client chunks, plus visible writing dates matching their machine dates,
  resume print/PDF contracts, header browser checks, axe on navigation, a
  post and the contact form, and the Showcase visual baseline.
  `tests/rendered/contact.test.mjs` also opens the home form by keyboard and pointer,
  requires actual Name focus before typing, walks the fields in both directions,
  and checks focus return and the unsent draft on reopening. It covers both themes,
  phone and desktop widths, reduced motion and 320px with enlarged text without
  sending a message. Physical keyboards, screen readers and mobile keyboards
  remain separate checks.
- **Package tests:** native Node runner; Node 22.18+ for TypeScript stripping and module hooks; no new dependencies
- **Rendered readiness:** layout measurements activate the measured tab so React's
  streamed reveals get an animation frame, then wait for a visible title and fonts;
  search cache assertions poll for complete JSON and exact corpus counts within one
  deadline. Native filesystem regressions preserve failures for corrupt entries,
  incorrect counts and read errors; a browser regression covers a background tab's
  frame-delayed title and preserves the hidden-title timeout.
- **Native deadline fixtures:** contact delivery and screenshot resolution share
  `tests/fixtures/request-deadline.mjs`. It holds the first deadline until the
  local server receives the request, and for body stalls until the client starts
  reading JSON, then propagates a native timeout reason through real sockets.
  Both attempts assert the production deadline; successful retries keep its real
  ten-second clock. The test runner bounds failures without a competing late response.
- **Type check:** `npm run type-check` (`next typegen && tsc --noEmit`, strict +
  `noUncheckedIndexedAccess`)
- **Lint/static analysis:** `npm run lint` (`ultracite check`, Biome underneath)
- **Format check:** same command; `npm run lint:fix` writes
- **Build:** `npm run build` (`next build --webpack`)
- **End-to-end:** header navigation, search, focus return, lazy-panel cancellation,
  and responsive geometry run in headless Chrome through `npm run test:rendered`.
  Set `CHROME_PATH` when Chrome is not at the test's default Windows installation path.
  The 32-case geometry matrix uses the production shell with short main content to
  isolate the header; real-route interaction checks remain separate.
- **Accessibility:** `node scripts/verify-a11y-perf.mjs --lighthouse` is the
  full-route audit: every visual route template at 390/768/1280 in both themes with
  axe, Lighthouse, keyboard, target, overflow and reduced-motion checks. Fixtures
  cover Figma and email transport. Header browser regressions in `test:rendered`
  cover keyboard operation, focus, touch targets and layout at 100%/200% text, and
  `tests/rendered/accessibility.test.mjs` runs axe in both themes on navigation,
  a post and the contact form's error and sent states, using Lighthouse's own
  axe-core (no separate package). Direct Chrome accessibility-tree assertions
  protect the menu/search dialog names; DOM checks protect their mounted target
  references on first open, close and reopen, including search with no results.
  A Tab and Shift+Tab walk keeps focus inside the open menu and search panels,
  and in search it alternates exactly between the input and the X (results are
  reached with the arrow keys, APG combobox).
  Every browser audit, including the full-route
  audit and the design-polish and Thorbis scripts, loads that same copy through
  `scripts/axe-audit.mjs`, offline. Biome's a11y rules run in lint. Live third-party embeds and assistive-technology
  checks remain outside these, so manual keyboard passes are still required for
  critical flows.
- **UI consistency:** `tests/design-system.test.mjs` (in `npm test`) fails on raw colour
  literals, gradients, decorative blur, `transition-all`, a route without a profile, a
  loss of the reduced-motion block, Tailwind default type sizes, pixel font sizes, or
  weights above 500.
- **Duplicate detection:** `npm run knip`
- **Dead code:** `npm run knip`, currently at zero
- **Bundle/performance:** `npm run build:analyze`, `npm run perf:budget`
- **Visual regression:** `tests/rendered/showcase-visual.test.mjs` (in `test:rendered`)
  compares resolved styles and layout-decided geometry on `/`, `/projects`,
  `/portfolio` and `/blog` (390 and 1280, light and dark) with
  `tests/fixtures/showcase-visual.json`, after the delayed footer contact control
  is visible. Not pixels: images are compared by box and
  aspect ratio only, `/portfolio` uses fixed repositories instead of live GitHub, and
  Evidence/Guided routes are not covered.
- **Marketing SEO/Core Web Vitals:** `npm run perf:budget` against
  `lighthouse-budget.json`; field data via `@vercel/speed-insights`
- **Repository diff check:** `git diff --check`
- **Release policy:** run lint, type-check, knip, and build locally (or on Depot); no automatic GitHub Actions CI. The checked-in workflow is manual-only.

## Performance budgets

From `lighthouse-budget.json`, applied to `/*`.

Lighthouse 12 removed its built-in budget flag, and Lighthouse 13 does not
restore it. Local enforcement in scripts/perf-budget.mjs compares timing, byte
and request-count values directly. A Lighthouse CLI exit code is not a budget pass.
Earlier project-lane reports remain in docs/evidence/projects-refresh/.

| Surface | Metric | Budget | Measurement method | Environment |
| --- | --- | --- | --- | --- |
| All routes | LCP | 3000ms (tighten toward the 2500ms CWV target) | Lighthouse | Local production build |
| All routes | FCP | 2000ms | Lighthouse | Local production build |
| All routes | CLS | 0.1 | Lighthouse | Local production build |
| All routes | Total blocking time | 300ms | Lighthouse | Local production build |
| All routes | Script bytes | 300KB | Lighthouse resource budget | Local production build |
| All routes | Image bytes | 500KB | Lighthouse resource budget | Local production build |
| All routes | Font bytes | 100KB | Lighthouse resource budget | Local production build |
| All routes | Total bytes | 1000KB | Lighthouse resource budget | Local production build |
| Public field data | INP | ≤200ms at p75 | `@vercel/speed-insights` | Production |

## Operating-mode exceptions

| Operation | Allowed scope | Trigger | Safeguard | Owner |
| --- | --- | --- | --- | --- |
| `next typegen` | `next-env.d.ts`, `.next/types` | Every `type-check` and `build` | Both are gitignored and regenerated | Next.js |
| `ultracite fix` | Formatting and safe lint fixes | Explicit run, or after an implementation-mode edit | Never `--unsafe` without reading the diff and running type-check plus a cold build | `biome.jsonc` |

No standing permission exists for commits, pushes, or deployments. Those follow
the user's instruction each time.

## Known debt and ratchets

| Area | Current baseline | New violations blocked? | Reduction rule | Tracking location |
| --- | --- | --- | --- | --- |
| Automated tests | Native regressions and rendered contracts, including header interaction, responsive geometry, enlarged search text and axe on navigation, a post and the contact form; the full-route accessibility audit is `scripts/verify-a11y-perf.mjs` | Contact, cache-refresh, and date changes require `npm test` locally; rendered checks require a build and local Chrome | Add focused regressions when changing behavior | `tests/`, `tests/rendered/`, `scripts/audit-geometry.mjs` |
| Automatic CodeQL setup | GitHub default setup triggers dynamic Actions runs despite the manual-only workflow file | Source cannot disable this repository setting | Owner must move scanning off Actions; agents cannot change GitHub settings | PR #41 / hobby job result |
| Visual regression | The four Showcase routes, as resolved styles and layout geometry (not pixels) | Yes, on those routes | Regenerate the baseline only for an intended change and review its diff; extend to Evidence routes if they drift | `tests/fixtures/showcase-visual.json` |
| Reduced transparency / high contrast | Not implemented | No | Implement when a surface depends on translucency for legibility | This table |
| `react-doctor` findings | 41, each investigated | No gate | Re-run after UI work; fix new regressions, keep the recorded exceptions | `AGENTS.md` § Audit tooling |
| `npm audit` advisories | 4 moderate entries, 0 high or critical (2026-10-22, after puppeteer-core 25.15.0, @sparticuz/chromium 153.0.0, and Lighthouse 13.5.0). All four are the pinned `js-yaml` 3.15.2 tree (`gray-matter`, `js-yaml`, `argparse`, `sprintf-js`), used only by js-yaml's command-line tool, not the parser gray-matter calls. The puppeteer 24 download tree and Lighthouse 12's OpenTelemetry tree are gone. `npm ls` shows one `puppeteer-core@25.15.0`. | No | Never apply npm's `--force` suggestion for gray-matter (a downgrade to 2.0.1). A resume PDF change still has to prove `/api/resume-pdf` returns a PDF on a Vercel preview before merging, because the unit test mocks the browser. | This table |
| React Compiler bailouts | 7, all `try`/`catch` around `await` | No | Leave unless the surrounding code is being rewritten anyway | `AGENTS.md` § Audit tooling |

## Explicit exceptions

| Exception | Reason | Owner | Review date | Replacement plan |
| --- | --- | --- | --- | --- |
| `components/ui/**` a11y rule relaxations | Base UI primitives forward props, so the control an a11y rule looks for is at the call site | `biome.jsonc` | On any primitive rewrite | Keep call sites correct; the relaxation never applies to application UI. The native `button.tsx` (October 23, 2026) lints clean without it |
| `ObfuscatedPhone` exported but unused | Documented public API of the spam-protection module; the phone channel is kept ready | `components/ui/obfuscated-contact.tsx` | If still unused after the redesign | Delete and update `docs/SPAM_PROTECTION.md` together |
| `noLeakedRender` disabled | Every `&&` render tests a string or object; no numeric conditions exist, and there is no autofix | `biome.jsonc` | If numeric conditions appear in JSX | Re-enable and convert the affected sites |
