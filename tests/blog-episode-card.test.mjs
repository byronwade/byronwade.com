import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const APP = new URL("../.next/server/app/blog/", import.meta.url);
const built = existsSync(new URL("why-frozen-pipes-burst-where-theres-no-ice.html", APP));

test("a Field Note written from an episode links its video card before the prose", {
	skip: !built && "run next build first",
}, async () => {
	const html = await readFile(
		new URL("why-frozen-pipes-burst-where-theres-no-ice.html", APP),
		"utf8"
	);
	const card = html.indexOf("data-post-episode");
	assert.ok(card > -1, "episode card renders");
	assert.ok(card < html.indexOf("<article"), "card sits above the article");
	assert.ok(html.slice(card, card + 2000).includes('href="/videos/6vpSebms0B0"'));
	const plain = await readFile(new URL("scaling-plumbing-business.html", APP), "utf8");
	assert.equal(plain.includes("data-post-episode"), false);
});
