import { Fragment } from "react";
import { parseVideoDescription } from "@/lib/video-description";

/** Description copy as paragraphs, with source URLs as real links that wrap on phones. */
export function VideoDescription({
	description,
	hasChapters,
}: {
	description: string;
	hasChapters: boolean;
}) {
	const paragraphs = parseVideoDescription(description, { hasChapters });
	return (
		<div
			className="flex flex-col gap-4 text-body text-copy-16 leading-relaxed"
			data-video-description
		>
			{paragraphs.map((lines, paragraph) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
				<p key={paragraph}>
					{lines.map((runs, line) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
						<Fragment key={line}>
							{line > 0 ? <br /> : null}
							{runs.map((run, index) =>
								run.href ? (
									<a
										className="link-underline break-all"
										href={run.href}
										// biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
										key={index}
										rel="noopener noreferrer"
										target="_blank"
									>
										{run.text}
										<span className="sr-only"> (opens in a new tab)</span>
									</a>
								) : (
									// biome-ignore lint/suspicious/noArrayIndexKey: static copy, order never changes
									<Fragment key={index}>{run.text}</Fragment>
								)
							)}
						</Fragment>
					))}
				</p>
			))}
		</div>
	);
}
