import assert from "node:assert/strict";
import { test } from "vitest";
import { parseVideoDescription } from "../src/lib/video-description.ts";

const SAMPLE = `Why does the pipe bend?

Chapters
0:00 Six leaks in one home
1:48 How a pipe wall changes

Sources
EPA manual https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=9100MH4V.txt
See https://example.com/a.

#PEX #plumbing`;

test("video descriptions drop listed chapters and hashtags, and link URLs", () => {
	const paragraphs = parseVideoDescription(SAMPLE, { hasChapters: true });
	assert.equal(paragraphs.length, 2);
	assert.deepEqual(paragraphs[0], [[{ text: "Why does the pipe bend?" }]]);
	const [title, manual, see] = paragraphs[1];
	assert.deepEqual(title, [{ text: "Sources" }]);
	assert.deepEqual(manual, [
		{ text: "EPA manual " },
		{
			href: "https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=9100MH4V.txt",
			text: "https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=9100MH4V.txt",
		},
	]);
	assert.deepEqual(see, [
		{ text: "See " },
		{ href: "https://example.com/a", text: "https://example.com/a" },
		{ text: "." },
	]);
});

test("timestamp lines stay when the video has no chapter list", () => {
	const paragraphs = parseVideoDescription("0:00 Intro\n1:00 Body", { hasChapters: false });
	assert.equal(paragraphs[0].length, 2);
});
