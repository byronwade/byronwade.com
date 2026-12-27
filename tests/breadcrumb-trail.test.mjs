import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { test } from "vitest";

const { resolveTrail } = await import("../src/components/layout/breadcrumb-trail.ts");
const { buildSearchIndex } = await import("../src/lib/search-index.ts");

const labels = Object.fromEntries((await buildSearchIndex()).map((e) => [e.href, e.label]));
const FIGMA_KEY = "AbC123xyzKEY";
const PAGE_FILE = /^[\w$.-]+\.tsx$/;
const TSX_EXTENSION = /\.tsx$/;
const DYNAMIC_SEGMENT = /\[[^\]]+\]/g;

/** Matches concrete URLs for a route like "/blog/[slug]". */
function routePattern(route) {
	return new RegExp(`^${route.replace(DYNAMIC_SEGMENT, "[^/]+")}$`);
}

/**
 * Page routes from TanStack's flat route files, e.g. `blog.$slug.tsx` is
 * "/blog/[slug]". `/` is the static channel page the Worker serves itself.
 */
async function pageRoutes() {
	const files = await readdir(new URL("../src/routes/", import.meta.url));
	const routes = files
		.filter((file) => PAGE_FILE.test(file) && !file.startsWith("__"))
		.map((file) => {
			const segments = file
				.replace(TSX_EXTENSION, "")
				.split(".")
				.filter((segment) => segment !== "index")
				.map((segment) => (segment.startsWith("$") ? `[${segment.slice(1)}]` : segment));
			return `/${segments.join("/")}`;
		});
	return ["/", ...routes];
}

/** A concrete URL for a route: a real indexed entry when one exists, else a sample id. */
function sampleUrl(route) {
	const pattern = routePattern(route);
	return (
		Object.keys(labels).find((href) => pattern.test(href)) ??
		route.replace(DYNAMIC_SEGMENT, FIGMA_KEY)
	);
}

function isPage(href, routes) {
	return routes.some((route) => routePattern(route).test(href));
}

test("every static page has a breadcrumb label, so skipping unlabeled parents never hides a page", async () => {
	for (const route of await pageRoutes()) {
		if (!route.includes("[")) {
			assert.ok(labels[route], `${route} is missing from the search index labels`);
		}
	}
});

test("every parent crumb on every route links to a page that exists", async () => {
	const routes = await pageRoutes();
	for (const route of routes) {
		const url = sampleUrl(route);
		const trail = resolveTrail(url, labels);
		assert.equal(trail.at(-1)?.href, url, `${url} must end on the current page`);
		for (const crumb of trail.slice(0, -1)) {
			assert.ok(isPage(crumb.href, routes), `${url} links to ${crumb.href}, which has no page`);
		}
	}
});

test("unknown nested paths skip missing parents and match the 404 trail", () => {
	assert.deepEqual(resolveTrail(`/videos/${FIGMA_KEY}/extra`, labels), [
		{ label: "Home", href: "/" },
	]);
});

test("indexed pages keep their real titles", () => {
	const post = Object.keys(labels).find((href) => href.startsWith("/blog/"));
	assert.ok(post);
	assert.deepEqual(resolveTrail(post, labels), [
		{ label: "Home", href: "/" },
		{ label: "Field Notes", href: "/blog" },
		{ label: labels[post], href: post },
	]);
	assert.deepEqual(resolveTrail("/", labels), [{ label: "Home", href: "/" }]);
});

test("unknown paths get no trail, matching the prerendered /_not-found page they hydrate", () => {
	// The static 404 renders at /_not-found on the server and at the visitor's URL
	// in the browser. Any difference between the two trails is a hydration error.
	const prerendered = resolveTrail("/_not-found", labels);
	assert.deepEqual(prerendered, [{ label: "Home", href: "/" }]);
	for (const url of ["/does-not-exist", "/a/b/c", "/blog/not-a-post", "/books/nope/extra"]) {
		assert.deepEqual(resolveTrail(url, labels), prerendered, url);
	}
});
