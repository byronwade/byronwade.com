import type { BookSlug } from "@/lib/books";
import { cn } from "@/lib/utils";

const PIPE = "M-10 22h62q34 0 34 34v25a49 49 0 0 0 98 0V60q0-35 35-35h71";

function PipeMark() {
	return (
		<svg aria-hidden="true" className="w-full" viewBox="0 0 280 141">
			<g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
				<path d={PIPE} strokeWidth="2.4" />
			</g>
			<g className="stroke-primary" fill="none" strokeLinecap="round" strokeLinejoin="round">
				<path d={PIPE} strokeWidth="1.4" />
			</g>
			<g className="book-cover-joint" fill="none" strokeWidth="1.6">
				<rect height="28" rx="1" width="10" x="32" y="8" />
				<rect height="10" rx="1" width="28" x="168" y="66" />
				<rect height="28" rx="1" width="10" x="232" y="10" />
			</g>
		</svg>
	);
}

function TrustMark() {
	return (
		<svg aria-hidden="true" className="w-full" viewBox="0 0 280 141">
			<g fill="none" stroke="currentColor" strokeWidth="1.6">
				<rect height="92" width="108" x="64" y="24" />
				<rect className="stroke-primary" height="92" width="108" x="108" y="40" />
			</g>
			<path className="stroke-primary" d="M36 70h208" fill="none" strokeWidth="1.6" />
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

function coverKicker(slug: BookSlug): string {
	switch (slug) {
		case "plumbing-code-playbook":
			return "Field guide · IPC";
		case "the-trust-sale":
			return "The trades";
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
 * Editorial cover matching the channel homepage object: cream or ink paper,
 * a 1px spine, stacked title, and a field mark. Channel HTML may use
 * gradients; this surface stays on tokens plus `.book-cover` in channel.css.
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
	const sale = slug === "the-trust-sale";
	return (
		<div
			aria-hidden="true"
			className={cn(
				"book-cover relative flex aspect-[3/4] w-full max-w-48 flex-col justify-between overflow-hidden p-5 pl-7",
				sale && "book-cover-sale",
				className
			)}
		>
			<div className="flex flex-col gap-2">
				<p className="book-cover-kicker">{coverKicker(slug)}</p>
				<p className="font-heading font-medium text-heading-20 tracking-tight">
					{lines.map((line) => (
						<span className="block" key={line}>
							{line}
						</span>
					))}
				</p>
				{sale ? <span className="book-cover-rule" /> : null}
			</div>
			{coverMark(slug)}
			<p className="text-copy-13">Byron Wade</p>
		</div>
	);
}
