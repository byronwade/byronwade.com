import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const execFileAsync = promisify(execFile);
const SETUP_MESSAGE =
	"Set CRON_SECRET on the Vercel project. Optional: YOUTUBE_API_KEY for Data API v3. GITHUB_SYNC_TOKEN is required to commit catalog updates to main.";
const ANSWERED_STATUS = /\banswered (\d{3})\b/;

function unauthorized() {
	return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function execStderr(error: unknown): string {
	if (!error || typeof error !== "object" || !("stderr" in error)) {
		return "";
	}
	return typeof error.stderr === "string" ? error.stderr.trim() : "";
}

function httpStatusFromMessage(message: string): number | undefined {
	const matched = ANSWERED_STATUS.exec(message);
	if (!matched?.[1]) {
		return;
	}
	return Number(matched[1]);
}

function failureDetails(error: unknown): { message: string; status?: number } {
	const stderr = execStderr(error);
	const message = stderr || (error instanceof Error ? error.message : String(error));
	const status = httpStatusFromMessage(message);
	if (status === undefined) {
		return { message };
	}
	return { message, status };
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
		const { stdout, stderr } = await execFileAsync(
			process.execPath,
			[join(process.cwd(), "scripts/sync-youtube.mjs"), "--cron"],
			{
				cwd: process.cwd(),
				env: process.env,
				maxBuffer: 1024 * 1024,
				timeout: 50_000,
			}
		);
		const warnings = stderr.trim();
		if (warnings) {
			console.warn("YouTube sync warnings:", warnings);
		}
		return NextResponse.json(JSON.parse(stdout) as Record<string, unknown>);
	} catch (error) {
		console.error("YouTube sync failed", failureDetails(error));
		return NextResponse.json({ error: "YouTube sync failed" }, { status: 502 });
	}
}
