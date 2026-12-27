import { createFileRoute, notFound } from "@tanstack/react-router";
import { BookArticle } from "@/components/books/book-article";
import { BooksFaq } from "@/components/books/books-faq";
import { JsonLd } from "@/components/common/json-ld";
import { RepeatedMeta } from "@/components/common/page-meta";
import { SiteShell } from "@/components/layout/site-shell";
import { Link } from "@/components/ui/link";
import { bookPageUrl, booksFaq, getBook, type UpcomingBook } from "@/lib/books";
import {
	generateBookStructuredData,
	generateBreadcrumbStructuredData,
	generateFaqPageStructuredData,
	generateMetadata,
	routeHead,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";

function bookHead(book: UpcomingBook) {
	return generateMetadata({
		title: book.title,
		description: book.lede,
		keywords: [book.title, "Byron Wade", "Coming soon", "Plumbing books"],
		canonical: bookPageUrl(book.slug),
	});
}

export const Route = createFileRoute("/books/$slug")({
	loader: ({ params }) => {
		const book = getBook(params.slug);
		if (!book) {
			throw notFound();
		}
		return book;
	},
	head: ({ loaderData }) => (loaderData ? routeHead(bookHead(loaderData)) : {}),
	component: BookPage,
});

function BookPage() {
	const book = Route.useLoaderData();
	const breadcrumbs = generateBreadcrumbStructuredData([
		{ name: "Home", url: siteUrl },
		{ name: "Books", url: `${siteUrl}/books` },
		{ name: book.title, url: bookPageUrl(book.slug) },
	]);

	return (
		<>
			<RepeatedMeta tags={bookHead(book).repeated} />
			<JsonLd data={generateBookStructuredData(book)} />
			<JsonLd data={generateFaqPageStructuredData(booksFaq)} />
			<JsonLd data={breadcrumbs} />
			<SiteShell className="catalog-page" profile="evidence">
				<BookArticle book={book} heading="h1" />
				<BooksFaq />
				<p className="flex flex-wrap gap-x-4">
					<Link className="link-action" href="/books">
						All books
					</Link>
					<Link className="link-action" href="/contact?topic=books">
						Get notified
					</Link>
				</p>
			</SiteShell>
		</>
	);
}
