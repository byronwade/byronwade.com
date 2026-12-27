import { defaultDescription, defaultKeywords, generateOGImageUrl } from "@/lib/seo";
import { siteUrl, xHandle } from "@/lib/site";

export const siteTitle = "Byron Wade, Master Plumber and Leaks & Logic";
export const homeShareImage = generateOGImageUrl({
	title: "Byron Wade",
	description: defaultDescription,
});

/**
 * Site defaults every page starts from. A page's own head replaces any tag it
 * names; a page without one (the 404) keeps these. Only Googlebot preview limits
 * apply at the root, so nothing contradicts the 404's `noindex`.
 */
export const rootMeta = [
	{ charSet: "utf-8" },
	{
		name: "viewport",
		content:
			"width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes, viewport-fit=cover",
	},
	{ title: siteTitle },
	{ name: "description", content: defaultDescription },
	{ name: "application-name", content: "Leaks & Logic with Byron Wade" },
	{ name: "author", content: "Byron Wade" },
	{ name: "keywords", content: defaultKeywords.join(",") },
	{ name: "referrer", content: "origin-when-cross-origin" },
	{ name: "creator", content: "Byron Wade" },
	{ name: "publisher", content: "Byron Wade" },
	{
		name: "googlebot",
		content: "max-video-preview:-1, max-image-preview:large, max-snippet:-1",
	},
	{ name: "category", content: "education" },
	{ name: "format-detection", content: "telephone=no, address=no, email=no" },
	{ name: "mobile-web-app-capable", content: "yes" },
	{ name: "apple-mobile-web-app-title", content: "Byron Wade" },
	{ name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
	{ property: "og:title", content: siteTitle },
	{ property: "og:description", content: defaultDescription },
	{ property: "og:url", content: siteUrl },
	{ property: "og:site_name", content: "Byron Wade" },
	{ property: "og:locale", content: "en_US" },
	{ property: "og:image", content: homeShareImage },
	{ property: "og:image:width", content: "1200" },
	{ property: "og:image:height", content: "630" },
	{ property: "og:image:alt", content: siteTitle },
	{ property: "og:type", content: "website" },
	{ name: "twitter:card", content: "summary_large_image" },
	{ name: "twitter:creator", content: `@${xHandle}` },
	{ name: "twitter:title", content: siteTitle },
	{ name: "twitter:description", content: defaultDescription },
	{ name: "twitter:image", content: homeShareImage },
];

/** Links on every page: the font preload, feeds, manifest and icons. */
export const rootLinks = [
	{
		rel: "preload",
		href: "/channel/inter.woff2",
		as: "font",
		type: "font/woff2",
		crossOrigin: "anonymous" as const,
		fetchPriority: "high" as const,
	},
	{ rel: "author", href: siteUrl },
	{ rel: "manifest", href: "/manifest.json" },
	{ rel: "alternate", type: "application/rss+xml", href: `${siteUrl}/feed.xml` },
	{ rel: "alternate", type: "text/plain", href: `${siteUrl}/llms.txt`, title: "LLMs.txt" },
	{ rel: "icon", href: "/icon.png", type: "image/png", sizes: "64x64" },
	{ rel: "apple-touch-icon", href: "/apple-icon.png", type: "image/png", sizes: "180x180" },
];
