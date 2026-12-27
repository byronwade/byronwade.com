import { type BlogPostSummary, getBlogTopics } from "@/lib/blog";
import { bookPageUrl, getBooks } from "@/lib/books";
import { siteUrl } from "@/lib/site";
import { escapeXml } from "@/lib/xml";
import { videoPageUrl, type YoutubeVideo } from "@/lib/youtube";

type ChangeFrequency = "daily" | "weekly" | "monthly" | "yearly";

export interface SitemapEntry {
	changeFrequency: ChangeFrequency;
	/** Only content with an authored date carries one; static pages stay stable over time. */
	lastModified?: Date;
	priority: number;
	url: string;
}

const STATIC_PAGES: SitemapEntry[] = [
	{ url: siteUrl, changeFrequency: "daily", priority: 1.0 },
	{ url: `${siteUrl}/videos`, changeFrequency: "weekly", priority: 0.9 },
	{ url: `${siteUrl}/books`, changeFrequency: "monthly", priority: 0.85 },
	{ url: `${siteUrl}/blog`, changeFrequency: "weekly", priority: 0.85 },
	{ url: `${siteUrl}/resume`, changeFrequency: "monthly", priority: 0.8 },
	{ url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.8 },
	{ url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
	{ url: `${siteUrl}/terms`, changeFrequency: "yearly", priority: 0.3 },
];

/** Every public page: static pages, books, field notes, topics, then videos. */
export function sitemapEntries(
	posts: readonly BlogPostSummary[],
	videos: readonly YoutubeVideo[]
): SitemapEntry[] {
	const blogPages = posts.map(
		(post): SitemapEntry => ({
			url: `${siteUrl}/blog/${post.slug}`,
			lastModified: new Date(post.updated ?? post.date),
			changeFrequency: "monthly",
			priority: 0.7,
		})
	);
	const topicPages = getBlogTopics(posts).map(
		(topic): SitemapEntry => ({
			url: `${siteUrl}/blog/topic/${topic.slug}`,
			lastModified: new Date(
				Math.max(...topic.posts.map((post) => new Date(post.updated ?? post.date).getTime()))
			),
			changeFrequency: "monthly",
			priority: 0.5,
		})
	);
	const bookPages = getBooks().map(
		(book): SitemapEntry => ({
			url: bookPageUrl(book.slug),
			changeFrequency: "monthly",
			priority: 0.8,
		})
	);
	const videoPages = videos.map(
		(video): SitemapEntry => ({
			url: videoPageUrl(video.id),
			lastModified: new Date(video.publishedAt),
			changeFrequency: "monthly",
			priority: 0.65,
		})
	);
	return [...STATIC_PAGES, ...bookPages, ...blogPages, ...topicPages, ...videoPages];
}

/** The sitemap protocol's XML for `entries`. */
export function renderSitemapXml(entries: readonly SitemapEntry[]): string {
	const urls = entries.map((entry) =>
		[
			"<url>",
			`<loc>${escapeXml(entry.url)}</loc>`,
			entry.lastModified ? `<lastmod>${entry.lastModified.toISOString()}</lastmod>` : "",
			`<changefreq>${entry.changeFrequency}</changefreq>`,
			`<priority>${entry.priority}</priority>`,
			"</url>",
		]
			.filter(Boolean)
			.join("\n")
	);
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
