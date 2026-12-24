import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

// DESIGN.md "Contact action": résumé and the unused React home still say
// "Start a conversation" and end in the 16px ArrowRight.
const ACTION = />Start a conversation(<svg[^>]*>)?(<path[^>]*>)?/g;
const ARROW_RIGHT_PATH = 'd="M216,128l-72,72V56Z"';
const APP = new URL("../../.next/server/app/", import.meta.url);

test("the résumé contact action ends in the ArrowRight", async () => {
	const html = await readFile(new URL("resume.html", APP), "utf8");
	const actions = [...html.matchAll(ACTION)].map((match) => ({
		arrow: Boolean(match[1]?.includes("size-4") && match[2]?.includes(ARROW_RIGHT_PATH)),
	}));
	assert.ok(actions.length >= 1, "the résumé offers the action");
	assert.deepEqual(
		actions.filter((action) => !action.arrow),
		[]
	);
});
