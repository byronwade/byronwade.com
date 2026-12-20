import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const execFileAsync = promisify(execFile);
const SETUP_MESSAGE =
	"Set CRON_SECRET on the Vercel project. Optional: YOUTUBE_API_KEY for Data API v3, GITHUB_SYNC_TOKEN to commit catalog updates to main, or VERCEL_DEPLOY_HOOK_URL to trigger a rebuild without GitHub.";

function unauthorized() {
	return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET(request: Request) {
	const secret = process.env.CRON_SECRET?.trim();
	if (!secret) {
		return NextResponse.json({ error: SETUP_MESSAGE }, { status: 503 });
	}
	const header = request.headers.get("authorization");
	if (header !== `Bearer ${secret}`) {
		return unauthorized();
	}

	try {
		const { stdout } = await execFileAsync(
			process.execPath,
			[join(process.cwd(), "scripts/sync-youtube.mjs"), "--cron"],
			{
				cwd: process.cwd(),
				env: process.env,
				maxBuffer: 1024 * 1024,
				timeout: 50_000,
			}
		);
		return NextResponse.json(JSON.parse(stdout) as Record<string, unknown>);
	} catch (error) {
		const detail = error instanceof Error ? error.message : "YouTube sync failed";
		return NextResponse.json({ error: detail }, { status: 502 });
	}
}
