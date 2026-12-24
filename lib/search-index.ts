import { unstable_cache } from "next/cache";
import {
	type BlogPost,
	type BlogTopic,
	getBlogPosts,
	getBlogTopics,
	topicPostCountLabel,
} from "@/lib/blog";
import { bookPagePath, getBooks, type UpcomingBook } from "@/lib/books";
import { searchPlainText } from "@/lib/search-text";
import type { SearchEntry } from "@/lib/search-types";
import { getYoutubeVideos, videoFormatLabel, type YoutubeVideo } from "@/lib/youtube";

const PAGES: SearchEntry[] = [
	{
		kind: "Page",
		label: "Home",
		href: "/",
		keywords: "start landing leaks logic youtube plumbing books field notes",
	},
	{
		kind: "Page",
		label: "Videos",
		href: "/videos",
		keywords: "youtube leaks logic plumbing shorts episodes",
	},
	{
		kind: "Page",
		label: "Books",
		href: "/books",
		keywords: "plumbing code playbook trust sale coming soon",
	},
	{
		kind: "Page",
		label: "Field Notes",
		href: "/blog",
		keywords: "writing articles posts notes plumbing episodes",
	},
	{
		kind: "Page",
		label: "Resume",
		href: "/resume",
		keywords: "cv experience work history plumber",
	},
	{
		kind: "Page",
		label: "Contact",
		href: "/contact",
		keywords: "email episode question sponsorship books plumbing",
	},
	{ kind: "Page", label: "Search", href: "/search", keywords: "find command palette" },
	{ kind: "Page", label: "Privacy policy", href: "/privacy", keywords: "data information" },
	{ kind: "Page", label: "Terms of service", href: "/terms", keywords: "legal use" },
];

function joinKeywords(parts: Array<string | undefined>): string {
	return parts
		.map((part) => part?.trim() ?? "")
		.filter((part) => part.length > 0)
		.join(" ");
}

function readableText(summary: string | undefined, body: string | undefined): string | undefined {
	return joinKeywords([summary, body ? searchPlainText(body) : undefined]) || undefined;
}

function postEntry(post: BlogPost, includeBody: boolean): SearchEntry {
	const keywords = joinKeywords([post.excerpt, post.tags?.join(" ")]);
	return {
		kind: "Writing",
		label: post.title,
		href: `/blog/${post.slug}`,
		meta: `${post.readingTime} min read`,
		keywords,
		text: includeBody ? readableText(post.excerpt, post.content) : undefined,
	};
}

function topicEntry(topic: BlogTopic): SearchEntry {
	return {
		kind: "Writing",
		label: topic.label,
		href: `/blog/topic/${topic.slug}`,
		meta: topicPostCountLabel(topic.posts.length),
		keywords: "topic field notes",
	};
}

function videoEntry(video: YoutubeVideo, includeBody: boolean): SearchEntry {
	return {
		kind: "Video",
		label: video.title,
		href: `/videos/${video.id}`,
		meta: videoFormatLabel(video.format),
		keywords: joinKeywords([
			video.overview,
			video.description,
			videoFormatLabel(video.format),
			"Leaks & Logic",
		]),
		text: includeBody ? video.description || video.overview : undefined,
	};
}

function bookEntry(book: UpcomingBook): SearchEntry {
	return {
		kind: "Book",
		label: book.title,
		href: bookPagePath(book.slug),
		meta: book.status,
		keywords: joinKeywords([book.subtitle, book.lede, book.audience]),
		text: joinKeywords([book.lede, ...book.parts.map((part) => `${part.title} ${part.summary}`)]),
	};
}

function fromCorpus(
	posts: BlogPost[],
	topics: BlogTopic[],
	videos: YoutubeVideo[],
	includeBody: boolean
): SearchEntry[] {
	return [
		...PAGES,
		...getBooks().map(bookEntry),
		...posts.map((post) => postEntry(post, includeBody)),
		...topics.map(topicEntry),
		...videos.map((video) => videoEntry(video, includeBody)),
	];
}

const cachedPageCorpus = unstable_cache(
	async (posts: BlogPost[], topics: BlogTopic[], videos: YoutubeVideo[]) =>
		fromCorpus(posts, topics, videos, true),
	["page-search-corpus-v7"],
	{ revalidate: false }
);

export async function buildSearchIndex(): Promise<SearchEntry[]> {
	const [posts, topics] = await Promise.all([getBlogPosts(), getBlogTopics()]);
	return fromCorpus(posts, topics, getYoutubeVideos(), false);
}

export async function buildPageSearchIndex(): Promise<SearchEntry[]> {
	const [posts, topics] = await Promise.all([getBlogPosts(), getBlogTopics()]);
	const videos = getYoutubeVideos();
	return process.env.NODE_ENV === "production"
		? cachedPageCorpus(posts, topics, videos)
		: fromCorpus(posts, topics, videos, true);
}
