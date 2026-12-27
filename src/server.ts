import handler from "@tanstack/react-start/server-entry";
import { resolveRedirect } from "@/lib/redirects";
import { runYoutubeSync } from "@/lib/youtube-sync";
import channelHome from "../public/channel/index.html?raw";

/**
 * The one Worker behind www.byronwade.com. Static files in public/ and the
 * hashed client build are answered by Workers static assets before this runs
 * (their headers live in public/_headers); everything else comes here.
 */

const SECURITY_HEADERS: Record<string, string> = {
	"X-Content-Type-Options": "nosniff",
	"X-Frame-Options": "DENY",
	"X-XSS-Protection": "1; mode=block",
};

/**
 * HTML changes only with a deployment, but a cached page would reference hashed
 * scripts the next deployment removes, so browsers and Cloudflare revalidate it.
 */
const PAGE_CACHE_CONTROL = "public, max-age=0, must-revalidate";

/** The static channel page at `/` embeds YouTube and loads nothing else off-site. */
const HOME_HEADERS: Record<string, string> = {
	"Cache-Control": PAGE_CACHE_CONTROL,
	"Content-Security-Policy":
		"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; frame-src https://www.youtube-nocookie.com; img-src 'self' https://i.ytimg.com",
	"Content-Type": "text/html; charset=utf-8",
	"Referrer-Policy": "strict-origin-when-cross-origin",
};

function withSiteHeaders(response: Response): Response {
	const headers = new Headers(response.headers);
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
		headers.set(name, value);
	}
	headers.delete("X-Powered-By");
	const type = headers.get("Content-Type") ?? "";
	if (type.startsWith("text/html") && !headers.has("Cache-Control")) {
		headers.set("Cache-Control", PAGE_CACHE_CONTROL);
	}
	return new Response(response.body, {
		headers,
		status: response.status,
		statusText: response.statusText,
	});
}

function fetchSite(request: Request): Response | Promise<Response> {
	const url = new URL(request.url);
	const redirect = resolveRedirect(url);
	if (redirect) {
		return new Response(null, { status: 308, headers: { Location: redirect } });
	}
	// `/` is the Leaks & Logic channel page: static HTML kept current by
	// scripts/sync-youtube.mjs and bundled into the Worker at build time.
	if (url.pathname === "/" && (request.method === "GET" || request.method === "HEAD")) {
		return new Response(request.method === "HEAD" ? null : channelHome, { headers: HOME_HEADERS });
	}
	return handler.fetch(request);
}

export default {
	async fetch(request) {
		return withSiteHeaders(await fetchSite(request));
	},
	scheduled(controller, env, context) {
		context.waitUntil(
			runYoutubeSync(env).then(
				(result) => console.log("YouTube sync", controller.cron, JSON.stringify(result)),
				(error: unknown) => {
					console.error("YouTube sync failed", error);
					throw error;
				}
			)
		);
	},
} satisfies ExportedHandler<Env>;
