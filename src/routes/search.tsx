import { createFileRoute } from "@tanstack/react-router";
import { IndexList, indexRowAccentClass, indexRowLinkClass } from "@/components/common";
import { RepeatedMeta } from "@/components/common/page-meta";
import { PageHeader } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/components/ui/link";
import { SEARCH_QUERY_MAX, type searchExcerpt } from "@/lib/search-match";
import { generateMetadata, routeHead } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { searchSite } from "@/server/search";

const page = generateMetadata({
	title: "Search",
	description:
		"Search pages, videos, books, and field notes on Byron Wade's site, including the text of each article.",
	canonical: `${siteUrl}/search`,
	noindex: true,
	type: "website",
});

export const Route = createFileRoute("/search")({
	validateSearch: (search: Record<string, unknown>): { q?: unknown } => search,
	loaderDeps: ({ search }) => ({ q: typeof search.q === "string" ? search.q : "" }),
	loader: ({ deps }) => searchSite({ data: deps.q }),
	head: () => routeHead(page),
	component: SearchPage,
});

function SearchPage() {
	const { query, groups } = Route.useLoaderData();
	const count = groups.reduce((total, group) => total + group.items.length, 0);

	return (
		<SiteShell profile="guided">
			<RepeatedMeta tags={page.repeated} />
			<PageHeader
				lede="Pages, videos, books, and the titles, summaries, and text of the field notes."
				title="Search"
			/>
			<search>
				{/* A plain GET form: it works before hydration and without JavaScript. */}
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
							key={query}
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
												<Link className={indexRowLinkClass} href={entry.href}>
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
													<Excerpt parts={entry.excerpt} />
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
					<Link className="link-underline" href="/videos">
						browse videos
					</Link>{" "}
					or{" "}
					<Link className="link-underline" href="/blog">
						read the field notes
					</Link>
					.
				</p>
			)}
		</SiteShell>
	);
}

/** The passage that matched, with the query words in the title's weight and colour. */
function Excerpt({ parts }: { parts: ReturnType<typeof searchExcerpt> }) {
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
			<Link className="link-underline" href="/videos">
				browse videos
			</Link>
			{" / "}
			<Link className="link-underline" href="/blog">
				read the field notes
			</Link>
			.
		</p>
	);
}
