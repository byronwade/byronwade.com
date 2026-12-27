/**
 * Topic naming shared by the server (which builds topics from posts) and the
 * browser (which renders topic pages). Kept apart from lib/blog.ts so a page
 * can use it without bundling every post.
 */
const NON_SLUG = /[^a-z0-9]+/g;
const EDGE_DASHES = /^-+|-+$/g;

export function topicPostCountLabel(count: number): string {
	return `${count} ${count === 1 ? "post" : "posts"}`;
}

export function topicSlug(tag: string): string {
	return tag.toLowerCase().replace(NON_SLUG, "-").replace(EDGE_DASHES, "");
}
