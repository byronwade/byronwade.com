import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const HOME_HEADING = /<h1[^>]*id="title"[^>]*>\s*Leaks/;
const LEAKS = /Leaks &amp; Logic/;
const CHANNEL = /https:\/\/www\.youtube\.com\/@LeaksAndLogic/;
const PLAYLIST = /playlist\?list=PLKemtKJnHNoQ/;
const EMBED_IFRAME = /<iframe\b/;
const HTTP_URL = /https?:\/\/[^\s"'`<>\\]+/g;
const BOOKS = /Plumbing Code Playbook/;
const NOTES = /Field notes/;
const NAVIGATION = /<nav[^>]*aria-label="Primary"/;
const INTER_PRELOAD =
	/<link(?=[^>]*rel="preload")(?=[^>]*as="font")(?=[^>]*href="\/channel\/inter\.woff2")[^>]*>/;

test("live homepage content and navigation are present in the channel document", async () => {
	const html = await readFile(new URL("../../public/channel/index.html", import.meta.url), "utf8");
	assert.match(html, HOME_HEADING);
	assert.match(html, LEAKS);
	assert.match(html, CHANNEL);
	assert.match(html, PLAYLIST);
	assert.doesNotMatch(html, EMBED_IFRAME);
	assert.equal(
		[...html.matchAll(HTTP_URL)].some((match) => {
			try {
				const host = new URL(match[0]).hostname;
				return host === "facebook.com" || host.endsWith(".facebook.com");
			} catch {
				return false;
			}
		}),
		false
	);
	assert.match(html, BOOKS);
	assert.match(html, NOTES);
	assert.match(html, NAVIGATION);
	assert.match(
		html,
		INTER_PRELOAD,
		"the Latin core subset of the pinned font must preload without a generated manifest"
	);
});
