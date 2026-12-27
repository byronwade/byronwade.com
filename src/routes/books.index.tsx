import { createFileRoute } from "@tanstack/react-router";
import { BookArticle } from "@/components/books/book-article";
import { BooksFaq } from "@/components/books/books-faq";
import { JsonLd } from "@/components/common/json-ld";
import { RepeatedMeta } from "@/components/common/page-meta";
import { PageHeader } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { booksFaq, getBooks } from "@/lib/books";
import {
	generateBookStructuredData,
	generateBreadcrumbStructuredData,
	generateCollectionPageStructuredData,
	generateFaqPageStructuredData,
	generateMetadata,
	routeHead,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";

const title = "Books";
const description =
	"Two books in progress by Byron Wade: Plumbing Code Playbook, an illustrated plumbing and code field guide, and The Trust Sale, on honest selling in the trades.";

const page = generateMetadata({
	title,
	description,
	keywords: [
		"Plumbing Code Playbook",
		"The Trust Sale",
		"Byron Wade",
		"Plumbing code",
		"Home service sales",
	],
	canonical: `${siteUrl}/books`,
});

const upcoming = getBooks();
const collection = generateCollectionPageStructuredData({
	name: title,
	description,
	url: `${siteUrl}/books`,
	items: upcoming.map((book) => generateBookStructuredData(book)),
});
const faq = generateFaqPageStructuredData(booksFaq);
const breadcrumbs = generateBreadcrumbStructuredData([
	{ name: "Home", url: siteUrl },
	{ name: "Books", url: `${siteUrl}/books` },
]);

export const Route = createFileRoute("/books/")({
	head: () => routeHead(page),
	component: BooksPage,
});

function BooksPage() {
	return (
		<>
			<RepeatedMeta tags={page.repeated} />
			<JsonLd data={collection} />
			<JsonLd data={faq} />
			<JsonLd data={breadcrumbs} />
			<SiteShell className="catalog-page" profile="showcase">
				<PageHeader
					lede="Two books in progress. Get in touch to hear when they release."
					title="Books"
				/>
				<div className="flex flex-col gap-8">
					{upcoming.map((book) => (
						<BookArticle book={book} key={book.slug} linked />
					))}
				</div>
				<BooksFaq />
			</SiteShell>
		</>
	);
}
