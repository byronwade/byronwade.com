import assert from "node:assert/strict";
import { test } from "node:test";
import { withProductionServer } from "../../scripts/production-session.mjs";
import { withBrowser } from "../fixtures/browser.mjs";

// The home claim takes the full width on phones (the planet rides the eyebrow
// line), and shares its row with the planet from sm up. Exactly one planet shows.
const CASES = [
	{ width: 390, planetInTitle: false },
	{ width: 1280, planetInTitle: true },
];

test("the home claim keeps the full width on phones and one planet shows", {
	timeout: 120_000,
}, async (t) => {
	await withProductionServer((url) =>
		withBrowser(t, {}, async (browser) => {
			const page = await browser.newPage();
			for (const { width, planetInTitle } of CASES) {
				// biome-ignore lint/performance/noAwaitInLoops: one page, resized in turn
				await page.setViewport({
					width,
					height: 900,
					isMobile: width < 640,
					hasTouch: width < 640,
				});
				await page.goto(url, { waitUntil: "networkidle0" });
				const layout = await page.$eval("#home-title", (title) => {
					const claim = title.querySelector("span");
					const shown = [...document.querySelectorAll("main svg")].filter((svg) => {
						const box = svg.getBoundingClientRect();
						return svg.querySelector("ellipse") && box.width > 0 && box.height > 0;
					});
					return {
						lines: new Set([...claim.getClientRects()].map((line) => Math.round(line.top))).size,
						right: Math.max(...[...claim.getClientRects()].map((line) => line.right)),
						title: title.getBoundingClientRect().right,
						planets: shown.length,
						inTitle: shown.some((svg) => title.contains(svg)),
					};
				});
				const detail = `${width}px: ${JSON.stringify(layout)}`;
				assert.equal(layout.planets, 1, detail);
				assert.equal(layout.inTitle, planetInTitle, detail);
				if (!planetInTitle) {
					// Beside a planet column the claim took four lines at 390px.
					assert.ok(layout.lines <= 3, `claim fits three lines; ${detail}`);
					assert.ok(layout.right > layout.title - 80, `claim uses the width; ${detail}`);
				}
			}
		})
	);
});
