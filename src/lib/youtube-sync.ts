/**
 * The YouTube sync as the Worker runs it, from the cron trigger and from
 * `GET /api/cron/sync-youtube`. A Worker has no checkout to write to, so it
 * starts from the catalog, homepage, and episode notes it was built with and
 * commits any change to GitHub; the push then redeploys the site.
 */

import catalog from "../../content/youtube/videos.json" with { type: "json" };
import homepage from "../../public/channel/index.html?raw";
import { runCron } from "./youtube-sync-core.mjs";

const episodeSources = new Map(
	Object.entries(
		import.meta.glob<string>("../../content/blog/episode-*.md", {
			eager: true,
			import: "default",
			query: "?raw",
		})
	).map(([path, source]) => [path.slice(path.lastIndexOf("/") + 1), source])
);

export interface YoutubeSyncEnv {
	GITHUB_SYNC_BRANCH?: string;
	GITHUB_SYNC_OWNER?: string;
	GITHUB_SYNC_REPO?: string;
	GITHUB_SYNC_TOKEN?: string;
	YOUTUBE_API_KEY?: string;
}

export interface YoutubeSyncResult {
	added: string[];
	committed: boolean;
	persist: string | null;
	removed: string[];
	source: string;
	total: number;
}

export function runYoutubeSync(env: YoutubeSyncEnv): Promise<YoutubeSyncResult> {
	return runCron({
		existing: structuredClone(catalog),
		homepage,
		episodeSources,
		env: { ...env },
	});
}
