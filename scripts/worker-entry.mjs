import worker from "../worker.js";

export * from "../worker.js";

const trailingSlash = /\/+$/;
export default {
	async fetch(request, env, ctx) {
		const url = new URL(request.url);
		if (url.hostname === "byronwade.com") {
			url.hostname = "www.byronwade.com";
			return Response.redirect(url, 308);
		}
		const path = url.pathname.replace(trailingSlash, "") || "/";
		if (path === "/book" || path === "/videos") {
			return Response.redirect(`${url.origin}/#${path.slice(1)}`, 302);
		}
		let response;
		if (path === "/" && ["GET", "HEAD"].includes(request.method)) {
			// HTML also makes Next client navigations fall back to a full document load.
			response = await env.ASSETS.fetch(new URL("/channel/", url), { method: request.method });
			response = new Response(response.body, response);
			response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
			response.headers.set("X-Content-Type-Options", "nosniff");
			response.headers.set(
				"Content-Security-Policy",
				"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; frame-src https://www.youtube-nocookie.com; img-src 'self' https://i.ytimg.com"
			);
		} else {
			response = await worker.fetch(request, env, ctx);
		}
		if (!url.hostname.endsWith(".workers.dev")) {
			return response;
		}
		const preview = new Response(response.body, response);
		preview.headers.set("X-Robots-Tag", "noindex");
		return preview;
	},
};
