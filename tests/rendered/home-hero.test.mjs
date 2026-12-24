import assert from "node:assert/strict";
import { test } from "node:test";
import { withProductionServer } from "../../scripts/production-session.mjs";
import { withBrowser } from "../fixtures/browser.mjs";

const CASES = [{ width: 390 }, { width: 1280 }];
const LEAKS_TITLE = /Leaks/;

test("the channel title stays visible and the page does not overflow", {
	timeout: 120_000,
}, async (t) => {
	await withProductionServer((url) =>
		withBrowser(t, {}, async (browser) => {
			const page = await browser.newPage();
			for (const { width } of CASES) {
				// biome-ignore lint/performance/noAwaitInLoops: one page, resized in turn
				await page.setViewport({
					width,
					height: 900,
					isMobile: width < 640,
					hasTouch: width < 640,
				});
				await page.goto(url, { waitUntil: "networkidle0" });
				const layout = await page.$eval("#title", (title) => {
					const box = title.getBoundingClientRect();
					return {
						visible: box.width > 0 && box.height > 0,
						text: title.textContent.trim(),
						overflow:
							document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
					};
				});
				const detail = `${width}px: ${JSON.stringify(layout)}`;
				assert.equal(layout.visible, true, detail);
				assert.match(layout.text, LEAKS_TITLE, detail);
				assert.equal(layout.overflow, false, detail);
			}
		})
	);
});
