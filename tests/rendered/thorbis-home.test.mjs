import assert from "node:assert/strict";
import { test } from "node:test";
import { withProductionServer } from "../../scripts/production-session.mjs";
import { withBrowser } from "../fixtures/browser.mjs";

const PRIMARY = 'nav[aria-label="Primary"] a[href="/videos"]';
const LEAKS_TITLE = /Leaks/;

test("videos page offers navigation and a title in both themes", {
	timeout: 120_000,
}, async (context) => {
	await withProductionServer((url) =>
		withBrowser(context, { timeout: 15_000, protocolTimeout: 15_000 }, async (browser) => {
			const page = await browser.newPage();
			page.setDefaultTimeout(10_000);
			page.setDefaultNavigationTimeout(20_000);
			const errors = [];
			page.on("pageerror", (error) => errors.push(error.message));
			const cases = [1440, 768, 390, 320].flatMap((width) =>
				["light", "dark"].map((theme) => ({ width, theme }))
			);
			await cases.reduce(async (previous, { width, theme }) => {
				await previous;
				await context.test(`${width}px ${theme}`, async () => {
					await page.setViewport({ width, height: 1000 });
					await page.evaluateOnNewDocument((value) => localStorage.setItem("theme", value), theme);
					await page.goto(`${url}/videos`, { waitUntil: "networkidle2" });
					await page.evaluate(() => document.fonts.ready);
					const geometry = await page.evaluate((selector) => {
						const link = document.querySelector(selector);
						const title = document.querySelector("main h1");
						return {
							primaryVisible: Boolean(link && link.getClientRects().length > 0),
							title: title?.textContent.trim() ?? "",
							overflow:
								document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
						};
					}, PRIMARY);
					assert.equal(geometry.primaryVisible, width >= 768);
					assert.match(geometry.title, LEAKS_TITLE);
					assert.equal(geometry.overflow, false);
					assert.equal(
						await page.evaluate(() => document.documentElement.classList.contains("dark")),
						theme === "dark"
					);
				});
			}, Promise.resolve());
			assert.deepEqual(errors, []);
		})
	);
});
