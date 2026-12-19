# Architecture

Personal developer portfolio: an editorial homepage, Markdown-driven projects and
blog, a live GitHub portfolio, and a resume. Next.js App Router + React 19 +
Tailwind CSS.

## Layout

Every page is wrapped by `components/layout/conditional-layout.tsx` (`SiteLayout`),
which renders the fixed `SiteHeader`, the page `main`, and the `Footer`. Header
clearance is reserved before hydration. `SiteHeader` combines `NavDock` navigation
(which also draws the brand link, see `docs/PERFORMANCE.md` "Route chunk ownership")
with `DockToolbar` search and theme controls; Base UI owns the anchored menu and
search panels. Content width and gutters come from `components/layout/site-shell.tsx`.
Header panel relationships follow their lazy mount lifecycle: the fallback trigger
does not reference a panel before it exists, and Base UI supplies `aria-controls`
for the open popup. Do not override that attribute on the trigger or its rendered
button. The rendered accessibility checks resolve those references before opening,
with results and empty search, after closing, and on reopening. They also read
Chrome's accessibility tree to require the menu's "Navigate" and search's "Search"
dialog names; the canonical WCAG axe rule set does not include `aria-dialog-name`.
On extra-wide screens a breadcrumb sits beside the header; its trail
(`components/layout/breadcrumb-trail.ts`) takes labels from the search index,
links only parent paths that are real pages, and names Figma files "Design file"
because the file name is page-owned data. That page's own trail is named
"Design file breadcrumb" so its landmark stays distinct from the shared
"Breadcrumb", and it hides at xl, where the shared trail shows: one trail per
viewport. URLs that are not pages show no
trail: the static 404 is prerendered at `/_not-found` and hydrates at the
visitor's URL, so any label taken from the path would differ between the two.
For the same reason `NavDock` marks no section current when the root segment is
`_not-found`; otherwise `/blog/missing` would highlight "Blog" in the browser only.

Theme is light/dark via `next-themes` (dark default, the space theme) with a toggle in
the header.

Both render-error boundaries use `components/common/error-notice.tsx`. A route
failure keeps the shell and offers Next's `retry` as **Try again**, refreshing
server data as well as clearing the error state. A shell
failure replaces the shell with its own `main#main-content` and offers **Reload
page**, which navigates only when activated. Neither boundary schedules reloads:
a persistent render failure must not create a navigation loop or interrupt work
with a late callback. Both retain a full-navigation homepage link and warn that
unsent text may need to be re-entered. `tests/error-recovery.test.mjs` protects
the recovery actions, timer-free lifecycle, landmark and guidance. Both accept
non-Error throws; the route only displays a reference for an Error with a text digest.

### Local browser verification

Rendered browser tests use `withBrowser` in `tests/fixtures/browser.mjs` to own
launch, unexpected process exit and cleanup. An owned browser that exits before
cleanup fails the test even if its page assertions passed; an exit already
observed when launch resolves prevents the page callback from running. The
fixture records the PID, exit code and signal, preserves an existing page
failure, and combines it with any cleanup failure instead of replacing it.
Exit during requested cleanup is expected. The existing bounded shutdown and
owned-tree fallback remain separate from page assertions and must not be
replaced with retries or ignored errors. `tests/browser-cleanup.test.mjs`
protects these outcomes without launching Chrome.

On Windows, `taskkill /t /f` can return either 128 or 255 when a descendant
exits before the command reaches it, even after the command terminates the root.
For a forced root exit, cleanup accepts these statuses only when every process failure says
"not found" or "no running instance", and still waits for the owned root's
actual exit event. Mixed failures (for example, an already-exited child plus
access denied on another) still fail forced cleanup. The native regressions
cover both statuses with a forced root exit and reject a root that never exits.

