import { Sparkle } from "@/lib/icons";

// Its own module, free of the client Link, so home can share it without
// pulling the projects index (and its Link) into its page chunk.
/**
 * A title whose flagship mark is joined to its last word, so a narrow row never
 * wraps the mark onto a line of its own. (A no-break space alone does not hold:
 * Chrome still breaks before an inline SVG.)
 */
export function FlagshipTitle({ title, flagship }: { title: string; flagship: boolean }) {
	if (!flagship) {
		return title;
	}
	const split = title.lastIndexOf(" ") + 1;
	return (
		<>
			{title.slice(0, split)}
			<span className="whitespace-nowrap">
				{title.slice(split)}
				<Sparkle
					aria-label="Flagship"
					className="ml-2 inline size-3 fill-brand align-baseline text-brand"
				/>
			</span>
		</>
	);
}
