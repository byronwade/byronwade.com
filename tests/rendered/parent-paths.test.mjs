import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

// A folder of pages that is not a page itself sends a trimmed URL to its list.
const PARENTS = {
	"/blog/topic": "/blog",
	"/portfolio/figma": "/portfolio",
};

test("trimming a topic or design-file URL lands on its list, not a 404", async () => {
	const manifest = await readFile(
		new URL("../../.next/routes-manifest.json", import.meta.url),
		"utf8"
	).catch(() => assert.fail("Run npm run build before checking redirects"));
	const { redirects } = JSON.parse(manifest);
	for (const [source, destination] of Object.entries(PARENTS)) {
		const redirect = redirects.find((entry) => entry.source === source);
		assert.ok(redirect, `${source} has no redirect`);
		assert.equal(redirect.destination, destination);
		// Temporary: a real index page may take the path later.
		assert.equal(redirect.statusCode, 307);
	}
});
