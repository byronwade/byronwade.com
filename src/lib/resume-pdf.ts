/** Filename shared by the PDF route, the in-page save and the generated file in public/. */
export const RESUME_PDF_FILENAME = "byron-wade-resume.pdf";

/**
 * A primary click should save the file in the page, so a failed response can be
 * explained there. Modified and non-primary clicks keep the browser's own
 * navigation (new tab, download manager).
 */
export function shouldHandleResumeDownload(event: {
	button: number;
	metaKey: boolean;
	ctrlKey: boolean;
	shiftKey: boolean;
	altKey: boolean;
}): boolean {
	return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/** True only for a successful PDF body. An error page or JSON must not be saved as a PDF. */
export function isResumePdfResponse(status: number, contentType: string | null): boolean {
	if (status < 200 || status >= 300) {
		return false;
	}
	const mediaType = (contentType ?? "").split(";", 1)[0]?.trim().toLowerCase();
	return mediaType === "application/pdf";
}

// The route serves a prebuilt file, so this only bounds a stalled network.
const RESUME_PDF_TIMEOUT_MS = 20_000;

/**
 * The PDF body, or null when the route fails, the network fails, no complete
 * PDF arrives in time, or the caller's `signal` aborts (the visitor left the
 * page). The timeout covers the body too, so a stalled stream ends.
 */
export async function fetchResumePdf({
	timeoutMs = RESUME_PDF_TIMEOUT_MS,
	signal,
}: {
	timeoutMs?: number;
	signal?: AbortSignal;
} = {}): Promise<Blob | null> {
	const timeout = AbortSignal.timeout(timeoutMs);
	try {
		const response = await fetch("/api/resume-pdf", {
			signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
		});
		if (!isResumePdfResponse(response.status, response.headers.get("content-type"))) {
			return null;
		}
		return await response.blob();
	} catch {
		return null;
	}
}
