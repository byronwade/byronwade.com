import assert from "node:assert/strict";
import { test } from "node:test";
import { withProductionServer } from "../../scripts/production-session.mjs";
import { withBrowser } from "../fixtures/browser.mjs";

const PRINTED_LINKS = /^Site: \S+ · Source: github\.com\/\S+$/;

// A printed company link reads "Thorbis (thorbis.com)", never "Thorbis(thorbis.com)".
const PRINTED_COMPANY = /^\S.* \([a-z0-9.-]+\.[a-z]+\)$/;

const PAGES = [
	{ path: "/resume", controls: ["Download PDF"], companies: PRINTED_COMPANY },
	{ path: "/blog/building-thorbis", controls: ["Share this post", "Back to writing"] },
	// The case study's buttons give way to where they go: paper has no buttons.
	{
		path: "/projects/fakebase",
		controls: ["Continue", "Visit site", "Source"],
		printedLinks: PRINTED_LINKS,
	},
];

test("posts and case studies print in the light theme, without their screen controls", {
	timeout: 120_000,
}, async (context) => {
	const results = await withProductionServer((origin) =>
		withBrowser(context, { timeout: 15_000, protocolTimeout: 15_000 }, (browser) => {
			const printOne = async ({ path, controls, printedLinks, companies }) => {
				const page = await browser.newPage();
				page.setDefaultTimeout(10_000);
				await page.setViewport({ width: 816, height: 1056 });
				await page.evaluateOnNewDocument(() => localStorage.setItem("theme", "dark"));
				assert.ok((await page.goto(`${origin}${path}`, { waitUntil: "load" })).ok());
				await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
				await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
				await page.emulateMediaType("print");
				const printed = await page.evaluate((labels) => {
					const visible = (label) =>
						[...document.querySelectorAll("main *")].some(
							(el) =>
								el.childElementCount === 0 &&
								el.textContent.trim() === label &&
								el.getClientRects().length > 0
						);
					const links = document.querySelector("main [data-print-links]");
					// The link's own words, minus the screen-reader note, as paper reads them.
					const hosts = [...document.querySelectorAll("main [data-print-host]")].map((host) =>
						host.closest("a").textContent.replace(" (opens in a new tab)", "")
					);
					return {
						dark: document.documentElement.classList.contains("dark"),
						shown: labels.filter(visible),
						links: links && links.getClientRects().length > 0 ? links.textContent : null,
						hosts,
					};
				}, controls);
				await page.emulateMediaType(null);
				await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
				const restored = await page.evaluate(() =>
					document.documentElement.classList.contains("dark")
				);
				await page.close();
				return { path, printedLinks, companies, ...printed, restored };
			};
			return Promise.all(PAGES.map(printOne));
		})
	);

	for (const { path, dark, shown, restored, links, printedLinks, hosts, companies } of results) {
		if (companies) {
			assert.ok(hosts.length > 0, `${path} should print its company hosts`);
			for (const host of hosts) {
				assert.match(host, companies, `${path}: ${JSON.stringify(host)}`);
			}
		}
		if (printedLinks) {
			assert.match(links ?? "", printedLinks, `${path} should print where its buttons go`);
		}
		assert.equal(dark, false, `${path} should print with the light tokens`);
		assert.deepEqual(shown, [], `${path} should leave its screen controls off paper`);
		assert.equal(restored, true, `${path} should return to the dark theme after printing`);
	}
});
