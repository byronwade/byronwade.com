import { BookCover } from "@/components/books/book-cover";
import { JsonLd } from "@/components/common/json-ld";
import { PageHeader, Section } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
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
			<SiteShell profile="showcase">
				<PageHeader
					kicker="Books"
					lede="Two books in progress—one visual field guide to plumbing code, one playbook on honest sales in the trades. Get in touch to hear when they release."
					title="Books"
				/>
				<div className="flex flex-col gap-14">
					{upcoming.map((book, index) => (
						<article className="flex flex-col gap-6" id={book.slug} key={book.slug}>
							<div className="flex flex-col gap-6 sm:flex-row sm:items-start">
								<BookCover slug={book.slug} title={book.title} />
								<div className="flex min-w-0 flex-col gap-3">
									<p className="font-medium text-copy-12 text-muted-foreground uppercase tracking-[0.08em]">
										{`Book ${String(index + 1).padStart(2, "0")} · Coming soon`}
									</p>
									<h2 className="font-heading font-medium text-foreground text-heading-20 tracking-tight">
										{book.title}
									</h2>
									{book.subtitle ? (
										<p className="text-body text-copy-14 text-muted-foreground">{book.subtitle}</p>
									) : null}
									<p className="text-body text-copy-16 leading-relaxed">{book.lede}</p>
									<p className="text-body text-copy-14">
										<span className="font-medium text-foreground">Who it is for. </span>
										{book.audience}
									</p>
									<p className="text-copy-13 text-muted-foreground">{book.statusNote}</p>
									<Button className="w-full sm:w-fit" render={<Link href={book.ctaHref} />}>
										{book.ctaLabel}
									</Button>
								</div>
							</div>
							{book.parts.length > 0 ? (
								<div className="flex flex-col gap-3">
									<h3 className="font-heading font-medium text-copy-16 text-foreground">Outline</h3>
									<ol className="flex flex-col gap-4">
										{book.parts.map((part, partIndex) => (
											<li
												className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1"
												key={part.title}
											>
												<span className="font-medium font-mono text-copy-12 text-muted-foreground tabular-nums">
													{String(partIndex + 1).padStart(2, "0")}
												</span>
												<p className="font-medium text-copy-14 text-foreground">{part.title}</p>
												<p className="col-start-2 text-body text-copy-13">{part.summary}</p>
											</li>
										))}
									</ol>
								</div>
							) : null}
							{book.supplements && book.supplements.length > 0 ? (
								<div className="flex flex-col gap-2">
									<h3 className="font-heading font-medium text-copy-16 text-foreground">
										Also in the book
									</h3>
									<ul className="flex list-disc flex-col gap-1 pl-5 text-copy-14">
										{book.supplements.map((item) => (
											<li key={item}>{item}</li>
										))}
									</ul>
								</div>
							) : null}
							{book.formats.length > 0 ? (
								<p className="text-copy-13 text-muted-foreground">
									Planned formats: {book.formats.join(", ")}.
								</p>
							) : (
								<p className="text-copy-13 text-muted-foreground">
									Formats will be announced with the release.
								</p>
							)}
						</article>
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
