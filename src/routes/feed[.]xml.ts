import { createFileRoute } from "@tanstack/react-router";
import { getBlogPosts } from "@/lib/blog";
import { renderFeedXml } from "@/lib/feed";
import { getYoutubeVideos } from "@/lib/youtube-catalog";

export const Route = createFileRoute("/feed.xml")({
	server: {
		handlers: {
			GET: () =>
				new Response(renderFeedXml(getBlogPosts(), getYoutubeVideos()), {
					headers: {
						"Cache-Control": "public, max-age=3600, s-maxage=3600",
						"Content-Type": "application/rss+xml; charset=utf-8",
					},
				}),
		},
	},
});
