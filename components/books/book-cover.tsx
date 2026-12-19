import type { BookSlug } from "@/lib/books";
import { cn } from "@/lib/utils";

const PIPE = "M-10 22h62q34 0 34 34v25a49 49 0 0 0 98 0V60q0-35 35-35h71";

function PipeMark() {
	return (
		<svg aria-hidden="true" className="w-full" viewBox="0 0 280 141">
			<g fill="none" strokeWidth="34">
				<path d={PIPE} stroke="currentColor" />
				<path className="stroke-primary" d={PIPE} strokeWidth="25" />
			</g>
			<g className="book-cover-joint" strokeWidth="4">
				<rect height="40" rx="3" width="15" x="29" y="2" />
				<rect height="15" rx="3" width="40" x="164" y="62" />
				<rect height="40" rx="3" width="15" x="229" y="5" />
			</g>
		</svg>
	);
}

function TrustMark() {
	return (
		<svg aria-hidden="true" className="w-full" viewBox="0 0 280 141">
			<g
				className="stroke-primary"
				fill="none"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth="16"
			>
				<path d="M28 70h70" />
				<path d="M182 70h70" />
				<path d="M98 28v84" />
				<path d="M182 28v84" />
			</g>
		</svg>
	);
}

function coverMark(slug: BookSlug) {
	switch (slug) {
		case "plumbing-code-playbook":
			return <PipeMark />;
		case "the-trust-sale":
			return <TrustMark />;
		default: {
			const exhaustive: never = slug;
			return exhaustive;
		}
	}
}

function titleLines(title: string): string[] {
	if (title === "Plumbing Code Playbook") {
		return ["Plumbing", "Code", "Playbook"];
	}
	if (title === "The Trust Sale") {
		return ["The", "Trust", "Sale"];
	}
	return [title];
}

/**
 * Editorial cover matching the channel homepage object: cream paper, spine,
 * stacked title, and a field mark. Channel HTML may use gradients; this surface
 * stays on tokens plus the shared `.book-cover` paper recipe in channel.css.
 */
export function BookCover({
	className,
	slug,
	title,
}: {
	className?: string;
	slug: BookSlug;
	title: string;
}) {
	const lines = titleLines(title);
	return (
		<div
			aria-hidden="true"
			className={cn(
				"book-cover relative flex aspect-[3/4] w-full max-w-48 flex-col justify-between overflow-hidden p-5 pl-7 shadow-(--shadow-commit)",
				className
			)}
		>
			<p className="font-heading font-medium text-heading-20 tracking-tight">
				{lines.map((line) => (
					<span className="block" key={line}>
						{line}
					</span>
				))}
			</p>
			{coverMark(slug)}
			<p className="text-copy-13">Byron Wade</p>
		</div>
	);
}
