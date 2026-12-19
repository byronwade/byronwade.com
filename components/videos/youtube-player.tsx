"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
	type VideoFormat,
	youtubePlayerSrc,
	youtubeThumbnailUrl,
	youtubeWatchUrl,
} from "@/lib/youtube";

/**
 * Privacy-enhanced YouTube facade for `/videos`. The iframe loads only after a
 * press. Without JavaScript the control is a normal link to the watch page.
 * Glyphs arrive as a server slot so Phosphor stays out of this leaf.
 *
 * Lives under `components/videos/` so `/videos` does not import the homepage
 * player (route-chunk ownership).
 */
export function YoutubePlayer({
	className,
	durationLabel,
	format = "long",
	playIcon,
	priority = false,
	title,
	videoId,
}: {
	className?: string;
	durationLabel?: string;
	format?: VideoFormat;
	playIcon: ReactNode;
	priority?: boolean;
	title: string;
	videoId: string;
}) {
	const short = format === "short";
	const [playing, setPlaying] = useState(false);
	const iframeRef = useRef<HTMLIFrameElement>(null);
	const watchUrl = youtubeWatchUrl(videoId);

	useEffect(() => {
		if (playing) {
			iframeRef.current?.focus();
		}
	}, [playing]);

	return (
		<div
			className={cn(
				"video-still relative overflow-hidden rounded-xl bg-muted",
				short ? "aspect-[9/16] w-full" : "aspect-video w-full",
				className
			)}
		>
			{playing ? (
				<iframe
					ref={iframeRef}
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
					allowFullScreen
					className="size-full border-0"
					referrerPolicy="strict-origin-when-cross-origin"
					src={youtubePlayerSrc(videoId)}
					tabIndex={-1}
					title={title}
				/>
			) : (
				<>
					{/* biome-ignore lint/performance/noImgElement: YouTube thumbs; next/image would steal the layout Image chunk. */}
					<img
						alt=""
						className={
							short
								? "absolute top-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 object-cover"
								: "absolute inset-0 size-full object-cover"
						}
						decoding={priority ? "sync" : "async"}
						height={360}
						loading={priority ? "eager" : "lazy"}
						src={youtubeThumbnailUrl(videoId)}
						width={480}
					/>
					<a
						className="group/play absolute inset-0 rounded-xl"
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
						rel="noopener noreferrer"
						target="_blank"
					>
						<span className="flex size-full items-center justify-center bg-foreground/0 transition-colors duration-(--motion-fast) ease-(--ease-out) pointer-fine:group-hover/play:bg-foreground/10 group-focus-visible/play:bg-foreground/10">
							<span className="video-play transition-transform duration-(--motion-fast) ease-(--ease-out) pointer-fine:group-hover/play:scale-105 motion-reduce:transition-none">
								{playIcon}
							</span>
						</span>
						<span className="sr-only">Play {title}</span>
					</a>
					{durationLabel ? <span className="video-duration">{durationLabel}</span> : null}
				</>
			)}
		</div>
	);
}
