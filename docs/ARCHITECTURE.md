# Architecture

Personal site for Byron Wade: Leaks & Logic on YouTube, two upcoming plumbing
books, field notes, a resume, and contact. Next.js App Router + React 19 +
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
(`components/layout/breadcrumb-trail.ts`) takes labels from the search index
and links only parent paths that are real pages. URLs that are not pages show no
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
using Next's runtime-config cacheHandler. The handler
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
(YouTube, not Facebook) and VideoObjects for current long-form episodes, recent
Shorts, and both forthcoming books. `/videos` and `/books` are App Router catalog
pages; `/book` permanently redirects to `/books`. `/projects`, `/portfolio`, and
`/work` permanently redirect away. `app/page.tsx` is the webpack fallback for `/`
when the static channel rewrite is not used.

## Route map

Blog indexes and field notes render their local Markdown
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

The public YouTube catalog lives in `content/youtube/videos.json`.
`scripts/sync-youtube.mjs` is the only writer: YouTube Data API v3 when
`YOUTUBE_API_KEY` is set, otherwise public channel pages, Atom feeds, and
oEmbed. Private, unlisted, and deleted videos are pruned. The same script
regenerates episode field notes (`content/blog/episode-*.md` with
`autoGenerated: true`) from real titles, descriptions, and chapters, and
patches `public/channel/index.html` between the `YOUTUBE_*` HTML comment
markers. `prebuild` runs `--from-catalog` so a production build cannot drift
from the committed catalog. `/api/cron/sync-youtube` (twice daily) fetches
live uploads; Atom feeds that still answer 5xx after a short retry fall back to
public channel pages instead of failing the cron. If the catalog changed it
commits through `GITHUB_SYNC_TOKEN`.
Without that token the fetched catalog is not written, because `prebuild`
reads the committed `videos.json`. It requires `CRON_SECRET`. Pages never
invent episode facts.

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
their canonical and `og:url` from `generateMetadata` in `lib/seo.ts`. A page that sets neither inherits the home page's from the root. `tests/site-origin.test.mjs` rejects a hardcoded site address
outside `lib/site.ts`; `tests/rendered/site-origin.test.mjs` checks that every
built page, sitemap entry and feed link uses the origin and that each indexable
page names itself.

Crawlers obey only the most specific robots.txt group that names them
([RFC 9309](https://www.rfc-editor.org/rfc/rfc9309)), so `app/robots.ts` keeps every
shared rule in the `*` group and gives no search engine a group of its own. Pages
and share cards (`/api/og`) are crawlable; the other `/api/` routes are not, since
they are data or server work (the resume PDF launches a browser; the YouTube
cron is a secret-gated job). A short list of SEO scrapers is turned away entirely.
`tests/robots.test.mjs` and `tests/rendered/robots.test.mjs` evaluate the policy
the way a crawler reads it, against the source and the built file.

| Route | Purpose |
|-------|---------|
| `/` | Static Leaks & Logic channel homepage (`public/channel/index.html`) |
| `/videos`, `/videos/[id]` | Public catalog from `content/youtube/videos.json`. Unknown ids 404 (`dynamicParams = false`) |
| `/books`, `/books/[slug]` | Upcoming books. Dedicated pages for Plumbing Code Playbook and The Trust Sale |
| `/blog`, `/blog/[slug]` | Field notes (`content/blog/`). Unknown slugs and production drafts 404 (`dynamicParams = false`). Posts with three or more headings get a docked "On this page" outline at `xl`, folded above the prose on narrower screens |
| `/blog/topic/[topic]` | Static topic pages for tags shared by two or more posts (`getBlogTopics` in `lib/blog.ts`), linked from the topic row on `/blog`, listed in the sitemap and search; other topics 404 |
| `/resume` | Resume, server-rendered; print rules (`print:*`) on the page also shape the PDF export via `/api/resume-pdf` |
| `/contact` | Contact form (Resend via `lib/actions/send-email.ts`) |
| `/search` | Site search. `?q=` uses the same matcher as the header palette (`lib/search-match.ts`). The page also searches the readable text of each video, book, and field note (`buildPageSearchIndex`, the entry's `text`), and quotes the passage around the first match under each result (`searchExcerpt`). The header list stays on titles, summaries, and tags, because every page ships it. The page is `noindex`. The WebSite JSON-LD search box points here. |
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
  home/          # App-router homepage fallback building blocks
  blog/          # Field notes UI
  books/         # Upcoming-book pages
  videos/        # Leaks & Logic catalog UI
  common/        # Theme, analytics, markdown, page outline, error boundary, empty state
  ui/            # Base UI primitives
```

## Data

- Markdown rendering and field-note contents share CommonMark/GFM options in
  `lib/markdown.ts`. Contents walk the installed renderer's element tree and
  reuse `lib/markdown-utils.ts` text extraction and slug allocation, including
  headings inside containers and setext headings. Parser dependencies stay out
  of the date utility module used by client components. Renderer-agreement
  regressions cover grammar edge cases and every authored blog file in
  `tests/markdown-headings.test.mjs`.
- `lib/youtube.ts` reads `content/youtube/videos.json`. Pages never fetch YouTube at request time. Episode field notes (`autoGenerated: true`) are generated by `scripts/sync-youtube.mjs` from the catalog.
- `lib/blog.ts`. Markdown field notes (`gray-matter`)
  Blog posts with `draft: true` are available only in development. The shared
  loader excludes them from production pages, search, RSS, sitemap, and slugs.
  `parseContentDate` in `lib/markdown-utils.ts` validates dates:
  complete ISO calendar strings, ISO timestamps with an explicit timezone, and
  valid YAML Date objects. Blog posts without a valid publication date are
  excluded by the same shared boundary and logged for the author to correct.
  Invalid optional update dates are omitted. No loader substitutes the
  build date. The sitemap uses an article's update date when present.
  Topic pages use the latest article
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
  `readContentMatter` types every front-matter value as `unknown`, so the
  loader reads fields through `frontMatterFields`: text, true/false, finite
  numbers and lists. A wrongly typed value is logged with the file and field and
  read as absent, so one typo drops one field rather than crashing a page or
  hiding the file. A malformed `draft` value keeps the post a draft.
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
- `lib/books.ts`. Upcoming book outlines for `/books` and dedicated slug pages
- `lib/actions/send-email.ts`. contact form server action (Resend)
