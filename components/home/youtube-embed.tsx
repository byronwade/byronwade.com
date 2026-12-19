"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * Privacy-enhanced YouTube facade: the iframe and its cookies load only after
 * a press. Without JavaScript the control is a normal link to the watch page.
 * Glyphs arrive as a server slot so Phosphor stays out of this bundle.
 *
 * Do not import `next/image` here. The homepage is in the root group with the
 * layout; DeepField already owns that client module, and a page-level import
 * would send every route the homepage chunk (docs/PERFORMANCE.md).
 */
export function YoutubeEmbed({
	playIcon,
	thumbnailSrc,
	title,
	videoId,
	watchUrl,
}: {
	playIcon: ReactNode;
	thumbnailSrc: string;
	title: string;
	videoId: string;
	watchUrl: string;
}) {
	const [playing, setPlaying] = useState(false);
	const iframeRef = useRef<HTMLIFrameElement>(null);

	useEffect(() => {
		if (playing) {
			iframeRef.current?.focus();
		}
	}, [playing]);

	return (
		<div className="relative aspect-video w-full overflow-hidden rounded-md bg-muted">
			{playing ? (
				<iframe
					ref={iframeRef}
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
					allowFullScreen
					className="size-full border-0"
					referrerPolicy="strict-origin-when-cross-origin"
					src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
					tabIndex={-1}
					title={title}
				/>
			) : (
				<>
					{/* biome-ignore lint/performance/noImgElement: local AVIF; next/image would steal the layout's Image chunk. */}
					<img
						alt=""
						className="absolute inset-0 size-full object-cover"
						decoding="async"
						height={720}
						src={thumbnailSrc}
						width={1280}
					/>
					<a
						className="group/play absolute inset-0 rounded-md"
						data-focus-inset
						href={watchUrl}
						onClick={(event) => {
							if (
								event.metaKey ||
								event.ctrlKey ||
								event.shiftKey ||
								event.altKey ||
								event.button !== 0
							) {
								return;
							}
							event.preventDefault();
							setPlaying(true);
						}}
					>
						<span className="flex size-full items-center justify-center bg-foreground/0 transition-colors duration-(--motion-fast) ease-(--ease-out) pointer-fine:group-hover/play:bg-foreground/10 group-focus-visible/play:bg-foreground/10">
							<span className="inline-flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-(--shadow-commit) transition-colors duration-(--motion-fast) ease-(--ease-out) pointer-fine:group-hover/play:bg-primary/90">
								{playIcon}
							</span>
						</span>
						<span className="sr-only">Play {title}</span>
					</a>
				</>
			)}
		</div>
	);
}
