import { getBlogPosts } from "@/lib/blog";
import { getContactForStructuredData } from "@/lib/contact";
import { siteUrl } from "@/lib/site";
import { displayVideoTitle, getYoutubeVideos, videoPageUrl } from "@/lib/youtube";

export async function GET() {
	const posts = await getBlogPosts();
	const videos = getYoutubeVideos().slice(0, 12);
	const { email: contactEmail } = getContactForStructuredData();

	const escapeXml = (str: string) =>
		str
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;")
			.replace(/'/g, "&apos;");

	const postItems = posts.map((post) => {
		const categories = (post.tags ?? [])
			.map((tag) => `\n\t\t\t<category>${escapeXml(tag)}</category>`)
			.join("");
		return `
		<item>
			<title>${escapeXml(post.title)}</title>
			<link>${siteUrl}/blog/${post.slug}</link>
			<guid isPermaLink="true">${siteUrl}/blog/${post.slug}</guid>
			<description>${escapeXml(post.excerpt || `Read ${post.title} on Byron Wade's field notes`)}</description>
			<pubDate>${new Date(post.date).toUTCString()}</pubDate>
			<author>${contactEmail} (Byron Wade)</author>${categories}
		</item>`;
	});

	const videoItems = videos.map(
		(video) => `
		<item>
			<title>${escapeXml(displayVideoTitle(video.title))}</title>
			<link>${escapeXml(videoPageUrl(video.id))}</link>
			<guid isPermaLink="true">${escapeXml(videoPageUrl(video.id))}</guid>
			<description>${escapeXml(video.overview)}</description>
			<pubDate>${new Date(video.publishedAt).toUTCString()}</pubDate>
			<author>${contactEmail} (Byron Wade)</author>
			<category>Leaks &amp; Logic</category>
		</item>`
	);

	const rssItems = [...postItems, ...videoItems].join("");

	const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
	<channel>
		<title>Byron Wade, Field Notes</title>
		<link>${siteUrl}/blog</link>
		<description>Real plumbing stories, day-to-day field diagnostics, trade honesty, and Leaks &amp; Logic episode breakdowns, plus the latest videos from the channel.</description>
		<language>en-us</language>
		<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
		<atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml"/>
		<copyright>Copyright ${new Date().getFullYear()} Byron Wade. All rights reserved.</copyright>
		<managingEditor>${contactEmail} (Byron Wade)</managingEditor>
		<webMaster>${contactEmail} (Byron Wade)</webMaster>
		<ttl>60</ttl>
		<image>
			<url>${siteUrl}/logo.avif</url>
			<title>Byron Wade, Field Notes</title>
			<link>${siteUrl}</link>
		</image>
		${rssItems}
	</channel>
</rss>`;

	return new Response(rss, {
		headers: {
			"Content-Type": "application/rss+xml; charset=utf-8",
			"Cache-Control": "public, max-age=3600, s-maxage=3600",
		},
	});
}
