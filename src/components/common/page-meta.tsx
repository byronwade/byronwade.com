import type { PageHead } from "@/lib/seo";

/**
 * Meta properties a page repeats (`article:tag`, `og:locale:alternate`). The
 * router keeps one tag per property in `head()`, so these render here and React
 * hoists them into `<head>`.
 */
export function RepeatedMeta({ tags }: { tags: PageHead["repeated"] }) {
	return tags.map((tag) => (
		<meta content={tag.content} key={`${tag.property}:${tag.content}`} property={tag.property} />
	));
}
