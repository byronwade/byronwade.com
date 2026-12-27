const SETUP_MESSAGE =
	"Set the CRON_SECRET Worker secret. Optional: YOUTUBE_API_KEY for Data API v3. GITHUB_SYNC_TOKEN is required to commit catalog updates to main.";

const encoder = new TextEncoder();

async function digest(value: string): Promise<Uint8Array> {
	return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

/** Compares fixed-length digests so the time taken says nothing about the secret. */
async function sameSecret(given: string, expected: string): Promise<boolean> {
	const [a, b] = await Promise.all([digest(given), digest(expected)]);
	// Every byte is visited, so the loop never exits at the first mismatch.
	let mismatches = 0;
	for (let index = 0; index < a.length; index++) {
		mismatches += a[index] === b[index] ? 0 : 1;
	}
	return mismatches === 0;
}

export function cronJson(body: unknown, status: number): Response {
	return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * The cron endpoint's gate: 503 until `CRON_SECRET` is configured, 401 unless the
 * request carries `Authorization: Bearer <CRON_SECRET>`, otherwise null (proceed).
 */
export async function rejectCronRequest(
	request: Request,
	secret: string | undefined
): Promise<Response | null> {
	const expected = secret?.trim();
	if (!expected) {
		return cronJson({ error: SETUP_MESSAGE }, 503);
	}
	const header = request.headers.get("authorization") ?? "";
	if (!(await sameSecret(header, `Bearer ${expected}`))) {
		return cronJson({ error: "Unauthorized" }, 401);
	}
	return null;
}
