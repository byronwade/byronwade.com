import { NextResponse } from "next/server";
import { RESUME_PDF_FILENAME } from "@/lib/resume-pdf";
import { siteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Browsers keep a downloaded PDF for an hour. */
const BROWSER_CACHE_CONTROL = "public, max-age=3600";
/**
 * Vercel's CDN serves a PDF for a day, then refreshes it in the background and keeps
 * the last good copy if a print fails, so visitors rarely wait for the browser launch.
 * Each deployment starts with an empty cache, so a resume change is never hidden.
 */
const CDN_CACHE_CONTROL =
	"public, max-age=86400, stale-while-revalidate=31536000, stale-if-error=31536000";

/**
 * Hosts this site is served from. On Cloudflare the browser prints the origin the
 * visitor asked, but only one of these, so a caller cannot point it elsewhere.
 */
const PRINTABLE_HOSTS = new Set([
	"www.byronwade.com",
	"byronwade.com",
	"byronwade-com.bcw1995.workers.dev",
]);

/**
 * Cloudflare builds use the Workers Browser Rendering binding; everywhere else a
 * serverless Chromium is launched. DEPLOY_TARGET is inlined at build time, so each
 * build carries only its own branch (the Chromium binary never enters the Worker).
 */
async function openBrowser() {
	if (process.env.DEPLOY_TARGET === "cloudflare") {
		const { getCloudflareContext } = await import("@opennextjs/cloudflare");
		const { default: cloudflarePuppeteer } = await import("@cloudflare/puppeteer");
		const { env } = getCloudflareContext();
		const browser = await cloudflarePuppeteer.launch(
			(env as unknown as { BROWSER: import("@cloudflare/puppeteer").BrowserWorker }).BROWSER
		);
		return browser;
	}
	const { default: chromium } = await import("@sparticuz/chromium");
	const { default: puppeteer } = await import("puppeteer-core");
	const browser = await puppeteer.launch({
		args: chromium.args,
		headless: true,
		executablePath: await chromium.executablePath(),
		defaultViewport: { width: 1200, height: 1600 },
	});
	return browser;
}

/** The origin whose /resume is printed. Never an arbitrary request host. */
function printOrigin(request?: Request): string {
	if (process.env.DEPLOY_TARGET === "cloudflare" && request) {
		const url = new URL(request.url);
		if (
			PRINTABLE_HOSTS.has(url.hostname) ||
			url.hostname.endsWith("-byronwade-com.bcw1995.workers.dev")
		) {
			return url.origin;
		}
	}
	return process.env.NODE_ENV === "production"
		? siteUrl
		: `http://localhost:${process.env.PORT ?? "3000"}`;
}

export async function GET(request?: Request) {
	let browser: Awaited<ReturnType<typeof openBrowser>> | undefined;
	try {
		browser = await openBrowser();
		const page = await browser.newPage();

		const response = await page.goto(`${printOrigin(request)}/resume`, {
			waitUntil: "networkidle0",
			timeout: 30_000,
		});
		// Navigation can resolve on HTTP errors. Never print and cache an error page.
		if (!response?.ok()) {
			throw new Error("Resume page failed to load");
		}

		// The record is server-rendered; the email line is decoded after hydration
		// (docs/SPAM_PROTECTION.md), so wait for it rather than for an arbitrary delay.
		// A page without it (hydration failure, or an older deployment) still prints.
		const hasEmail = await page.waitForSelector("[data-resume-email]", { timeout: 10_000 }).then(
			() => true,
			() => {
				console.warn("Resume PDF: email line did not appear; printing without it");
				return false;
			}
		);

		// page.pdf() renders print media, so the page's own print:* rules hide the
		// site chrome and controls. Browser printing gets the same document.
		const pdf = await page.pdf({
			format: "A4",
			printBackground: true,
			margin: {
				top: "0.5in",
				right: "0.5in",
				bottom: "0.5in",
				left: "0.5in",
			},
			preferCSSPageSize: false,
		});

		// A print without the email line still goes to this visitor, but is not stored.
		const cacheHeaders: Record<string, string> = hasEmail
			? { "Cache-Control": BROWSER_CACHE_CONTROL, "CDN-Cache-Control": CDN_CACHE_CONTROL }
			: { "Cache-Control": "no-store" };
		return new NextResponse(new Uint8Array(pdf).buffer, {
			headers: {
				"Content-Type": "application/pdf",
				"Content-Disposition": `attachment; filename="${RESUME_PDF_FILENAME}"`,
				...cacheHeaders,
			},
		});
	} catch (error) {
		console.error("PDF generation error:", error);
		return NextResponse.json(
			{ error: "Failed to generate PDF" },
			{ status: 500, headers: { "Cache-Control": "no-store" } }
		);
	} finally {
		// Ensure browser is always closed to avoid leaks
		if (browser) {
			try {
				await browser.close();
			} catch (closeError) {
				console.error("Error closing browser:", closeError);
			}
		}
	}
}
