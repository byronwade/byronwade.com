import { Link } from "@/components/ui/link";
import { videoFormatLabel, type YoutubeVideo, youtubeThumbnailUrl } from "@/lib/youtube";

/**
 * Linked thumbnail row for another in-catalog video: the long-form episode a Short
 * points at with "Full video:", and each Related video. Native
 * thumbnail, same reason as YoutubePlayer: next/image would steal the layout
 * Image chunk on this route.
 */
export function FullEpisodeCard({ video }: { video: YoutubeVideo }) {
	return (
		<Link
			className="video-card flex min-h-11 items-stretch gap-3 overflow-hidden rounded-xl border border-border bg-muted/40 no-underline"
			href={`/videos/${video.id}`}
		>
			{/* biome-ignore lint/performance/noImgElement: YouTube thumbs; next/image would steal the layout Image chunk. */}
			<img
				alt=""
				className="aspect-video h-20 w-auto shrink-0 object-cover sm:h-24"
				decoding="async"
				height={360}
				loading="lazy"
				src={youtubeThumbnailUrl(video.id)}
				width={480}
			/>
			<span className="flex min-w-0 flex-col justify-center gap-1 py-2 pr-3">
				<span className="font-heading font-medium text-copy-16 text-foreground tracking-tight">
					{video.title}
				</span>
				<span className="text-copy-12 text-muted-foreground">
					{videoFormatLabel(video.format)}
					{video.durationLabel ? ` · ${video.durationLabel}` : null}
				</span>
			</span>
		</Link>
	);
}
