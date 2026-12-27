import { Children, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A facts line ("July 12 · Updated August 7 · 13 min read") that wraps cleanly.
 * Each dot belongs to the fact after it and sits in the gap before it. The row
 * is pulled left by one gap inside a clipping line, so the dot that would open a
 * wrapped line falls outside and no line starts or ends on a separator.
 *
 * `as="ul"` keeps list semantics for a run of short items, such as the résumé's
 * skills, where multi-word items would otherwise run together. The line clips,
 * so the items must not be links (their focus rings would be cut).
 */
export function MetaLine({
	as = "p",
	children,
	className,
}: {
	as?: "p" | "ul";
	children: ReactNode;
	className?: string;
}) {
	// `{date && <time />}` yields "" when there is no date, and React keeps empty
	// strings as children; a fact with no text would print a lone dot.
	const facts = Children.toArray(children).filter(
		(fact) => !(typeof fact === "string" && fact.trim() === "")
	);
	const list = as === "ul";
	const Row = list ? "ul" : "span";
	const Fact = list ? "li" : "span";
	const Line = list ? "div" : "p";
	return (
		<Line
			className={cn("overflow-hidden text-copy-13 text-muted-foreground", className)}
			data-meta-line
		>
			<Row className="-ml-5 flex flex-wrap items-center gap-y-1">
				{facts.map((fact, index) => (
					<Fact
						// Facts are a fixed, ordered set for one page; the order is the identity.
						// biome-ignore lint/suspicious/noArrayIndexKey: static list, never reordered
						key={index}
						className="relative pl-5"
						data-meta-fact
					>
						<span aria-hidden="true" className="absolute inset-y-0 left-0 w-5 text-center">
							·
						</span>
						{fact}
					</Fact>
				))}
			</Row>
		</Line>
	);
}
