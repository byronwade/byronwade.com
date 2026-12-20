import type { MetadataRoute } from "next";
import { getBlogPosts, getBlogTopics } from "@/lib/blog";
import { bookPageUrl, getBooks } from "@/lib/books";
import { siteUrl } from "@/lib/site";
import { getYoutubeVideos, videoPageUrl } from "@/lib/youtube";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const staticPages: MetadataRoute.Sitemap = [
		{ url: siteUrl, changeFrequency: "daily", priority: 1.0 },
		{ url: `${siteUrl}/videos`, changeFrequency: "weekly", priority: 0.9 },
		{ url: `${siteUrl}/books`, changeFrequency: "monthly", priority: 0.85 },
		{ url: `${siteUrl}/blog`, changeFrequency: "weekly", priority: 0.85 },
		{ url: `${siteUrl}/resume`, changeFrequency: "monthly", priority: 0.8 },
		{ url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.8 },
		{ url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
		{ url: `${siteUrl}/terms`, changeFrequency: "yearly", priority: 0.3 },
	];

	const [posts, topics] = await Promise.all([getBlogPosts(), getBlogTopics()]);
	const blogPages: MetadataRoute.Sitemap = posts.map((post) => ({
		url: `${siteUrl}/blog/${post.slug}`,
		lastModified: new Date(post.updated ?? post.date),
		changeFrequency: "monthly",
		priority: 0.7,
	}));
	const topicPages: MetadataRoute.Sitemap = topics.map((topic) => {
		const latestChange = Math.max(
			...topic.posts.map((post) => new Date(post.updated ?? post.date).getTime())
		);
		return {
			url: `${siteUrl}/blog/topic/${topic.slug}`,
			lastModified: new Date(latestChange),
			changeFrequency: "monthly",
			priority: 0.5,
		};
	});
	const bookPages: MetadataRoute.Sitemap = getBooks().map((book) => ({
		url: bookPageUrl(book.slug),
		changeFrequency: "monthly",
		priority: 0.8,
	}));
	const videoPages: MetadataRoute.Sitemap = getYoutubeVideos().map((video) => ({
		url: videoPageUrl(video.id),
		lastModified: new Date(video.publishedAt),
		changeFrequency: "monthly",
		priority: 0.65,
	}));

	return [...staticPages, ...bookPages, ...blogPages, ...topicPages, ...videoPages];
}
