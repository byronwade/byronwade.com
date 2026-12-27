import { createFileRoute } from "@tanstack/react-router";
import { renderRobotsTxt } from "@/lib/robots";

export const Route = createFileRoute("/robots.txt")({
	server: {
		handlers: {
			GET: () =>
				new Response(renderRobotsTxt(), {
					headers: {
						"Cache-Control": "public, max-age=3600",
						"Content-Type": "text/plain; charset=utf-8",
					},
				}),
		},
	},
});
