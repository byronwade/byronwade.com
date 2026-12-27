import { cn } from "@/lib/utils";

interface MarkdownProps {
	className?: string;
	/** Markup from `renderMarkdownHtml` (src/server/markdown.tsx), rendered on the server. */
	html: string;
}

/**
 * The reading column for a post body. The Markdown was rendered on the server,
 * with raw HTML in the source skipped, so the browser receives finished markup
 * and none of the Markdown pipeline's code.
 */
export function Markdown({ html, className }: MarkdownProps) {
	return (
		<div
			className={cn(
				// A body that opens on a heading starts at the page rhythm, not rhythm plus margin.
				"relative flex min-w-0 flex-col gap-5 font-normal text-body text-copy-16 [&>:first-child]:mt-0",
				className
			)}
			// The markup is generated server-side from repository Markdown with `skipHtml`,
			// so it never contains author or visitor HTML.
			// biome-ignore lint/security/noDangerouslySetInnerHtml: server-rendered Markdown, see above.
			dangerouslySetInnerHTML={{ __html: html }}
		/>
	);
}
