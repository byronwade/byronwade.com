import type { Metadata } from "next";
import Link from "next/link";
import { IndexList, indexRowAccentClass, indexRowLinkClass } from "@/components/common";
import { PageHeader } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildPageSearchIndex } from "@/lib/search-index";
import {
	groupSearchResults,
	normalizeSearchQuery,
	SEARCH_QUERY_MAX,
	searchExcerpt,
} from "@/lib/search-match";
import { generateMetadata as generateSEOMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = generateSEOMetadata({
	title: "Search",
	description:
		"Search pages, videos, books, and field notes on Byron Wade's site, including the text of each article.",
	canonical: `${siteUrl}/search`,
	noindex: true,
	type: "website",
});

function firstQuery(value: string | string[] | undefined): string | undefined {
	return Array.isArray(value) ? value[0] : value;
}

export default async function SearchPage({
	searchParams,
}: {
	searchParams: Promise<{ q?: string | string[] }>;
}) {
	const params = await searchParams;
	const query = normalizeSearchQuery(firstQuery(params.q));
	const groups = query ? groupSearchResults(await buildPageSearchIndex(), query) : [];
	const count = groups.reduce((total, group) => total + group.items.length, 0);

	return (
		<SiteShell profile="guided">
			<PageHeader
				lede="Pages, videos, books, and the titles, summaries, and text of the field notes."
				title="Search"
			/>
			<search>
				<form
					action="/search"
					className="flex flex-col gap-3 sm:flex-row sm:items-end"
					method="get"
				>
					<div className="flex min-w-0 flex-1 flex-col gap-2">
						<label className="font-medium text-copy-14 text-foreground" htmlFor="site-search">
							Search this site
						</label>
						<Input
							autoComplete="off"
							defaultValue={query}
							id="site-search"
							maxLength={SEARCH_QUERY_MAX}
							name="q"
							placeholder="PRV, frozen pipes, plumbing code…"
							type="search"
						/>
					</div>
					<Button type="submit">Search</Button>
				</form>
			</search>

			{query ? (
				<div className="flex flex-col gap-8">
					{/* An empty search says so once, in the summary line, and offers a
					    way out there ("0 results" followed by "No matches" said it twice). */}
					{count === 0 ? (
						<NoMatches query={query} />
					) : (
						<p className="wrap-anywhere text-copy-14 text-muted-foreground" data-search-summary>
							{count === 1 ? "1 result" : `${count} results`} for “{query}”.
						</p>
					)}
					{count === 0
						? null
						: groups.map((group) => (
								<section aria-labelledby={`search-${group.kind}`} key={group.kind}>
									<h2
										className="mb-1 text-copy-12 text-muted-foreground"
										id={`search-${group.kind}`}
									>
										{group.label}
									</h2>
									<IndexList>
										{group.items.map((entry) => (
											<li key={entry.href}>
												<Link className={indexRowLinkClass} href={entry.href} prefetch={false}>
													{/* Phones stack the status or reading time above the title, as post rows
												do, so a long title keeps the full width instead of wrapping to three lines. */}
													<span className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
														<span
															className={`text-pretty font-medium text-copy-16 text-foreground ${indexRowAccentClass}`}
															data-search-title
														>
															{entry.label}
														</span>
														{entry.meta ? (
															<span className="order-first shrink-0 text-copy-12 text-muted-foreground sm:order-none">
																{entry.meta}
															</span>
														) : null}
													</span>
													<Excerpt query={query} text={entry.text} />
												</Link>
											</li>
										))}
									</IndexList>
								</section>
							))}
				</div>
			) : (
				<p className="text-copy-14 text-muted-foreground">
					Type a name, then search. You can also{" "}
					<Link className="link-underline" href="/videos" prefetch={false}>
						browse videos
					</Link>{" "}
					or{" "}
					<Link className="link-underline" href="/blog" prefetch={false}>
						read the field notes
					</Link>
					.
				</p>
			)}
		</SiteShell>
	);
}

/** The passage that matched, with the query words in the title's weight and colour. */
function Excerpt({ query, text }: { query: string; text: string | undefined }) {
	const parts = searchExcerpt(text, query);
	if (!parts) {
		return null;
	}
	return (
		<span className="mt-1 line-clamp-2 block text-pretty text-copy-14 text-muted-foreground">
			{parts.map((part, index) =>
				part.hit ? (
					// biome-ignore lint/suspicious/noArrayIndexKey: parts are a fixed split of one string
					<mark className="bg-transparent font-medium text-foreground" key={index}>
						{part.text}
					</mark>
				) : (
					part.text
				)
			)}
		</span>
	);
}

function NoMatches({ query }: { query: string }) {
	return (
		<p className="wrap-anywhere text-copy-14 text-muted-foreground" data-search-summary>
			No matches for “{query}”. Try a shorter name, or{" "}
			<Link className="link-underline" href="/videos" prefetch={false}>
				browse videos
			</Link>
			{" / "}
			<Link className="link-underline" href="/blog" prefetch={false}>
				read the field notes
			</Link>
			.
		</p>
	);
}
