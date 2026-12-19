import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/**
 * A crawler obeys only the most specific group that names it, so a named
 * Googlebot/AI group must copy the public allow/disallow list. It cannot rely
 * on `*`.
 */
const publicAllow = [
	"/",
	"/api/og",
	"/llms.txt",
	"/llms-full.txt",
	"/videos",
	"/books",
	"/sitemap.xml",
];
const publicDisallow = ["/api/"];

const searchAndAiBots = [
	"Googlebot",
	"Bingbot",
	"OAI-SearchBot",
	"ChatGPT-User",
	"GPTBot",
	"ClaudeBot",
	"Claude-Web",
	"PerplexityBot",
	"Applebot-Extended",
	"anthropic-ai",
];

export default function robots(): MetadataRoute.Robots {
	return {
		rules: [
			{
				userAgent: "*",
				allow: publicAllow,
				disallow: publicDisallow,
				crawlDelay: 1,
			},
			{
				userAgent: searchAndAiBots,
				allow: publicAllow,
				disallow: publicDisallow,
			},
			{
				// SEO scrapers and other crawlers this site turns away entirely.
				userAgent: [
					"SemrushBot",
					"AhrefsBot",
					"MJ12bot",
					"DotBot",
					"BLEXBot",
					"DataForSeoBot",
					"PetalBot",
				],
				disallow: "/",
			},
		],
		sitemap: `${siteUrl}/sitemap.xml`,
	};
}
