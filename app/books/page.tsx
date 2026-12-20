import { BookArticle } from "@/components/books/book-article";
import { JsonLd } from "@/components/common/json-ld";
import { PageHeader, Section } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { booksFaq, getBooks } from "@/lib/books";
import { CaretDown } from "@/lib/icons";
import {
	generateBookStructuredData,
	generateBreadcrumbStructuredData,
	generateCollectionPageStructuredData,
	generateFaqPageStructuredData,
	generateMetadata as generateSEOMetadata,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";

const title = "Books";
const description =
	"Two books in progress by Byron Wade: Plumbing Code Playbook, an illustrated plumbing and code field guide, and The Trust Sale, on honest selling in the trades.";

export function generateMetadata() {
	return generateSEOMetadata({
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
}

export default function BooksPage() {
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

	return (
		<>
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
				<Section title="Questions">
					<div className="flex flex-col gap-4">
						{booksFaq.map((item) => (
							<details className="group border-border border-b pb-4" key={item.question}>
								<summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium text-copy-16 text-foreground [&::-webkit-details-marker]:hidden">
									{item.question}
									<CaretDown
										aria-hidden="true"
										className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--motion-fast) ease-(--ease-out) group-open:rotate-180 motion-reduce:transition-none"
									/>
								</summary>
								<p className="mt-2 text-body text-copy-14 leading-relaxed">{item.answer}</p>
							</details>
						))}
					</div>
				</Section>
			</SiteShell>
		</>
	);
}
