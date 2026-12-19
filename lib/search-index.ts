import { unstable_cache } from "next/cache";
import { type BlogPost, type BlogTopic, getBlogPosts, getBlogTopics } from "@/lib/blog";
import { getProjects, type Project } from "@/lib/projects";
import { searchPlainText } from "@/lib/search-text";
import type { SearchEntry } from "@/lib/search-types";
import { getYoutubeVideos, videoFormatLabel, type YoutubeVideo } from "@/lib/youtube";

const PAGES: SearchEntry[] = [
	{
		kind: "Page",
		label: "My story",
		href: "/work",
		keywords: "Byron Wade Thorbis plumbing background",
	},
	{
		kind: "Page",
		label: "Home",
		href: "/",
		keywords: "start landing leaks logic youtube plumbing pex book",
	},
	{ kind: "Page", label: "Projects", href: "/projects", keywords: "work case studies products" },
	{
		kind: "Page",
		label: "Portfolio",
		href: "/portfolio",
		keywords: "design dribbble figma github shots",
	},
	{
		kind: "Page",
		label: "Videos",
		href: "/videos",
		keywords: "youtube leaks logic plumbing shorts",
	},
	{
		kind: "Page",
		label: "Books",
		href: "/books",
		keywords: "plumbing code playbook trust sale coming soon",
	},
	{ kind: "Page", label: "Blog", href: "/blog", keywords: "writing articles posts notes" },
	{ kind: "Page", label: "Resume", href: "/resume", keywords: "cv experience work history" },
	{ kind: "Page", label: "Contact", href: "/contact", keywords: "email hire get in touch" },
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

/** Summary, then the article's readable text: the prose /search quotes from. */
function readableText(summary: string | undefined, body: string | undefined): string | undefined {
	return joinKeywords([summary, body ? searchPlainText(body) : undefined]) || undefined;
}

/** The short name stays the label. Breadcrumbs use it, and the rest of the title stays searchable. */
function projectLabel(title: string): string {
	return title.split(":")[0] ?? title;
}

function projectEntry(project: Project, includeBody: boolean): SearchEntry {
	const keywords = joinKeywords([
		project.title,
		project.tagline,
		project.excerpt,
		project.category,
		project.problem,
		project.outcome,
	]);
	return {
		kind: "Project",
		label: projectLabel(project.title),
		href: `/projects/${project.slug}`,
		meta: project.status ?? project.category,
		keywords,
		text: includeBody
			? readableText(project.excerpt ?? project.tagline, project.content)
			: undefined,
	};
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

/** Topic pages are searchable by name, and their labels name the breadcrumb leaf. */
function topicEntry(topic: BlogTopic): SearchEntry {
	return {
		kind: "Writing",
		label: topic.label,
		href: `/blog/topic/${topic.slug}`,
		meta: `${topic.posts.length} posts`,
		keywords: "topic",
	};
}

function videoEntry(video: YoutubeVideo, includeBody: boolean): SearchEntry {
	return {
		kind: "Page",
		label: video.title,
		href: `/videos/${video.id}`,
		meta: videoFormatLabel(video.format),
		keywords: joinKeywords([video.overview, videoFormatLabel(video.format), "Leaks & Logic"]),
		text: includeBody ? video.overview : undefined,
	};
}

function fromCorpus(
	projects: Project[],
	posts: BlogPost[],
	topics: BlogTopic[],
	videos: YoutubeVideo[],
	includeBody: boolean
): SearchEntry[] {
	return [
		...PAGES,
		...projects.map((project) => projectEntry(project, includeBody)),
		...posts.map((post) => postEntry(post, includeBody)),
		...topics.map(topicEntry),
		...videos.map((video) => videoEntry(video, includeBody)),
	];
}

// Loader results key every body, metadata and publication change; keep file reads
// outside the cache so a repaired or newly published document is visible immediately.
// Bump this revision when the mapping, PAGES or shared Markdown grammar changes:
// Next's Data Cache can survive deployments as well as individual requests.
const cachedPageCorpus = unstable_cache(
	async (projects: Project[], posts: BlogPost[], topics: BlogTopic[], videos: YoutubeVideo[]) =>
		fromCorpus(projects, posts, topics, videos, true),
	["page-search-corpus-v6"],
	{ revalidate: false }
);

/**
 * Names, summaries, and tags for the header palette.
 * Every page ships this list, so it does not include article text.
 */
export async function buildSearchIndex(): Promise<SearchEntry[]> {
	const [projects, posts, topics] = await Promise.all([
		getProjects(),
		getBlogPosts(),
		getBlogTopics(),
	]);
	return fromCorpus(projects, posts, topics, getYoutubeVideos(), false);
}

/**
 * The search page corpus. Same entries as the header, plus the readable text
 * of each project and article. The page is a server render, so that text stays
 * off the client.
 */
export async function buildPageSearchIndex(): Promise<SearchEntry[]> {
	const [projects, posts, topics] = await Promise.all([
		getProjects(),
		getBlogPosts(),
		getBlogTopics(),
	]);
	const videos = getYoutubeVideos();
	return process.env.NODE_ENV === "production"
		? cachedPageCorpus(projects, posts, topics, videos)
		: fromCorpus(projects, posts, topics, videos, true);
}
