import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { parseBlogPosts } from "../src/lib/blog.ts";

const postFixtures = {
	"tag-object": ["title: Tag object", "tags:", "  - { a: 1 }", "  - Real"],
	"title-list": ["title: [a, b]"],
	"excerpt-number": ["title: Excerpt number", "excerpt: 5"],
	"draft-yes": ["title: Draft yes", "draft: yes"],
	"draft-false": ["title: Draft false", "draft: false"],
};

const sources = new Map(
	Object.entries(postFixtures).map(([slug, lines]) => [
		slug,
		`---\n${[...lines, "date: 2026-10-16"].join("\n")}\n---\nLocal content fixture.\n`,
	])
);

function assertReported(errors, kind, slug, field) {
	assert.ok(
		errors.some((message) => message.includes(`"${field}"`) && message.includes(`${kind} ${slug}`)),
		`${kind} ${slug} reports ${field}; got ${JSON.stringify(errors)}`
	);
}

test("blog fields are text, tags drop non-text entries, and a malformed draft stays hidden", () => {
	const errors = [];
	vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args.join(" ")));
	const parsed = parseBlogPosts(sources, { drafts: false });
	const posts = Object.fromEntries(parsed.map((post) => [post.slug, post]));
	assert.deepEqual(Object.keys(posts).sort(), [
		"draft-false",
		"excerpt-number",
		"tag-object",
		"title-list",
	]);
	assert.deepEqual(posts["tag-object"].tags, ["Real"]);
	assertReported(errors, "post", "tag-object", "tags");
	assert.equal(posts["title-list"].title, "title-list");
	assertReported(errors, "post", "title-list", "title");
	assert.equal(posts["excerpt-number"].excerpt, undefined);
	assertReported(errors, "post", "excerpt-number", "excerpt");
	// YAML reads `yes` as text, which used to publish the draft.
	assert.equal(posts["draft-yes"], undefined);
	assertReported(errors, "post", "draft-yes", "draft");
});
