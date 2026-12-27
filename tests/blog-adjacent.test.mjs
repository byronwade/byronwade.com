import assert from "node:assert/strict";
import { test } from "vitest";
import { getAdjacentPosts, parseBlogPosts } from "../src/lib/blog.ts";

test("older and newer follow the writing index and skip drafts in production", () => {
	const posts = parseBlogPosts(
		new Map(
			[
				["first", "2026-01-01", ""],
				["second", "2026-02-01", ""],
				["unpublished", "2026-02-15", "draft: true\n"],
				["third", "2026-03-01", ""],
			].map(([slug, date, draft]) => [
				slug,
				`---\ntitle: ${slug}\ndate: ${date}\n${draft}---\nPost body.\n`,
			])
		),
		{ drafts: false }
	);
	const pair = (slug) => {
		const { newer, older } = getAdjacentPosts(slug, posts);
		return [newer?.slug ?? null, older?.slug ?? null];
	};
	assert.deepEqual(
		{
			third: pair("third"),
			second: pair("second"),
			first: pair("first"),
			missing: pair("missing"),
		},
		{
			third: [null, "second"],
			second: ["third", "first"],
			first: ["second", null],
			missing: [null, null],
		}
	);
});
