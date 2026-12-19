import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/lib/")) {
			return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const { BOOKS_STATUS, booksFaq, getBooks } = await import("../lib/books.ts");

test("both upcoming books are coming soon, with contact CTAs and no invented commerce", () => {
	const books = getBooks();
	assert.equal(books.length, 2);
	assert.deepEqual(
		books.map((book) => book.slug),
		["plumbing-code-playbook", "the-trust-sale"]
	);
	for (const book of books) {
		assert.equal(book.status, BOOKS_STATUS);
		assert.equal(book.ctaHref, "/contact");
		assert.equal("price" in book, false);
		assert.equal(book.statusNote.includes("No price"), true);
	}
	assert.equal(
		booksFaq.some((item) => item.answer.toLowerCase().includes("isbn")),
		true
	);
});
