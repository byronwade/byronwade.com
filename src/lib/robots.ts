import { siteUrl } from "@/lib/site";

export interface RobotsRule {
	allow?: string[];
	crawlDelay?: number;
	disallow: string[];
	userAgent: string[];
}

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
	"Google-Extended",
];

export const robotsRules: readonly RobotsRule[] = [
	{ userAgent: ["*"], allow: publicAllow, disallow: publicDisallow, crawlDelay: 1 },
	{ userAgent: searchAndAiBots, allow: publicAllow, disallow: publicDisallow },
	{
		userAgent: [
			"SemrushBot",
			"AhrefsBot",
			"MJ12bot",
			"DotBot",
			"BLEXBot",
			"DataForSeoBot",
			"PetalBot",
		],
		disallow: ["/"],
	},
];

export const sitemapUrl = `${siteUrl}/sitemap.xml`;

/** robots.txt: one group per rule, then the sitemap. */
export function renderRobotsTxt(): string {
	const groups = robotsRules.map((rule) =>
		[
			...rule.userAgent.map((agent) => `User-Agent: ${agent}`),
			...(rule.allow ?? []).map((path) => `Allow: ${path}`),
			...rule.disallow.map((path) => `Disallow: ${path}`),
			...(rule.crawlDelay === undefined ? [] : [`Crawl-delay: ${rule.crawlDelay}`]),
		].join("\n")
	);
	return `${groups.join("\n\n")}\n\nSitemap: ${sitemapUrl}\n`;
}
