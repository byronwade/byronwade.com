import { createServerFn } from "@tanstack/react-start";
import { buildPageSearchIndex } from "@/lib/search-index";
import { groupSearchResults, normalizeSearchQuery, searchExcerpt } from "@/lib/search-match";

/**
 * /search results, matched on the server against each page's readable text. Only
 * the quoted passage under each result is sent, never the corpus.
 */
export const searchSite = createServerFn({ method: "GET" })
	.validator((data: unknown) => (typeof data === "string" ? data : ""))
	.handler(({ data }) => {
		const query = normalizeSearchQuery(data);
		const groups = query ? groupSearchResults(buildPageSearchIndex(), query) : [];
		return {
			query,
			groups: groups.map((group) => ({
				...group,
				items: group.items.map(({ href, kind, label, meta, text }) => ({
					href,
					kind,
					label,
					meta,
					excerpt: searchExcerpt(text, query),
				})),
			})),
		};
	});
