import { env } from "cloudflare:workers";
import { createFileRoute } from "@tanstack/react-router";
import { cronJson, rejectCronRequest } from "@/lib/cron-auth";
import { runYoutubeSync } from "@/lib/youtube-sync";

/**
 * Manual trigger for the YouTube sync the cron trigger runs twice a day
 * (wrangler.jsonc `triggers.crons`). Needs `Authorization: Bearer <CRON_SECRET>`.
 */
export const Route = createFileRoute("/api/cron/sync-youtube")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const rejected = await rejectCronRequest(request, env.CRON_SECRET);
				if (rejected) {
					return rejected;
				}
				try {
					return cronJson(await runYoutubeSync(env), 200);
				} catch (error) {
					console.error("YouTube sync failed", error);
					return cronJson({ error: "YouTube sync failed" }, 502);
				}
			},
		},
	},
});
