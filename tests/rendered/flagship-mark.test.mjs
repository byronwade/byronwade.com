import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

// A flagship project carries the same Sparkle mark wherever a project list
// names it: the /projects index and home's Selected work.
const APP = new URL("../../.next/server/app/", import.meta.url);
const CONTENT = new URL("../../content/projects/", import.meta.url);
const FLAGSHIP = /^flagship:\s*true\s*$/m;
const PAGES = ["index.html", "projects.html"];

test("every listed flagship carries the flagship mark", async () => {
	const names = (await readdir(CONTENT)).filter((name) => name.endsWith(".md"));
	const sources = await Promise.all(
		names.map(async (name) => [name.slice(0, -3), await readFile(new URL(name, CONTENT), "utf8")])
	);
	const flagships = sources.filter(([, source]) => FLAGSHIP.test(source)).map(([slug]) => slug);
	assert.ok(flagships.length > 0, "a flagship project exists");
	const rows = await Promise.all(
		PAGES.map(async (page) => {
			const html = await readFile(new URL(page, APP), "utf8");
			return flagships.map((slug) => {
				const links = [
					...html.matchAll(new RegExp(`<a[^>]*href="/projects/${slug}"[^>]*>(.*?)</a>`, "gs")),
				];
				return {
					page,
					slug,
					listed: links.length > 0,
					marked:
						links.length > 0 && links.every((link) => link[1].includes('aria-label="Flagship"')),
				};
			});
		})
	);
	const listed = rows.flat().filter((row) => row.listed);
	assert.equal(listed.length, PAGES.length * flagships.length, JSON.stringify(rows));
	assert.deepEqual(
		listed.filter((row) => !row.marked),
		[]
	);
});
