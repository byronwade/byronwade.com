#!/usr/bin/env node
/**
 * Prints /resume to public/byron-wade-resume.pdf.
 *
 * The Worker serves the PDF as a static asset (GET /api/resume-pdf), so no
 * browser ships in the runtime. Rerun this whenever the resume record changes:
 *
 *   npm run build && npm run preview        # terminal 1
 *   npm run generate:resume-pdf             # terminal 2
 *
 * Options: first argument or RESUME_ORIGIN picks the origin (default
 * http://localhost:4173, the Vite preview). CHROME_PATH picks the browser;
 * otherwise the usual Chrome install path for this platform is used.
 */

import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = join(ROOT, "public", "byron-wade-resume.pdf");
const DEFAULT_ORIGIN = "http://localhost:4173";

const CHROME_PATHS = {
	darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
	linux: ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium"],
	win32: [
		"C:/Program Files/Google/Chrome/Application/chrome.exe",
		"C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
	],
};

function chromePath() {
	if (process.env.CHROME_PATH) {
		return process.env.CHROME_PATH;
	}
	const found = (CHROME_PATHS[process.platform] ?? []).find((path) => existsSync(path));
	if (!found) {
		throw new Error("No Chrome found. Set CHROME_PATH to a Chrome or Chromium binary.");
	}
	return found;
}

async function main() {
	const origin = process.argv[2] ?? process.env.RESUME_ORIGIN ?? DEFAULT_ORIGIN;
	const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true });
	try {
		const page = await browser.newPage();
		await page.setViewport({ width: 1200, height: 1600 });
		const response = await page.goto(new URL("/resume", origin).href, {
			waitUntil: "networkidle0",
			timeout: 30_000,
		});
		if (!response?.ok()) {
			throw new Error(`/resume answered ${response?.status() ?? "nothing"} at ${origin}`);
		}
		// The email line is decoded after hydration (docs/SPAM_PROTECTION.md). The stored
		// copy must carry it, so a page without it fails instead of printing.
		await page.waitForSelector("[data-resume-email]", { timeout: 10_000 });

		// page.pdf() renders print media, so the page's own print:* rules hide the site
		// chrome and controls. Browser printing gets the same document.
		const pdf = await page.pdf({
			format: "A4",
			printBackground: true,
			margin: { top: "0.5in", right: "0.5in", bottom: "0.5in", left: "0.5in" },
		});
		await writeFile(OUTPUT, pdf);
		console.log(`Wrote ${OUTPUT} (${pdf.length} bytes) from ${origin}/resume`);
	} finally {
		await browser.close();
	}
}

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
