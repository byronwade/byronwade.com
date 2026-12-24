import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const APP = new URL("../../.next/server/app/", import.meta.url);
const BOOKS = [
	{ slug: "plumbing-code-playbook", title: "Plumbing Code Playbook" },
	{ slug: "the-trust-sale", title: "The Trust Sale" },
];

test("both upcoming books are listed on the books index", async () => {
	const html = await readFile(new URL("books.html", APP), "utf8");
	for (const book of BOOKS) {
		assert.equal(html.includes(`href="/books/${book.slug}"`), true, book.slug);
		assert.equal(html.includes(book.title), true, book.title);
	}
});
