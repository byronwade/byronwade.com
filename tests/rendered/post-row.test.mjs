import assert from "node:assert/strict";
import { test } from "node:test";
import { withProductionServer } from "../../scripts/production-session.mjs";
import { withBrowser } from "../fixtures/browser.mjs";

// A post row's date and reading time share one line on phones, split by the
// same dot as a post's own meta line. From sm they stack in a column, so the
// dot hides. Checked on every writing index that lists posts.
const PAGES = ["/work", "/blog", "/blog/building-thorbis"];
const CASES = [
	{ width: 390, dot: true },
	{ width: 1280, dot: false },
];

test("post rows split date and reading time with a dot only on phones", {
	timeout: 180_000,
}, async (t) => {
	await withProductionServer((url) =>
		withBrowser(t, {}, async (browser) => {
			const page = await browser.newPage();
			for (const { width, dot } of CASES) {
				// biome-ignore lint/performance/noAwaitInLoops: one page, resized in turn
				await page.setViewport({
					width,
					height: 900,
					isMobile: width < 640,
					hasTouch: width < 640,
				});
				for (const path of PAGES) {
					// biome-ignore lint/performance/noAwaitInLoops: pages load in turn
					await page.goto(`${url}${path}`, { waitUntil: "networkidle0" });
					const rows = await page.$$eval("main a[href^='/blog/'] time", (times) =>
						times
							.filter((time) => time.closest("a").querySelector("h2, h3"))
							.map((time) => {
								const line = time.parentElement;
								const dotEl = line.querySelector("[data-post-meta-dot]");
								const shown = dotEl ? dotEl.getBoundingClientRect().width > 0 : false;
								const tops = [...line.children]
									.filter((child) => child.getBoundingClientRect().width > 0)
									.map((child) => Math.round(child.getBoundingClientRect().top));
								return {
									text: line.textContent,
									shown,
									hidden: dotEl?.getAttribute("aria-hidden"),
									lines: new Set(tops).size,
								};
							})
					);
					const detail = `${path} at ${width}px: ${JSON.stringify(rows.slice(0, 3))}`;
					assert.ok(rows.length > 0, `post rows found; ${detail}`);
					for (const row of rows) {
						assert.equal(row.shown, dot, detail);
						assert.equal(row.hidden, "true", detail);
						assert.equal(row.lines, dot ? 1 : 2, detail);
					}
				}
			}
		})
	);
});
