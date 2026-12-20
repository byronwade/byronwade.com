import { notFound } from "next/navigation";
import { BookArticle } from "@/components/books/book-article";
import { JsonLd } from "@/components/common/json-ld";
import { Section } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Link } from "@/components/ui/link";
import { bookPageUrl, booksFaq, getBook, getBooks } from "@/lib/books";
import { CaretDown } from "@/lib/icons";
import {
	generateBookStructuredData,
	generateBreadcrumbStructuredData,
	generateFaqPageStructuredData,
	generateMetadata as generateSEOMetadata,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";

interface BookPageProps {
	params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
	return getBooks().map((book) => ({ slug: book.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: BookPageProps) {
	const { slug } = await params;
	const book = getBook(slug);
	if (!book) {
		return generateSEOMetadata({
			title: "Book not found",
			canonical: `${siteUrl}/books`,
			noindex: true,
		});
	}
	return generateSEOMetadata({
		title: book.title,
		description: book.lede,
		keywords: [book.title, "Byron Wade", "Coming soon", "Plumbing books"],
		canonical: bookPageUrl(book.slug),
	});
}

export default async function BookPage({ params }: BookPageProps) {
	const { slug } = await params;
	const book = getBook(slug);
	if (!book) {
		notFound();
	}
	const breadcrumbs = generateBreadcrumbStructuredData([
		{ name: "Home", url: siteUrl },
		{ name: "Books", url: `${siteUrl}/books` },
		{ name: book.title, url: bookPageUrl(book.slug) },
	]);

	return (
		<>
			<JsonLd data={generateBookStructuredData(book)} />
			<JsonLd data={generateFaqPageStructuredData(booksFaq)} />
			<JsonLd data={breadcrumbs} />
			<SiteShell className="catalog-page" profile="evidence">
				<BookArticle book={book} heading="h1" />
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
