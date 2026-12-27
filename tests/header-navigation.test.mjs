import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "vitest";
import { isActive, navItems } from "../src/components/layout/nav-config.ts";

test("header and footer share destinations, with descriptions for mobile navigation", () => {
	assert.deepEqual(
		navItems.map((item) => item.href),
		["/", "/videos", "/books", "/blog", "/resume", "/contact"]
	);
	assert.equal(new Set(navItems.map((item) => item.href)).size, navItems.length);
	for (const item of navItems) {
		assert.ok(item.label.trim());
		assert.ok(item.description.trim());
		assert.equal(isActive(item, item.href), true);
	}
});

test("navigation matches nested routes without matching unrelated prefixes", () => {
	for (const item of navItems) {
		assert.equal(isActive(item, `${item.href}/case-study`), item.href !== "/");
		assert.equal(isActive(item, `${item.href}-elsewhere`), false);
		assert.equal(isActive(item, "/contact"), item.href === "/contact");
	}
});

test("search popover covers the viewport so page fields cannot peek through", async () => {
	const source = await readFile(
		new URL("../src/components/layout/header-popover-content.tsx", import.meta.url),
		"utf8"
	);
	assert.equal(source.includes("data-header-search-scrim"), true);
	assert.equal(source.includes("fixed inset-0"), true);
	assert.equal(source.includes('html.style.overflow = "hidden"'), true);
});
