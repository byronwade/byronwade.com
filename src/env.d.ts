/**
 * Worker secrets. `wrangler types` only sees bindings declared in wrangler.jsonc,
 * so secrets set with `wrangler secret put` are declared here. Every one is
 * optional: the code that reads it answers sensibly when it is missing.
 */
interface WorkerSecrets {
	/** Bearer token for GET /api/cron/sync-youtube. */
	CRON_SECRET?: string;
	GITHUB_SYNC_BRANCH?: string;
	GITHUB_SYNC_OWNER?: string;
	GITHUB_SYNC_REPO?: string;
	/** Lets the YouTube sync commit catalog changes to main. */
	GITHUB_SYNC_TOKEN?: string;
	/** Resend key for the contact form; read through process.env. */
	RESEND_API_KEY?: string;
	/** YouTube Data API v3; without it the sync reads public pages and feeds. */
	YOUTUBE_API_KEY?: string;
}

declare namespace Cloudflare {
	interface Env extends WorkerSecrets {}
}

interface Env extends WorkerSecrets {}
