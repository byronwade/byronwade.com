import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "vitest";

// The site is served from www: production answers https://byronwade.com with a
// 308 to https://www.byronwade.com. A canonical, sitemap entry or feed link on
// the apex therefore names a redirect, not the page. src/lib/site.ts owns the origin.
const SERVED_ORIGIN = "https://www.byronwade.com";
// An absolute URL on this site itself. `://` directly before the host keeps
// project subdomains such as rebuzzle.byronwade.com out of it.
const SITE_URL = /https?:\/\/(?:www\.)?byronwade\.com(?![\w.-])/g;
const SCANNED = ["src", "content", "public"];
const TEXT_FILE = /\.(?:css|json|md|mdx|mjs|ts|tsx|txt|xml)$/;
const OWNER = "src/lib/site.ts";
// The YouTube sync core also runs as plain Node (scripts/sync-youtube.mjs), which
// cannot resolve the `@/` alias, so it keeps its own copy for the homepage JSON-LD.
const PLAIN_NODE_COPY = "src/lib/youtube-sync-core.mjs";
// Text the YouTube sync copies from video descriptions (the catalog and the
// generated episode posts) can name the site; the sync rewrites the apex to www,
// so there only an apex link is wrong.
const SYNCED_TEXT = /^content\/(?:youtube\/videos\.json|blog\/episode-[^/]+\.md)$/;
const APEX_URL = /https?:\/\/byronwade\.com(?![\w-]|[.][\w-])/g;

test("the site origin is the host production serves", async () => {
	const { siteUrl } = await import("../src/lib/site.ts");
	assert.equal(siteUrl, SERVED_ORIGIN);
});

test("only lib/site.ts spells out the site's own origin", async () => {
	const root = fileURLToPath(new URL("../", import.meta.url));
	const entries = (
		await Promise.all(
			SCANNED.map((directory) =>
				readdir(join(root, directory), { recursive: true, withFileTypes: true })
			)
		)
	).flat();
	const paths = entries
		.filter((entry) => entry.isFile())
		.map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
		.filter((path) => TEXT_FILE.test(path) && path !== OWNER && path !== PLAIN_NODE_COPY);
	const found = (
		await Promise.all(
			paths.map(async (path) =>
				[
					...(
						await readFile(join(root, path), "utf8")
					).matchAll(SYNCED_TEXT.test(path) ? APEX_URL : SITE_URL),
				].map(([url]) => `${path}: ${url}`)
			)
		)
	).flat();
	assert.ok(paths.length > 100, `only ${paths.length} files scanned`);
	assert.deepEqual(found, [], "import siteUrl from @/lib/site instead");
});
