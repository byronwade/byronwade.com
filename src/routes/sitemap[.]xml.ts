import { createFileRoute } from "@tanstack/react-router";
import { getBlogPosts } from "@/lib/blog";
import { renderSitemapXml, sitemapEntries } from "@/lib/sitemap";
import { getYoutubeVideos } from "@/lib/youtube-catalog";

export const Route = createFileRoute("/sitemap.xml")({
	server: {
		handlers: {
			GET: () =>
				new Response(renderSitemapXml(sitemapEntries(getBlogPosts(), getYoutubeVideos())), {
					headers: {
						"Cache-Control": "public, max-age=3600",
						"Content-Type": "application/xml; charset=utf-8",
					},
				}),
		},
	},
});
