import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "vitest";

const { BOOKS_STATUS, booksFaq, getBooks } = await import("../src/lib/books.ts");

test("both upcoming books are coming soon, with contact CTAs and no invented commerce", () => {
	const books = getBooks();
	assert.equal(books.length, 2);
	assert.deepEqual(
		books.map((book) => book.slug),
		["plumbing-code-playbook", "the-trust-sale"]
	);
	for (const book of books) {
		assert.equal(book.status, BOOKS_STATUS);
		assert.equal(book.ctaHref, "/contact?topic=books");
		assert.equal("price" in book, false);
		assert.equal(book.statusNote.includes("No price"), true);
	}
	assert.equal(
		booksFaq.some((item) => item.answer.toLowerCase().includes("isbn")),
		true
	);
	assert.equal(
		booksFaq.some((item) => item.answer.includes("/contact?topic=books")),
		true
	);
	assert.equal(
		booksFaq.some((item) => item.answer.toLowerCase().includes("there is no waitlist page")),
		false
	);
});

test("the books page uses illustrated covers and 48px FAQ targets", async () => {
	const page = await readFile(new URL("../src/routes/books.index.tsx", import.meta.url), "utf8");
	const cover = await readFile(
		new URL("../src/components/books/book-cover.tsx", import.meta.url),
		"utf8"
	);
	assert.equal(page.includes('kicker="Books"'), false);
	assert.equal(page.includes("catalog-page"), true);
	const article = await readFile(
		new URL("../src/components/books/book-article.tsx", import.meta.url),
		"utf8"
	);
	assert.equal(page.includes("<BookArticle"), true);
	assert.equal(article.includes("book-card"), true);
	assert.equal(article.includes("<BookCover slug={book.slug} title={book.title} />"), true);
	// The questions are one component shared by /books and each book page.
	const faq = await readFile(
		new URL("../src/components/books/books-faq.tsx", import.meta.url),
		"utf8"
	);
	assert.equal(page.includes("<BooksFaq />"), true);
	assert.equal(faq.includes('import { CaretDown } from "@/lib/icons"'), true);
	assert.equal(faq.includes("flex min-h-12 cursor-pointer list-none"), true);
	assert.equal(faq.includes("[&::-webkit-details-marker]:hidden"), true);
	assert.equal(faq.includes("group-open:rotate-180"), true);
	assert.equal(cover.includes("book-cover relative"), true);
	assert.equal(cover.includes("function PipeMark"), true);
	assert.equal(cover.includes("function TrustMark"), true);
	assert.equal(cover.includes("book-cover-sale"), true);
	assert.equal(cover.includes("book-cover-kicker"), true);
});
