import assert from "node:assert/strict";
import { onTestFinished, test, vi } from "vitest";
import { parseBlogPosts } from "../src/lib/blog.ts";
import { renderFeedXml } from "../src/lib/feed.ts";
import { sitemapEntries } from "../src/lib/sitemap.ts";
import { getYoutubeVideos } from "../src/lib/youtube-catalog.ts";

const invalidDates = [
	["missing", ""],
	["null", "date: null\n"],
	["blank", 'date: "  "\n'],
	["invalid", "date: not-a-date\n"],
	["impossible", 'date: "2026-02-30"\n'],
	["impossible-unquoted", "date: 2026-02-30\n"],
	["impossible-month", "date: 2026-13-01\n"],
	["impossible-stamp", "date: 2026-02-30T00:00:00Z\n"],
	["non-leap", "date: 2025-02-29\n"],
	["numeric", "date: 123\n"],
	["object", "date: { year: 2026 }\n"],
];
const validDates = [
	[
		"calendar",
		"date: 2026-01-01\ntags: [Revised, Unedited, Offset, Invalid update]\n",
		"2026-01-01T00:00:00.000Z",
	],
	["quoted", 'date: "2024-02-29"\nupdated: "2026-01-02T04:00:00Z"\ntags: [Offset]\n', "2024-02-29"],
	[
		"timestamp",
		'date: "2026-01-01T23:30:00-05:00"\ntags: [Unedited, Offset]\n',
		"2026-01-01T23:30:00-05:00",
	],
];
const sources = new Map([
	...[...invalidDates, ...validDates].map(([slug, date]) => [
		slug,
		`---\ntitle: ${slug}\n${date}---\nLocal content fixture.\n`,
	]),
	[
		"updated",
		"---\ntitle: Updated post\ndate: 2024-01-01\nupdated: 2026-08-07\ntags: [Revised]\n---\nUpdated body.\n",
	],
	[
		"invalid-update",
		'---\ntitle: Invalid update\ndate: 2024-01-01\nupdated: "2026-02-30"\ntags: [Invalid update]\n---\nBody.\n',
	],
	[
		"draft",
		"---\ntitle: Draft\ndate: 2026-01-01\nupdated: 2035-01-01\ndraft: true\ntags: [Revised]\n---\nDraft body.\n",
	],
	["leap", "---\ntitle: Leap\ndate: 2024-02-29\n---\nLeap day.\n"],
]);

// The Worker build reads drafts as unpublished; so does this fixture.
const posts = parseBlogPosts(sources, { drafts: false });
const getBlogPost = (slug) => posts.find((post) => post.slug === slug) ?? null;
const getBlogPosts = () => posts;
const sitemap = () => sitemapEntries(posts, getYoutubeVideos());
const feed = () => new Response(renderFeedXml(posts, getYoutubeVideos()));

for (const [slug] of invalidDates) {
	test(`a ${slug} publication date cannot publish a blog post`, async () => {
		assert.equal(await getBlogPost(slug), null);
	});
}

for (const [slug, , expected] of validDates) {
	test(`${slug} dates retain their authored calendar day or timestamp`, async () => {
		assert.equal((await getBlogPost(slug))?.date, expected);
	});
}

test("publication lists and slugs exclude invalid dates and production drafts", async () => {
	const expected = ["calendar", "invalid-update", "leap", "quoted", "timestamp", "updated"];
	assert.deepEqual(
		(await getBlogPosts()).map((post) => post.slug).sort((a, b) => a.localeCompare(b)),
		expected
	);
	assert.equal(await getBlogPost("draft"), null);
	assert.equal((await getBlogPost("invalid-update"))?.updated, undefined);
});

test("sitemap uses authored updates and omits unknown modification dates", async () => {
	const entries = await sitemap();
	const updated = entries.find((entry) => entry.url.endsWith("/blog/updated"));
	assert.equal(new Date(updated.lastModified).toISOString(), "2026-08-07T00:00:00.000Z");
	const invalidUpdate = entries.find((entry) => entry.url.endsWith("/blog/invalid-update"));
	assert.equal(new Date(invalidUpdate.lastModified).toISOString(), "2024-01-01T00:00:00.000Z");
	for (const [slug] of invalidDates) {
		assert.equal(
			entries.some((entry) => entry.url.endsWith(`/blog/${slug}`)),
			false
		);
	}
	assert.equal(
		entries.some((entry) => entry.url.endsWith("/blog/draft")),
		false
	);
	for (const entry of entries) {
		if (entry.lastModified !== undefined) {
			assert.ok(Number.isFinite(new Date(entry.lastModified).getTime()), entry.url);
		}
	}
});

test("static sitemap pages omit modification dates and stay stable as the clock advances", async () => {
	vi.useFakeTimers({ now: Date.UTC(2030, 0, 1), toFake: ["Date"] });
	onTestFinished(() => vi.useRealTimers());
	const first = await sitemap();
	for (const path of [
		"/",
		"/videos",
		"/books",
		"/blog",
		"/resume",
		"/contact",
		"/privacy",
		"/terms",
	]) {
		const entry = first.find((item) => new URL(item.url).pathname === path);
		assert.ok(entry, `${path} should remain discoverable`);
		assert.equal(entry.lastModified, undefined, `${path} has no recorded modification date`);
	}
	for (const path of ["/work", "/projects", "/portfolio"]) {
		assert.equal(
			first.some((item) => new URL(item.url).pathname === path),
			false,
			`${path} must not be in the sitemap`
		);
	}
	vi.setSystemTime(Date.UTC(2040, 0, 1));
	assert.deepEqual(await sitemap(), first, "time alone must not change sitemap entries");
});

for (const [topic, expected] of [
	["revised", "2026-08-07T00:00:00.000Z"],
	["unedited", "2026-01-02T04:30:00.000Z"],
	["offset", "2026-01-02T04:30:00.000Z"],
	["invalid-update", "2026-01-01T00:00:00.000Z"],
]) {
	test(`topic ${topic} uses its latest published change, excluding drafts and invalid updates`, async () => {
		const entry = (await sitemap()).find((item) => item.url.endsWith(`/blog/topic/${topic}`));
		assert.ok(entry, `${topic} should be discoverable`);
		assert.equal(new Date(entry.lastModified).toISOString(), expected);
	});
}

test("an unquoted leap day stays February 29", async () => {
	assert.equal((await getBlogPost("leap"))?.date, "2024-02-29T00:00:00.000Z");
});

test("RSS includes only publishable posts with valid publication dates, plus latest videos", async () => {
	const response = await feed();
	assert.equal(response.status, 200);
	const xml = await response.text();
	const blogItems = [...xml.matchAll(/<link>[^<]*\/blog\//g)];
	assert.equal(blogItems.length, 6);
	assert.ok(xml.includes("/videos/"));
	assert.equal(xml.includes("Invalid Date"), false);
	for (const [slug] of invalidDates) {
		assert.equal(xml.includes(`/blog/${slug}<`), false);
	}
	assert.equal(xml.includes("/blog/draft<"), false);
	assert.ok(xml.includes("Thu, 01 Jan 2026 00:00:00 GMT"));
});
