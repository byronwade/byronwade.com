import assert from "node:assert/strict";
import { test } from "vitest";
import { parseBlogPosts } from "../src/lib/blog.ts";

const sources = new Map(
	[
		["draft", "draft: true\n"],
		["published", "draft: false\n"],
		["legacy", ""],
	].map(([slug, draft]) => [
		slug,
		`---\ntitle: ${slug}\ndate: 2026-10-16\n${draft}---\nPost body.\n`,
	])
);

test("drafts are local previews and published posts remain available", () => {
	const slugs = (drafts) =>
		parseBlogPosts(sources, { drafts })
			.map((post) => post.slug)
			.sort((a, b) => a.localeCompare(b));
	assert.deepEqual(slugs(true), ["draft", "legacy", "published"]);
	assert.deepEqual(slugs(false), ["legacy", "published"]);
});
