import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { withProductionServer } from "../../scripts/production-session.mjs";
import { withBrowser } from "../fixtures/browser.mjs";

const DESCRIPTION = /<meta name="description" content="([^"]*)"/;
const JSON_LD_OPEN = 'type="application/ld+json"';
const PRINT_HIDDEN_SECTION = /<(section|div|footer) class="[^"]*\bprint:hidden\b[^"]*"/g;
const SECTION_TAG = /<(\/?)(section|div|footer)\b/g;
const PRINT_HIDDEN_FOOTER = /<footer class="[^"]*\bprint:hidden\b/;
const OVERSTATED = /multi-million/i;
const MAIN = `id="main-content"`;
const CERT_YEAR = /tabular-nums">(\d{4})/g;

async function readResume() {
	const file = new URL("../../.next/server/app/resume.html", import.meta.url);
	try {
		return await readFile(file, "utf8");
	} catch {
		assert.fail("Run npm run build first; /resume should be prerendered to resume.html");
	}
}

/** Parsed JSON-LD blocks, located by attribute rather than by matching tags. */
function jsonLdBlocks(html) {
	const blocks = [];
	for (let at = html.indexOf(JSON_LD_OPEN); at !== -1; at = html.indexOf(JSON_LD_OPEN, at + 1)) {
		const start = html.indexOf(">", at) + 1;
		blocks.push(JSON.parse(html.slice(start, html.indexOf("</script", start))));
	}
	return blocks;
}

/** True when some print:hidden section/div/footer is still open where `marker` appears. */
function isInsidePrintHidden(html, marker) {
	const at = html.indexOf(marker);
	assert.ok(at > 0, `${marker} should be on the page`);
	// Page content only: the site header is print-hidden as a whole.
	const before = html.slice(html.indexOf(MAIN), at);
	return [...before.matchAll(PRINT_HIDDEN_SECTION)].some((open) => {
		const tag = open[1];
		const between = before.slice(open.index + open[0].length);
		// Walk same-name tags in order; the element is closed once depth returns to zero.
		let depth = 1;
		for (const [, closing, name] of between.matchAll(SECTION_TAG)) {
			if (name !== tag) {
				continue;
			}
			depth += closing ? -1 : 1;
			if (depth === 0) {
				return false;
			}
		}
		return true;
	});
}

test("the resume record is in the prerendered HTML, without the real contact details", async () => {
	const html = await readResume();

	for (const text of [
		"Experience",
		"Garrison Septic &amp; Plumbing",
		"ServiceWise Electric &amp; Plumbing",
		"Sep 2024",
		"Licenses and certifications",
		"Master Plumber License (GA)",
	]) {
		assert.ok(html.includes(text), `prerendered /resume should include ${text}`);
	}

	for (const removed of ["Lanier Plumbing", "Founder &amp; CEO", "Jun 2025"]) {
		assert.ok(!html.includes(removed), `prerendered /resume must not include ${removed}`);
	}

	// Decoded only in the browser after mount (docs/SPAM_PROTECTION.md).
	for (const secret of ["byron@byronwade.com", "8312958460", "295-8460"]) {
		assert.ok(!html.includes(secret), `prerendered /resume must not contain ${secret}`);
	}

	const person = jsonLdBlocks(html)
		// The site-wide Person block comes first; the resume adds its credentials.
		.find((data) => data["@type"] === "Person" && data.hasCredential);
	assert.ok(person, "/resume should carry its Person JSON-LD");
	assert.equal(person.email, "contact@byronwade.com", "JSON-LD uses the published role address");
	assert.equal(person.telephone, "+1-8xx-xxx-xxxx", "JSON-LD uses the masked number");
	const employers = person.worksFor.map((org) => org.name);
	assert.equal(employers.includes("Lanier Plumbing Services, LLC"), false);
	assert.equal(employers.includes("Thorbis LLC"), false);
	assert.ok(employers.includes("ServiceWise Electric & Plumbing"));
});

test("licenses and certifications read newest first, like the experience list", async () => {
	const html = await readResume();
	const section = html.slice(html.indexOf(">Licenses and certifications<"));
	const years = [...section.slice(0, section.indexOf("</ul>")).matchAll(CERT_YEAR)].map(
		([, year]) => Number(year)
	);
	assert.ok(years.length > 1, "the section should list its credentials with years");
	assert.deepEqual(
		years,
		[...years].sort((a, b) => b - a),
		"credentials should be ordered by year, newest first"
	);
});

test("the resume description restates the page instead of overstating it", async () => {
	const html = await readResume();
	const description = html.match(DESCRIPTION)?.[1] ?? "";
	assert.ok(description.length > 0, "/resume should have a meta description");
	assert.ok(!OVERSTATED.test(description), `description overstates: ${description}`);
	assert.ok(description.includes("plumbing"), "description should name the current work");
});

test("printing the resume leaves out its controls and the site footer", async () => {
	const html = await readResume();

	for (const control of ["Download PDF", "Interested in working together?"]) {
		assert.ok(isInsidePrintHidden(html, control), `${control} should be hidden in print`);
	}
	assert.match(html, PRINT_HIDDEN_FOOTER, "site footer should be hidden in print");
	for (const record of [">Experience<", ">Licenses and certifications<"]) {
		assert.ok(!isInsidePrintHidden(html, record), `${record} must still print`);
	}
});

test("the revealed address and the resume header fit a 320px phone at 200% text", {
	timeout: 120_000,
}, async (context) => {
	const fit = await withProductionServer((origin) =>
		withBrowser(context, { timeout: 15_000, protocolTimeout: 15_000 }, async (browser) => {
			const page = await browser.newPage();
			page.setDefaultTimeout(10_000);
			await page.setViewport({ width: 320, height: 844, isMobile: true, hasTouch: true });
			assert.ok((await page.goto(`${origin}/resume`, { waitUntil: "load" })).ok());
			await page.evaluate(() => {
				document.documentElement.style.fontSize = "200%";
			});
			// The address is decoded after mount, so the general layout check can read too early.
			await page.waitForSelector("[data-resume-email]", { visible: true });
			return page.evaluate(async () => {
				await document.fonts.ready;
				const right = (selector) =>
					Math.round(document.querySelector(selector).getBoundingClientRect().right);
				return {
					rootFontSize: getComputedStyle(document.documentElement).fontSize,
					width: document.documentElement.clientWidth,
					scrollWidth: document.documentElement.scrollWidth,
					email: right("[data-resume-email]"),
					portrait: right('main img[alt="Byron Wade"]'),
				};
			});
		})
	);
	assert.equal(fit.rootFontSize, "32px", "Text is still enlarged");
	assert.ok(fit.scrollWidth <= fit.width, `/resume scrolls sideways: ${JSON.stringify(fit)}`);
	assert.ok(fit.email <= fit.width, `The address runs off screen: ${JSON.stringify(fit)}`);
	assert.ok(fit.portrait <= fit.width, `The portrait runs off screen: ${JSON.stringify(fit)}`);
});
