"use client";

import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/components/ui/link";
import {
	filterVideos,
	paginateVideos,
	parseVideoFilter,
	VIDEO_PAGE_SIZE,
	type VideoFilter,
	videoFormatLabel,
	type YoutubePlaylist,
	type YoutubeVideo,
} from "@/lib/youtube";
import { YoutubePlayer } from "./youtube-player";

function publishedLabel(value: string): string {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return value;
	}
	return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

function filterTabs(playlists: YoutubePlaylist[]): { filter: VideoFilter; label: string }[] {
	return [
		{ filter: "all", label: "All" },
		{ filter: "long", label: "Long-form" },
		{ filter: "short", label: "Shorts" },
		...playlists.map((playlist) => ({
			filter: `playlist:${playlist.id}` as const,
			label: playlist.title,
		})),
	];
}

function VideoCard({
	playIcon,
	playlists,
	video,
}: {
	playIcon: ReactNode;
	playlists: YoutubePlaylist[];
	video: YoutubeVideo;
}) {
	const playlistTitle = (id: string) => playlists.find((playlist) => playlist.id === id)?.title;
	return (
		<li className="flex flex-col gap-3">
			<YoutubePlayer
				format={video.format}
				playIcon={playIcon}
				title={video.title}
				videoId={video.id}
			/>
			<div className="flex flex-col gap-1">
				<p className="text-copy-12 text-muted-foreground">
					{videoFormatLabel(video.format)}
					{" · "}
					<time dateTime={video.publishedAt}>{publishedLabel(video.publishedAt)}</time>
					{video.durationLabel ? ` · ${video.durationLabel}` : null}
				</p>
				<h2 className="font-heading font-medium text-copy-16 text-foreground tracking-tight">
					<Link className="link-underline" href={`/videos/${video.id}`}>
						{video.title}
					</Link>
				</h2>
				<p className="text-body text-copy-13">{video.overview}</p>
				{video.playlists.length > 0 ? (
					<p className="text-copy-12 text-muted-foreground">
						{video.playlists
							.map(playlistTitle)
							.filter((title): title is string => Boolean(title))
							.join(" · ")}
					</p>
				) : null}
			</div>
		</li>
	);
}

export function VideoCatalog({
	playIcon,
	playlists,
	subscribeHref,
	videos,
}: {
	playIcon: ReactNode;
	playlists: YoutubePlaylist[];
	subscribeHref: string;
	videos: YoutubeVideo[];
}) {
	const searchId = useId();
	const [filter, setFilter] = useState<VideoFilter>("all");
	const [query, setQuery] = useState("");
	const [page, setPage] = useState(1);
	const tabs = filterTabs(playlists);
	const filtered = filterVideos(videos, parseVideoFilter(filter, playlists), query, playlists);
	const visible = paginateVideos(filtered, page);
	const remaining = filtered.length - visible.length;

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col gap-3">
				<div className="flex flex-col gap-1">
					<label className="font-medium text-copy-13 text-foreground" htmlFor={searchId}>
						Search videos
					</label>
					<Input
						autoComplete="off"
						id={searchId}
						onChange={(event) => {
							setQuery(event.target.value);
							setPage(1);
						}}
						placeholder="Title or topic"
						type="search"
						value={query}
					/>
				</div>
				<div aria-label="Filter videos" className="flex flex-wrap gap-2" role="toolbar">
					{tabs.map((tab) => {
						const selected = filter === tab.filter;
						return (
							<Button
								aria-pressed={selected}
								className={selected ? "min-w-11" : "min-w-11 text-muted-foreground"}
								key={tab.filter}
								onClick={() => {
									setFilter(tab.filter);
									setPage(1);
								}}
								size="sm"
								variant={selected ? "secondary" : "ghost"}
							>
								{tab.label}
							</Button>
						);
					})}
				</div>
			</div>
			<p className="text-copy-13 text-muted-foreground">
				{filtered.length === videos.length
					? `${videos.length} videos`
					: `${filtered.length} of ${videos.length} videos`}
				{" · "}
				<a
					className="link-underline"
					href={subscribeHref}
					rel="noopener noreferrer"
					target="_blank"
				>
					Subscribe on YouTube
					<span className="sr-only"> (opens in a new tab)</span>
				</a>
			</p>
			{filtered.length === 0 ? (
				<p className="text-body text-copy-16">
					No videos match that filter. Clear search or pick All.
				</p>
			) : (
				<ul className="grid grid-cols-1 gap-8 sm:grid-cols-2">
					{visible.map((video) => (
						<VideoCard key={video.id} playIcon={playIcon} playlists={playlists} video={video} />
					))}
				</ul>
			)}
			{remaining > 0 ? (
				<Button onClick={() => setPage((current) => current + 1)} variant="outline">
					Load more
					<span className="text-muted-foreground">
						({Math.min(VIDEO_PAGE_SIZE, remaining)} of {remaining})
					</span>
				</Button>
			) : null}
		</div>
	);
}
