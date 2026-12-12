import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

// A meta line's dot belongs to the fact after it. A fact with no text, such as
// `{date && <time />}` on an undated project (React keeps the ""), printed a
// lone dot after "Project". No prerendered page may carry an empty fact.
const EMPTY_FACT =
	/data-meta-fact="true"><span aria-hidden="true" class="[^"]*">·<\/span><\/(?:span|li)>/;
const APP = new URL("../../.next/server/app/", import.meta.url);

test("no meta line prints a dot without a fact", async () => {
	const pages = (await readdir(APP, { recursive: true })).filter((name) => name.endsWith(".html"));
	assert.ok(pages.length > 10, "pages are prerendered; run npm run build first");
	const htmls = await Promise.all(
		pages.map(async (page) => [page, await readFile(new URL(page, APP), "utf8")])
	);
	const withFacts = htmls.filter(([, html]) => html.includes("data-meta-fact"));
	assert.ok(withFacts.length > 0, "meta lines are prerendered");
	assert.deepEqual(
		htmls.filter(([, html]) => EMPTY_FACT.test(html)).map(([page]) => page),
		[]
	);
});