The rendered search-corpus cache check owns a temporary FETCH cache for its
production server. `withSearchCache` configures only that child's `cacheHandler`
using the same runtime-config mechanism as the portfolio fixture. The handler
delegates to Next's filesystem cache: FETCH data goes to the isolated directory,
while route artifacts keep the build's original paths. It does not replace cache
serialization, invalidation or persistence with a mock. The directory is removed
after the owned server stops. The adapter uses Next's installed filesystem backend;
native tests protect disk reads/writes and route-path separation when Next changes.
See [Next's cacheHandler option](https://nextjs.org/docs/app/api-reference/config/next-config-js/incrementalCacheHandlerPath).

`expectCachedCorpora` requires an explicit cache directory and still fails on
incomplete JSON or an inexact corpus count. The rendered regression plants empty
files in the shared cache before and during the session and verifies they remain
untouched; native tests require a malformed entry inside the owned cache to fail.
This keeps interrupted or concurrent unrelated servers from poisoning the check
without hiding corruption in the cache under observation.

## Homepage

`/` is the Leaks & Logic channel page: static HTML from
`public/channel/index.html`, served by a Next.js `beforeFiles` rewrite so Vercel
and `next start` match the Cloudflare Worker that used to intercept GET `/`.
Assets live under `/channel/` (`site.css`, `site.js`, `inter.woff2`,
`leaks-and-logic.webp`). The document carries Person/Organization `sameAs`
(YouTube, not Facebook) and a VideoObject for *Second Leak (PEX)* in the
*How Plumbing Works* playlist, three long-form episodes, four recent Shorts, and
both forthcoming books. `/videos` and `/books` are App Router catalog pages;
`/book` permanently redirects to `/books`.

`/work` is the editorial story page (`app/work/page.tsx`, which re-exports
`app/page.tsx`) composed of:

- `components/home/home-hero.tsx`. intro, bio, product specimen
- `components/home/home-leaks-and-logic.tsx`. Leaks & Logic channel, pinned
  episode, and How Plumbing Works playlist, with a click-to-play YouTube facade
- `components/home/home-projects.tsx`. project list
- `components/home/home-blog.tsx`. recent posts

## Route map

Blog and project indexes, posts, and case studies render their local Markdown
without a page-level Suspense fallback. Streaming these prerendered pages can
leave the prose in hidden containers that need JavaScript to replace the
skeleton. `tests/rendered/readable-content.test.mjs` checks every published URL
from the build manifest and both indexes in a browser with JavaScript disabled,
asserting visible titles, prose, index entries, and no article/list loading status.
Slug enumeration still owns which URLs exist; missing content keeps the real 404
contract below.

Both Markdown loaders use `lib/content-path.ts` to resolve a slug to one `.md`
filename in their own collection. Empty names, dot segments, either path separator,
colons (including Windows drive and alternate-stream syntax), and NUL are rejected
before file access. Names are not sanitized or decoded into different names; dots,
spaces, underscores and Unicode text remain valid. This keeps direct loader calls
from reading a sibling collection, independently of the routes' `dynamicParams`
policy. `tests/content-paths.test.mjs` covers real sibling/nested files and asserts
that invalid segments cause no file read. This follows
[Node's platform-specific path behavior](https://nodejs.org/api/path.html#windows-vs-posix)
and [OWASP's input-validation guidance](https://owasp.org/www-community/attacks/Path_Traversal).

Project screenshots are optional progressive enhancement. `FullWidthProjectPreview`
renders a native site link before hydration and explains the JavaScript requirement
inside `<noscript>`, so visitors with scripts never see that notice flash; capture
controls and loading status appear only after mount. The same rendered reading test
checks these fallbacks on every published project with a preview, and
`project-preview.test.mjs` holds a script-enabled page before hydration to check the
notice stays hidden.
Recovery content can grow beyond the capture dimensions; `project-preview.test.mjs`
checks that both actions fit at 320px with 100% and 200% root text sizing.
The browser's URL-resolution request has a ten-second deadline covering headers
and the JSON body, so a stalled response reaches the existing Retry and Open site
fallback. This request only reads local metadata; the separate image route retains
the provider's longer capture deadline. Concurrent requests for one target and size
share a resolution, successful URLs are cached, and failures release the pending
entry so Retry starts a fresh request. `tests/screenshot-client.test.mjs` checks
stalled headers and streamed bodies against a local server, plus cache reuse,
concurrency, malformed responses and recovery without calling the provider.
A deployment without `SCREENSHOTONE_ACCESS_KEY` is a lasting state, not a failed
capture. Project pages read `screenshotsConfigured()` (`lib/screenshot-capture.ts`)
while they prerender and leave the preview out entirely: every capture would answer
"off", so the frame would be an empty box (about 1200×680 at 1280px) whose only
action repeats the header's Visit site link. Vercel applies an environment change only to new
deployments, so adding the key takes a redeploy, and that deploy prerenders the
previews back. Both routes still answer an uncached 503 with `code: "unconfigured"`
(`SCREENSHOTS_UNCONFIGURED` in `lib/screenshot-viewports.ts`) for the case where a
page built with a key is served without one (a local `next start` with a different
environment, which is how the rendered suite exercises it). The preview then
says "Live preview is off" with only the Open site action. It shows no Retry,
viewport presets, fullscreen or resize handles, and the caption says that captures
are off. The frame keeps its reserved size, so settling into this state measured a
layout shift of 0.0008 or less. If the answer arrives after a visitor has narrowed the
frame or entered fullscreen, the frame returns to its default. Focus left by a removed
control moves to the toolbar's site link. Any other
failure, including a 503 without that code, keeps Retry. Production ran without
the key from at least October 20 to October 24, 2026, and every project page with
a site offered a Retry that could not succeed; since this change those pages show no
preview at all until the key is set. `project-preview.test.mjs` checks the off
state against the real keyless routes, with no stubbing. The rendered preview
checks therefore need a build made with a placeholder key
(`SCREENSHOTONE_ACCESS_KEY=rendered-checks npm run build`); the key is read only for
its presence. Set it on the build command only: the preview checks refuse to run
with a key in their environment, but other rendered files load project pages with
scripts and would send it to the provider.
For manual development, `npm run dev:preview -- --port 3407` installs
`scripts/preview-fixture.mjs` only in the Next dev CLI and its development workers. It replaces
the capture key before Next loads configuration, and intercepts the provider's
whole hostname so even malformed capture requests stay local. The real routes
still validate project URLs and viewport pairs. Labeled SVG fixtures use
`SCREENSHOT_VIEWPORTS`, with success, persistent-error and fail-once/retry states.
This follows the other Node transport fixtures without adding an application
environment switch or production import. Build/start invocations refuse the
preload. Route cache headers are unchanged; reset the server and browser cache
when changing fixture modes. `tests/preview-fixture.test.mjs` exercises the real
routes in isolated child processes with an underlying fetch that rejects any
escaped provider request. This development command does not replace the keyed
build needed by the production rendered suite.

The preview's rendered control checks use local images at each offered capture
size. The toolbar actions and status groups wrap when enlarged text leaves too
little room; the status bar grows from its normal 28px minimum rather than
clipping device names or the fullscreen hint. Rendered checks measure visible
text and controls within both bars at 320px and 1280px in both themes, including
200% root text, active resizing, Reset and keyboard fullscreen entry/exit.
They also cover keyboard width adjustment, reset, preset selection and capture
reuse, plus native fullscreen focus, background inertness, Escape and exit-button
focus return in both themes. Reset returns focus to the next toolbar control
before its own button disappears. Native dialog navigation may include browser
chrome, as allowed by [W3C H102](https://www.w3.org/WAI/WCAG22/Techniques/html/H102);
background page controls remain inert.

Fullscreen padding dismisses only a primary gesture that starts and ends there.
A click's target can be the common ancestor of its press and release. Touch
implicitly captures its pointer and can retain press coordinates for a tap's
click. The preview records the press target, hit-tests `pointerup` coordinates
and dismisses on click only when both ends qualify. Cancellation clears the
gesture. The rendered checks exercise both crossed gestures with real Chrome mouse
and touch input at 390px and 1280px in both themes; they require trusted clicks
so a cancelled scroll cannot masquerade as a passing touch case. Intentional
padding clicks and taps still close, restore scrolling and return focus.

The width handle uses one captured primary pointer for mouse, touch and pen.
Release commits the final position; cancellation, lost capture, window blur,
reset and unmount discard pending frame work and restore the previous cursor
and text-selection styles. Pointer moves keep the latest position per frame.
The container takes precedence when it is narrower than the 320px resize
minimum, so manual sizing preserves the screenshot's aspect ratio on phones.
The rendered preview checks cover touch cancellation, window blur and this
narrow-screen sizing boundary with local captures.

Root metadata (`app/metadata.config.ts`) sets only Googlebot preview limits,
so it cannot add an indexing directive to Next's automatic `noindex` on 404s.
Public pages without a page-level policy use the crawler defaults, `index, follow`;
the root no longer adds `nocache`. Page-specific policies remain in `lib/seo.ts`,
including `/search`'s `noindex`. The missing-content regression checks one generic
robots tag on 404s, no contradictory Googlebot `index`, published-page indexing,
and preserved preview limits. See [Next's notFound contract](https://nextjs.org/docs/app/api-reference/functions/not-found)
and [Google's robots defaults](https://developers.google.com/search/docs/crawling-indexing/special-tags).

Every absolute address the site publishes (canonical links, `og:url`, JSON-LD,
the sitemap, the feed and share-card URLs) derives from `siteUrl` in
`lib/site.ts`. It defaults to `https://www.byronwade.com` because production
answers the apex with a permanent redirect to www. `app/robots.ts` builds
robots.txt, including its `Sitemap:` line, from the same value. Most pages get
their canonical and `og:url` from `generateMetadata` in `lib/seo.ts`; the Figma detail page sets
both itself. A page that sets neither inherits the home page's from the root. `tests/site-origin.test.mjs` rejects a hardcoded site address
outside `lib/site.ts`; `tests/rendered/site-origin.test.mjs` checks that every
built page, sitemap entry and feed link uses the origin and that each indexable
page names itself.

Crawlers obey only the most specific robots.txt group that names them
([RFC 9309](https://www.rfc-editor.org/rfc/rfc9309)), so `app/robots.ts` keeps every
shared rule in the `*` group and gives no search engine a group of its own. Pages
and share cards (`/api/og`) are crawlable; the other `/api/` routes are not, since
they are data or server work (the resume PDF launches a browser, project previews
spend screenshot quota). A short list of SEO scrapers is turned away entirely.
`tests/robots.test.mjs` and `tests/rendered/robots.test.mjs` evaluate the policy
the way a crawler reads it, against the source and the built file.

| Route | Purpose |
|-------|---------|
| `/` | Editorial homepage |
| `/projects`, `/projects/[slug]` | Markdown case studies (`content/projects/`). The index and each case study's "Next project" link share one order (`sortProjectsForIndex`: current work, then archived; leads by `order`, then recency), wrapping from the last to the first. Both slug routes set `dynamicParams = false`: only loader slugs are pages, so unknown slugs and production drafts get the static 404 (status 404, `noindex`, `no-store`) instead of a streamed 200 that `next start` would cache (`tests/rendered/missing-content.test.mjs`) |
| `/portfolio`, `/portfolio/figma/[key]` | Live GitHub portfolio and Figma viewer. The retired 2024 Thorbis pitch pages (`/portfolio/thorbis`, `-ai`, `-mobile`) redirect permanently to `/projects/thorbis` (`next.config.js`; checked by `tests/rendered/legacy-portfolio.test.mjs`) |
| `/blog`, `/blog/[slug]` | Markdown blog (`content/blog/`); same 404 contract as projects. Posts with three or more headings get the case study's docked "On this page" outline at `xl`, folded above the prose (a native `<details>`, `PageTocInline`) on narrower screens, and every post links its topics ("More on these topics") after the prose. Development rebuilds the slug list per request, so drafts still preview |
| `/blog/topic/[topic]` | Static topic pages for tags shared by two or more posts (`getBlogTopics` in `lib/blog.ts`), linked from the topic row on `/blog`, listed in the sitemap and search; other topics 404 |
| `/resume` | Resume, server-rendered; print rules (`print:*`) on the page also shape the PDF export via `/api/resume-pdf` |
| `/contact` | Contact form (Resend via `lib/actions/send-email.ts`) |
| `/search` | Site search. `?q=` uses the same matcher as the header palette (`lib/search-match.ts`). The page also searches the readable text of each project and article (`buildPageSearchIndex`, the entry's `text`), and quotes the passage around the first match under each result (`searchExcerpt`). The header list stays on titles, summaries, and tags, because every page ships it. The page is `noindex`. The WebSite JSON-LD search box points here. |
| `/privacy`, `/terms` | Legal. The privacy page names the contact fields, analytics events and data-sending services the code actually uses; `tests/legal-pages.test.mjs` fails when a field, `lib/analytics.ts` event or data-sending dependency is added without updating it. Site-search words are removed from `/search` addresses before Vercel Web Analytics or Speed Insights sends them; `tests/rendered/analytics-privacy.test.mjs` fails if either would send them |

Search body text follows the same `markdownOptions` grammar as the article and
its table of contents. `lib/search-text.ts` reads the renderer's element tree,
preserving words across inline markup and decoding character references. Block
boundaries separate words. Code blocks, images, raw HTML, comments and hidden
link destinations stay out; inline code and visible URLs remain searchable.
`lib/search-match.ts` collapses every whitespace run before applying the shared
120-character query limit. `tests/search.test.mjs` protects these boundaries.

In production, `buildPageSearchIndex` caches the computed corpus with Next's
existing Data Cache. It reads and validates the files first, then passes the
complete project and published-post values as cache arguments. Bodies, metadata,
additions, removals, draft changes and repaired files therefore select their
current corpus without waiting for a timer or manual invalidation. Development
bypasses this cache, including draft previews. The header keeps its compact,
body-free index. The `page-search-corpus-v1` key is a format revision, not a cache
tag; bump it when the mapping, static page entries or shared Markdown grammar
changes, because the Data Cache can survive deployments. No external cache tag
or refresh endpoint is involved. The rendered search regression checks reuse
in the real local cache and content freshness through production HTTP requests.

### Resume PDF export

`/api/resume-pdf` prints `/resume` only after a successful HTTP navigation.
An HTTP error or missing navigation response returns the existing generic 500
JSON with `Cache-Control: no-store`, so an error page cannot be cached as a PDF.
Successful exports use the shared filename. Browsers keep one for an hour
(`Cache-Control`); Vercel's CDN serves it for a day, then refreshes it in the
background and keeps the last good copy if a print fails (`CDN-Cache-Control`
with `stale-while-revalidate` and `stale-if-error`). The CDN cache key includes
the deployment, so every deploy starts empty and a resume change is never hidden
behind an older PDF. The route prints the production `siteUrl`, not its own
deployment, so a print taken during an alias switch or rollback can briefly show
the other deployment's resume; the first background refresh after a day replaces it. Email hydration
remains best-effort; a record printed without it still downloads but is sent with
`no-store`, so it is never kept for later visitors.
The browser closes on both success and failure. Native Node regressions in
`tests/resume-pdf-route.test.mjs` exercise the route with a synthetic browser;
they do not launch Chromium or call production. The compressed browser in
`@sparticuz/chromium/bin` is read by a computed path that file tracing cannot
see, so `next.config.js` adds it to this route's trace with
`outputFileTracingIncludes`; `tests/rendered/resume-pdf-trace.test.mjs` checks
the built trace includes it and that no other route carries it.

On the page, a plain Download PDF click fetches the route and saves only a
successful `application/pdf` body (`fetchResumePdf` in `lib/resume-pdf.ts`).
An error response, a dropped connection, or no complete PDF within 60 seconds
(headers and body) shows "Couldn’t create the PDF. Try again." The 60 seconds
must stay above the route's own bounds (browser launch, 30s page load, 10s email
wait). Leaving the page while a PDF is pending cancels the request, so a late
PDF is never saved on another page. `tests/resume-download.test.mjs` checks
these cases against a local server.

## Components

Article sharing and the inline contact form share `hooks/use-copy-to-clipboard.ts`.
It serializes clipboard writes, exposes failure instead of logging it silently,
and owns the two-second success reset with effect cleanup. Each caller keeps its
own recovery wording in a polite status region: use the browser address for an
article link, or reveal the email for manual copying. Copy controls keep their
accessible names and keyboard focus while pending (`aria-disabled`, enforced by
the hook). `tests/rendered/clipboard.test.mjs` covers denial, an unavailable API,
pending writes, explicit retry, confirmation, draft preservation and email reveal.
Revealed contact addresses may break anywhere (`components/ui/obfuscated-contact.tsx`),
so the inline panel, `/contact` and footer emails stay inside the viewport.
In the inline panel the send label, heading and close control can also wrap,
and the homepage facts use intrinsic columns. Shared section headings
wrap their index links onto another line when needed; index rows can break
overlong words. These keep recovery inside the viewport at 320px
with 200% text.

```
components/
  layout/        # Fixed header, navigation, search, footer, site shell
  home/          # Homepage building blocks
  blog/          # Blog UI
  project/       # Project preview UI
  portfolio/     # Figma viewer
  common/        # Theme, analytics, markdown, page outline, error boundary, empty state
  ui/            # Base UI primitives
```

## Data

- Markdown rendering and project contents share CommonMark/GFM options in
  `lib/markdown.ts`. Contents walk the installed renderer's element tree and
  reuse `lib/markdown-utils.ts` text extraction and slug allocation, including
  headings inside containers and setext headings. Parser dependencies stay out
  of the date utility module used by client components. Renderer-agreement
  regressions cover grammar edge cases and every authored blog/project file in
  `tests/markdown-headings.test.mjs`.
- `/portfolio` renders its repository list on the server. A failed request shows
  retry/profile recovery with link semantics; a successful empty profile has a
  distinct empty state. Optional profile data cannot relabel healthy repositories
  as a repository outage. `connection()` keeps failure HTML out of the Full Route
  Cache, so retry can call the loader again. Successful data keeps its existing
  one-hour cache. The page has no client request effect or stale state to
  synchronize. Native regressions in `tests/portfolio-lifecycle.test.mjs` exercise
  the actual page orchestration and row rendering with primitive stand-ins;
  browser verification covers the real controls and keyboard behavior.
  After a build, `tests/rendered/portfolio-retry.test.mjs` uses Next's real caches
  and a loopback provider to verify failure, retry recovery and successful-data
  reuse without replacing normal cached API data.
- `lib/portfolio-data.ts`. Server-only GitHub / Dribbble / Figma APIs and caching;
  guarded against imports from client components. GitHub repository/profile and
  Dribbble REST fetches have a five-second abort deadline that remains active
  while reading the JSON body. GitHub repository and profile failures reject
  instead of caching missing data. The page owns repository recovery; the API's
  existing `Promise.allSettled` boundary retains healthy provider data and sets
  `degraded` for either failure, plus `githubFailed` only for a repository failure,
  without changing the JSON shape.
  A successful empty or filtered-only repository list remains a healthy result.
  The API stays dynamic rather than prerendering an unavailable response; failed
  or degraded responses use `Cache-Control: no-store` so later requests can recover.
  Successful responses retain their CDN policy, and provider data retains the
  same cache keys, tags and one-hour revalidation. A failed or malformed profile
  becomes `stats: null` with `degraded: true`; it does not invent zero counts or
  mark healthy repositories as failed. Genuine zero profile counts remain healthy.
  Dribbble and Figma are optional. An unset or blank `DRIBBBLE_TOKEN`, or
  `FIGMA_ACCESS_TOKEN`/`FIGMA_TEAM_ID`, is a healthy empty list with no request.
  A configured provider whose request fails, times out, returns the wrong envelope
  or returns only invalid records rejects, like GitHub, so the API sets `degraded`
  with `no-store` and `unstable_cache` doesn't store the outage as an empty list.
  A genuinely empty response stays healthy. Figma keeps healthy projects when one
  project request fails; only a failed team request or every project failing
  rejects, so a partial list is still cached as complete. Because failures are no
  longer cached, the API waits at most six seconds for either optional provider
  (Figma's 3 s team plus 5 s project deadlines would otherwise reach the page's
  eight-second deadline); the loaders still cancel their own requests.
  Dribbble JSON enters
  as `unknown`; malformed shot records are omitted while healthy siblings retain
  their original fields and order. Core identity, HTTP(S) media/links, optional
  display metadata, counts, dimensions and timestamps are validated before caching.
  The internal shot type models only validated fields; additional provider metadata
  passes through unchanged and remains untyped. Nullable high-resolution images
  follow the [Dribbble shot response](https://developer.dribbble.com/v2/shots/).
  Repository JSON is read as `unknown` and every entry is validated before
  filtering, sorting or caching. A malformed entry rejects the whole response
  through that same unavailable/retry path, rather than exposing unsafe links,
  invalid dates or values the page cannot render. Valid records keep additional
  API fields. Counts are required by the page; optional metadata and nullable
  timestamps follow GitHub's
  [minimal-repository schema](https://github.com/github/rest-api-description/blob/main/descriptions/api.github.com/api.github.com.json).
  Missing timestamps remain missing in the response and sort after dated
  activity when priority and star counts tie. Native URL/number checks and
  `date-fns` validate values without a new schema dependency.
  Profile JSON is also read as `unknown`: all three counts must be nonnegative
  safe integers and the creation date must be a complete, valid timestamp with
  an explicit timezone, as in GitHub's
  [user endpoint](https://docs.github.com/en/rest/users/users#get-a-user).
  Profile and repository validation share the count and timestamp predicates.
  `tests/portfolio-outcomes.test.mjs` checks the actual loader/API outcome boundary;
  the rendered portfolio contract checks that the API is not prerendered.
  `tests/portfolio-rest.test.mjs` exercises stalled headers and streamed bodies
  against a local HTTP server without calling the providers, including malformed
  repository/profile fields, genuine zero counts, optional/null metadata, filtering
  and ordering. API regressions cover profile failure, uncached recovery and healthy
  sibling data. Figma's SDK gets a
  fresh native abort signal for each request: three seconds for team projects,
  five for each project's files, and two for file details. These deadlines also
  cancel underlying connections during stalled response bodies. The shared SDK
  client replaces request errors with a fixed error before any cache sees them,
  keeping Axios authentication headers out of Next's background revalidation logs.
  A failed project retains healthy sibling files; details remain usable without
  a thumbnail.
  Team/project list payloads are read as `unknown` despite the SDK's static types.
  Only positive safe numeric IDs or exact decimal string IDs can start project
  requests. File keys use the same single plain path-segment rule as detail requests
  (`[A-Za-z0-9_-]`, 1–128 characters), so list entries cannot advertise keys that
  the detail loader rejects. File names, complete valid timestamps and optional HTTP(S)
  thumbnails are validated before sorting/caching, reusing the existing number,
  URL, nonempty-string and timestamp predicates. Invalid entries are skipped with a
  generic warning; healthy entries in the same list survive. A malformed team
  envelope, a nonempty team list whose every project ID is invalid, or a project
  whose envelope is malformed or whose every file is
  invalid, counts as a failed request (see the optional-provider rules above).
  The first six valid
  projects and first twelve valid files per project feed the thirty-file sorted
  result; healthy payloads keep their existing order, caps and four-field projection.
  The optional thumbnail matches Figma's
  [project-files schema](https://github.com/figma/rest-api-spec/blob/main/openapi/openapi.yaml).
  No new API outcome fields are introduced: missing configuration and genuine
  empty lists return `[]`, while failed lists set the existing `degraded` flag.
  The `/portfolio/figma/[key]` detail loader accepts only a single plain path
  segment (`[A-Za-z0-9_-]`, at most 128 characters) as the file key, because the
  SDK concatenates it into the authenticated request path. Any other key returns
  `null` before a cache entry or request exists, and the segment's `layout.tsx`
  answers it with a real HTTP 404. That check must stay above `loading.tsx`: the
  loading boundary streams a 200 shell before the page renders, so a page-level
  `notFound()` only produced a soft 404 (checked by
  `tests/rendered/figma-detail.test.mjs`). The page's `generateMetadata` also
  returns nothing for such a key: the client applies page metadata after
  hydration, so without that bail-out the 404 would be titled "Design file
  unavailable". The file response
  is read as `unknown` and projected onto what the page renders: name, last
  modified, optional version, `CANVAS` page count, components (id, optional name
  and description) and style count. The document tree itself is never cached. A
  missing name, an invalid timestamp, or a document, component or style map of the
  wrong type rejects the response through the same `null` fallback instead of
  becoming a false count. Malformed page, component or style entries and an invalid
  version are omitted with one generic warning.
  Only successful detail results enter the two-hour cache. Missing or blank
  credentials return before the cache, and failed requests or invalid responses
  reject inside it; the existing `null` page fallback is applied outside, so a
  transient failure cannot become a cached 404.
  `tests/portfolio-figma.test.mjs` verifies those contracts through the real SDK
  against loopback HTTP, including connection closure, malformed fields/envelopes,
  unsafe list/detail keys, all-invalid team metadata, healthy sibling retention,
  ordering and list caps. Its opt-in cache fixture also checks failure recovery,
  success reuse across loader instances, per-file isolation and sanitized cache
  errors without calling live providers.
  Figma failures log the error message rather than Axios request configuration,
  which includes authentication headers.
- `lib/projects.ts`, `lib/blog.ts`. Markdown content (`gray-matter`)
  Blog posts with `draft: true` are available only in development. The shared
  loader excludes them from production pages, search, RSS, sitemap, and slugs.
  `parseContentDate` in `lib/markdown-utils.ts` validates dates from both loaders:
  complete ISO calendar strings, ISO timestamps with an explicit timezone, and
  valid YAML Date objects. Blog posts without a valid publication date are
  excluded by the same shared boundary and logged for the author to correct.
  Invalid optional update/project dates are omitted. No loader substitutes the
  build date. The sitemap uses an article's update date when present and leaves
  modification dates off undated projects. Topic pages use the latest article
  modification date across their published posts, including edits to older posts;
  their publication order does not determine the modification date. Static sitemap
  entries omit modification dates: a rebuild is not evidence that a page changed.
  They do not infer dates from collection contents or duplicate page-local legal
  update labels. The native publication test advances the clock to protect
  sitemap stability; the rendered date check verifies the emitted XML for
  static entries, authored content dates and each topic's linked posts.
  `readContentMatter` in `lib/content-matter.ts` keeps js-yaml's timestamp
  constructor, but only for real calendar days. Impossible unquoted dates such
  as `2026-02-30` stay the original text and fail the same validation as quoted
  dates, instead of shifting onto another day.
  Project collections reuse the detail loader's per-file read/parse boundary:
  an unreadable file or malformed YAML is logged by slug and excluded without
  hiding healthy projects. Static project slugs come from that same collection,
  so failed files are not advertised for prerendering. Homepage selections,
  search, sitemap and screenshot targets all retain the healthy work.
  `readContentMatter` types every front-matter value as `unknown`, so both
  loaders read fields through `frontMatterFields`: text, true/false, finite
  numbers and lists. A wrongly typed value is logged with the file and field and
  read as absent, so one typo drops one field rather than crashing a page or
  hiding the file. A project `url` must be an absolute http(s) address, metric
  figures may be numbers, and a malformed `draft` value keeps the post a draft.
- `lib/seo.ts`. Metadata and JSON-LD structured data; `generateOGImageUrl` is
  the one builder for share card URLs, which `/api/og` draws with the fonts in
  `assets/og/` (see `docs/PERFORMANCE.md`). The root metadata and page helper
  share its default description and keywords. By default, page descriptions feed
  social metadata and generated cards; page keywords extend the shared set
  without duplicates. Person and Organization `sameAs` lists come from
  `publicProfiles` in `lib/site.ts` (GitHub, X, and the Leaks & Logic YouTube
  channel). The homepage adds a `VideoObject` for the pinned episode.
- `lib/analytics.ts`. Vercel analytics events
- `lib/analytics-redact.ts`. `withoutSearchWords`, the `beforeSend` handler that
  removes site-search words from addresses sent to Vercel analytics
- `lib/cache.ts`. `CACHE_TAGS`, the single source of truth for cache tags
- `lib/screenshot-capture.ts`. Server-only project previews: `/api/screenshot`
  returns a same-origin image URL and `/api/screenshot/image` fetches the capture
  with the provider key, only for published project URLs at the sizes in
  `lib/screenshot-viewports.ts`
- `lib/actions/send-email.ts`. contact form server action (Resend)
