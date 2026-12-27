import { BookCover } from "@/components/books/book-cover";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { bookPagePath, type UpcomingBook } from "@/lib/books";

export function BookArticle({
	book,
	heading = "h2",
	linked = false,
}: {
	book: UpcomingBook;
	heading?: "h1" | "h2";
	linked?: boolean;
}) {
	const Title = heading;
	// Sections sit one level below the title: h2 on a book's own page, h3 on /books.
	// No font-heading (Inter either way): channel.css enlarges `article h2.font-heading`.
	const Section = heading === "h1" ? "h2" : "h3";
	const title = linked ? (
		<Link className="link-underline" href={bookPagePath(book.slug)}>
			{book.title}
		</Link>
	) : (
		book.title
	);

	return (
		<article className="book-card flex flex-col gap-6 rounded-2xl p-5 sm:p-6" id={book.slug}>
			<div className="flex flex-col gap-6 sm:flex-row sm:items-start">
				<BookCover slug={book.slug} title={book.title} />
				<div className="flex min-w-0 flex-col gap-3">
					<p className="text-copy-12 text-muted-foreground">{book.status}</p>
					<Title className="font-heading font-medium text-foreground text-heading-20 tracking-tight">
						{title}
					</Title>
					{book.subtitle ? (
						<p className="text-body text-copy-14 text-muted-foreground">{book.subtitle}</p>
					) : null}
					<p className="text-body text-copy-16 leading-relaxed">{book.lede}</p>
					<p className="text-body text-copy-14">
						<span className="font-medium text-foreground">Who it is for. </span>
						{book.audience}
					</p>
					<p className="text-copy-13 text-muted-foreground">{book.statusNote}</p>
					<div className="flex flex-wrap gap-3">
						<Button className="w-full sm:w-fit" render={<Link href={book.ctaHref} />}>
							{book.ctaLabel}
						</Button>
						{linked ? (
							<Button
								className="w-full sm:w-fit"
								render={<Link href={bookPagePath(book.slug)} />}
								variant="outline"
							>
								Read the outline
							</Button>
						) : null}
					</div>
				</div>
			</div>
			{book.parts.length > 0 ? (
				<div className="flex flex-col gap-3">
					<Section className="font-medium text-copy-16 text-foreground">Outline</Section>
					<ol className="flex flex-col gap-4">
						{book.parts.map((part, partIndex) => (
							<li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1" key={part.title}>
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
					<Section className="font-medium text-copy-16 text-foreground">Also in the book</Section>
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
	);
}
