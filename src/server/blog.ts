import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import {
	getAdjacentPosts,
	getBlogPost,
	getBlogPosts,
	getBlogTopics,
	relatedPosts,
	summarizePost,
} from "@/lib/blog";
import { extractToc } from "@/lib/markdown";
import { getYoutubeVideo } from "@/lib/youtube-catalog";
import { renderMarkdownHtml } from "@/server/markdown";

function slugInput(data: unknown): string {
	if (typeof data !== "string") {
		throw new TypeError("Expected a slug");
	}
	return data;
}

function publishedSummaries() {
	return getBlogPosts().map(summarizePost);
}

/** The writing index: every published post without its body, and the topic links. */
export const getBlogIndex = createServerFn({ method: "GET" }).handler(() => {
	const posts = publishedSummaries();
	return { posts, topics: getBlogTopics(posts) };
});

/**
 * One field note, rendered: its Markdown as HTML and outline, the episode it was
 * written from, its neighbours and related reading. Unknown and unpublished slugs
 * are a real 404.
 */
export const getBlogPostPage = createServerFn({ method: "GET" })
	.validator(slugInput)
	.handler(({ data: slug }) => {
		const post = getBlogPost(slug);
		if (!post) {
			throw notFound();
		}
		const posts = publishedSummaries();
		const adjacent = getAdjacentPosts(slug);
		const newer = adjacent.newer ? summarizePost(adjacent.newer) : undefined;
		const older = adjacent.older ? summarizePost(adjacent.older) : undefined;
		const summary = summarizePost(post);
		return {
			post: summary,
			html: renderMarkdownHtml(post.content),
			toc: extractToc(post.content),
			episode: post.youtubeId ? getYoutubeVideo(post.youtubeId) : undefined,
			newer,
			older,
			topics: getBlogTopics(posts).filter((topic) =>
				topic.posts.some((other) => other.slug === slug)
			),
			related: relatedPosts(summary, posts, {
				exclude: [newer?.slug, older?.slug].filter((neighbour) => neighbour !== undefined),
				limit: 3,
			}),
		};
	});

/** One topic's posts, newest first, with every topic for the topic links. */
export const getTopicPage = createServerFn({ method: "GET" })
	.validator(slugInput)
	.handler(({ data: slug }) => {
		const topics = getBlogTopics(publishedSummaries());
		const topic = topics.find((candidate) => candidate.slug === slug);
		if (!topic) {
			throw notFound();
		}
		return { topic, topics };
	});
