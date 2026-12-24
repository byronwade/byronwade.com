import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/lib/")) {
			return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const {
	getBlogPost,
	getBlogPostByYoutubeId,
	getBlogPosts,
	getBlogTopics,
	topicPostCountLabel,
	topicSlug,
} = await import("../lib/blog.ts");

test("every published post tag has a topic page slug", async () => {
	const posts = await getBlogPosts();
	const topics = await getBlogTopics();
	const topicSlugs = new Set(topics.map((topic) => topic.slug));
	const authored = new Set();
	for (const post of posts) {
		for (const tag of post.tags ?? []) {
			const slug = topicSlug(tag);
			if (slug) {
				authored.add(slug);
			}
		}
	}
	for (const slug of [
		"customer-experience",
		"sales",
		"entrepreneurship",
		"plumbing",
		"operations",
		"leadership",
		"finance",
	]) {
		assert.equal(topicSlugs.has(slug), true, slug);
	}
	for (const slug of authored) {
		assert.equal(topicSlugs.has(slug), true, `${slug} is rendered as a tag but has no topic page`);
	}
});

test("topic copy uses a singular noun for a single post", () => {
	assert.equal(topicPostCountLabel(1), "1 post");
	assert.equal(topicPostCountLabel(2), "2 posts");
});

test("the redirected outdoor faucet slug is unpublished and field notes use the current slug", async () => {
	const posts = await getBlogPosts();
	assert.equal(
		posts.some(
			(post) =>
				post.slug ===
				"episode-why-your-outdoor-faucet-sprays-water-hose-bibb-vacuum-breaker-explained"
		),
		false
	);
	assert.equal(
		await getBlogPost(
			"episode-why-your-outdoor-faucet-sprays-water-hose-bibb-vacuum-breaker-explained"
		),
		null
	);
	const note = await getBlogPostByYoutubeId("RYx1hHk6wVM");
	assert.equal(note?.slug, "episode-why-your-outdoor-faucet-sprays-water-it-s-not-broken");
});
