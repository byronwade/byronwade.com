/**
 * Every permanent redirect the site answers, carried over from the retired
 * next.config.js. Each one is a 308 so method and body survive; the original
 * query string is kept, as Next.js did.
 */
interface Redirect {
	/** Also match every path below `source`. */
	descendants?: boolean;
	destination: string;
	source: string;
}

const retiredDevPosts = [
	"/blog/building-thorbis",
	"/blog/design-systems-that-earn-their-keep",
	"/blog/lessons-building-service-software",
	"/blog/what-service-businesses-actually-need",
	"/blog/leading-work-with-ai-agents",
];

const retiredBlogPosts: [source: string, destination: string][] = [
	[
		"/blog/episode-why-your-outdoor-faucet-sprays-water-hose-bibb-vacuum-breaker-explained",
		"/blog/why-your-outdoor-faucet-sprays-water",
	],
];

const retiredTopics = ["/blog/topic/product-engineering", "/blog/topic/product"];

/** Most specific first: the first match wins. */
const redirects: readonly Redirect[] = [
	{
		source: "/projects/plumbing-code-playbook",
		destination: "/books/plumbing-code-playbook",
		descendants: true,
	},
	{ source: "/projects", destination: "/", descendants: true },
	{ source: "/portfolio", destination: "/", descendants: true },
	{ source: "/work", destination: "/", descendants: true },
	...retiredDevPosts.map((source) => ({ source, destination: "/blog" })),
	...retiredBlogPosts.map(([source, destination]) => ({ source, destination })),
	...retiredTopics.map((source) => ({ source, destination: "/blog" })),
	// No topic index exists; the writing index lists every topic.
	{ source: "/blog/topic", destination: "/blog" },
	{ source: "/book", destination: "/books" },
	{ source: "/rss.xml", destination: "/feed.xml" },
	{ source: "/feed", destination: "/feed.xml" },
	{ source: "/rss", destination: "/feed.xml" },
];

/** Canonical host. The apex is also redirected by a Cloudflare rule before it gets here. */
const CANONICAL_HOST = "www.byronwade.com";
const APEX_HOST = "byronwade.com";

function matches(redirect: Redirect, pathname: string): boolean {
	return (
		pathname === redirect.source ||
		(redirect.descendants === true && pathname.startsWith(`${redirect.source}/`))
	);
}

const TRAILING_SLASHES = /\/+$/;
// `//host` in a Location header is another origin, so a redirect never starts with two slashes.
const LEADING_SLASHES = /^\/{2,}/;

/**
 * Where a request should be permanently redirected, or null to serve it. Covers
 * the apex host, trailing slashes (`/blog/` → `/blog`) and the retired paths above.
 */
export function resolveRedirect(url: URL): string | null {
	if (url.hostname === APEX_HOST) {
		return `https://${CANONICAL_HOST}${url.pathname}${url.search}`;
	}
	let pathname = url.pathname.replace(LEADING_SLASHES, "/");
	if (pathname.length > 1 && pathname.endsWith("/")) {
		pathname = pathname.replace(TRAILING_SLASHES, "") || "/";
	}
	const target = redirects.find((redirect) => matches(redirect, pathname));
	if (target) {
		return `${target.destination}${url.search}`;
	}
	return pathname === url.pathname ? null : `${pathname}${url.search}`;
}
