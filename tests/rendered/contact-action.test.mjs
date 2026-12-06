import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

// DESIGN.md "Contact action": every way into a conversation with Byron says
// "Start a conversation" and ends in the 16px ArrowRight, so one action has one
// look on home, every case study and the résumé.
const ACTION = />Start a conversation(<svg[^>]*>)?(<path[^>]*>)?/g;
const ARROW_RIGHT_PATH = 'd="M216,128l-72,72V56Z"';
const APP = new URL("../../.next/server/app/", import.meta.url);

test("every contact action ends in the ArrowRight", async () => {
	const studies = (await readdir(new URL("projects/", APP)))
		.filter((name) => name.endsWith(".html"))
		.map((name) => `projects/${name}`);
	const pages = ["index.html", "resume.html", ...studies];
	assert.ok(studies.length > 0, "case studies are prerendered");
	const found = await Promise.all(
		pages.map(async (page) => {
			const html = await readFile(new URL(page, APP), "utf8");
			return [...html.matchAll(ACTION)].map((match) => ({
				page,
				arrow: Boolean(match[1]?.includes("size-4") && match[2]?.includes(ARROW_RIGHT_PATH)),
			}));
		})
	);
	const actions = found.flat();
	assert.ok(actions.length >= pages.length, "each page offers the action");
	assert.deepEqual(
		actions.filter((action) => !action.arrow).map((action) => action.page),
		[]
	);
});
