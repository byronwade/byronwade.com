import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

// Headings never skip a level going down (h1 then h3), so a screen reader's
// heading list reads as an outline. Checked on every prerendered page.
const APP = new URL("../../.next/server/app/", import.meta.url);
const HEADING = /<h([1-6])\b/g;

test("no prerendered page skips a heading level", async () => {
	const pages = (await readdir(APP, { recursive: true })).filter((name) => name.endsWith(".html"));
	assert.ok(pages.length > 10, "pages are prerendered; run npm run build first");
	const skips = await Promise.all(
		pages.map(async (page) => {
			const html = await readFile(new URL(page, APP), "utf8");
			const levels = [...html.matchAll(HEADING)].map((match) => Number(match[1]));
			const skip = levels.findIndex((level, index) => index > 0 && level > levels[index - 1] + 1);
			return skip === -1 ? null : `${page}: h${levels[skip - 1]} then h${levels[skip]}`;
		})
	);
	assert.deepEqual(skips.filter(Boolean), []);
});
