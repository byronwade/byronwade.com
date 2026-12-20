import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { join } from "node:path";
import { after, test } from "node:test";

const root = process.cwd();
const originalEnvironment = process.env.NODE_ENV;
await mkdir(join(root, ".next"), { recursive: true });
const directory = await mkdtemp(join(root, ".next", "front-matter-fields-"));
process.chdir(directory);
process.env.NODE_ENV = "production";
after(async () => {
	process.chdir(root);
	if (originalEnvironment === undefined) {
		delete process.env.NODE_ENV;
	} else {
		process.env.NODE_ENV = originalEnvironment;
	}
	await rm(directory, { recursive: true, force: true });
});

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/lib/")) {
			return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const postFixtures = {
	"tag-object": ["title: Tag object", "tags:", "  - { a: 1 }", "  - Real"],
	"title-list": ["title: [a, b]"],
	"excerpt-number": ["title: Excerpt number", "excerpt: 5"],
	"draft-yes": ["title: Draft yes", "draft: yes"],
	"draft-false": ["title: Draft false", "draft: false"],
};

async function writeFixtures(kind, fixtures, extra = []) {
	const destination = join(directory, "content", kind);
	await mkdir(destination, { recursive: true });
	await Promise.all(
		Object.entries(fixtures).map(([slug, lines]) =>
			writeFile(
				join(destination, `${slug}.md`),
				`---\n${[...lines, ...extra].join("\n")}\n---\nLocal content fixture.\n`
			)
		)
	);
}
await writeFixtures("blog", postFixtures, ["date: 2026-10-16"]);

const { getBlogPost, getBlogPosts } = await import("../lib/blog.ts");

function assertReported(errors, kind, slug, field) {
	assert.ok(
		errors.some((message) => message.includes(`"${field}"`) && message.includes(`${kind} ${slug}`)),
		`${kind} ${slug} reports ${field}; got ${JSON.stringify(errors)}`
	);
}

test("blog fields are text, tags drop non-text entries, and a malformed draft stays hidden", async (context) => {
	const errors = [];
	context.mock.method(console, "error", (...args) => errors.push(args.join(" ")));
	const posts = Object.fromEntries((await getBlogPosts()).map((post) => [post.slug, post]));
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
	assert.equal(await getBlogPost("draft-yes"), null);
	assertReported(errors, "post", "draft-yes", "draft");
});
