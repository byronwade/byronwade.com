"use client";

import { type ReactNode, type RefObject, useId, useRef, useState } from "react";
import { sectionHeadingClass } from "@/components/layout/type-roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/components/ui/link";
import {
	filterVideos,
	paginateVideos,
	parseVideoFilter,
	VIDEO_PAGE_SIZE,
	type VideoFilter,
	type YoutubePlaylist,
	type YoutubeVideo,
} from "@/lib/youtube";
import { YoutubePlayer } from "./youtube-player";

const LONG_GRID = "grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6";
const SHORT_GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5";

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

function partitionByFormat(videos: YoutubeVideo[]): {
	long: YoutubeVideo[];
	short: YoutubeVideo[];
} {
	return {
		long: videos.filter((video) => video.format === "long"),
		short: videos.filter((video) => video.format === "short"),
	};
}

function VideoCard({
	hidden = false,
	playIcon,
	playlists,
	video,
}: {
	hidden?: boolean;
	playIcon: ReactNode;
	playlists: YoutubePlaylist[];
	video: YoutubeVideo;
}) {
	const playlistTitle = (id: string) => playlists.find((playlist) => playlist.id === id)?.title;
	return (
		<li className="video-card flex flex-col" hidden={hidden}>
			<YoutubePlayer
				durationLabel={video.durationLabel}
				format={video.format}
				playIcon={playIcon}
				title={video.title}
				videoId={video.id}
			/>
			<div className="flex flex-col gap-1 px-3.5 pt-3 pb-3.5">
				<p className="text-copy-12 text-muted-foreground">
					<time dateTime={video.publishedAt}>{publishedLabel(video.publishedAt)}</time>
				</p>
				<h3 className="font-heading font-medium text-copy-16 text-foreground tracking-tight">
					<Link className="link-underline" href={`/videos/${video.id}`}>
						{video.title}
					</Link>
				</h3>
				<p className="line-clamp-2 text-body text-copy-13">{video.overview}</p>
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

function CatalogSearch({
	clearIcon,
	id,
	inputRef,
	onChange,
	onClear,
	searchIcon,
	value,
}: {
	clearIcon: ReactNode;
	id: string;
	inputRef: RefObject<HTMLInputElement | null>;
	onChange: (next: string) => void;
	onClear: () => void;
	searchIcon: ReactNode;
	value: string;
}) {
	return (
		<div className="video-search-field relative min-w-0 md:w-72 md:shrink-0">
			<span className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-muted-foreground">
				{searchIcon}
			</span>
			<label className="sr-only" htmlFor={id}>
				Search videos
			</label>
			<Input
				ref={inputRef}
				autoComplete="off"
				className="video-search"
				id={id}
				onChange={(event) => onChange(event.target.value)}
				placeholder="Search episodes & shorts..."
				type="search"
				value={value}
			/>
			{value ? (
				<button
					aria-label="Clear search"
					className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground"
					onClick={() => {
						onClear();
						inputRef.current?.focus();
					}}
					type="button"
				>
					{clearIcon}
				</button>
			) : null}
		</div>
	);
}

function FilterRail({
	filter,
	onSelect,
	tabs,
}: {
	filter: VideoFilter;
	onSelect: (next: VideoFilter) => void;
	tabs: { filter: VideoFilter; label: string }[];
}) {
	return (
		<div
			aria-label="Filter videos"
			className="video-filter-rail -m-1.5 flex min-w-0 flex-nowrap gap-2 overflow-x-auto p-1.5 md:min-w-0 md:flex-1"
			role="toolbar"
		>
			{tabs.map((tab) => (
				<button
					aria-pressed={filter === tab.filter}
					className="min-h-11 shrink-0 whitespace-nowrap rounded-full px-3.5 font-medium text-copy-13 outline-none transition-colors duration-(--motion-fast) ease-(--ease-out) focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
					key={tab.filter}
					onClick={() => onSelect(tab.filter)}
					type="button"
				>
					{tab.label}
				</button>
			))}
		</div>
	);
}

function CatalogGroup({
	count,
	format,
	playIcon,
	playlists,
	title,
	videos,
	visibleCount,
}: {
	count: number;
	format: "long" | "short";
	playIcon: ReactNode;
	playlists: YoutubePlaylist[];
	title: string;
	videos: YoutubeVideo[];
	visibleCount: number;
}) {
	if (videos.length === 0) {
		return null;
	}
	return (
		<section aria-label={title} className="flex flex-col">
			<div className="video-section-head">
				<h2 className={sectionHeadingClass}>{title}</h2>
				<span className="video-count-badge">{count}</span>
			</div>
			<ul className={format === "short" ? SHORT_GRID : LONG_GRID}>
				{videos.map((video, index) => (
					<VideoCard
						hidden={index >= visibleCount}
						key={video.id}
						playIcon={playIcon}
						playlists={playlists}
						video={video}
					/>
				))}
			</ul>
		</section>
	);
}

export function VideoCatalog({
	clearIcon,
	playIcon,
	playlists,
	searchIcon,
	videos,
}: {
	clearIcon: ReactNode;
	playIcon: ReactNode;
	playlists: YoutubePlaylist[];
	searchIcon: ReactNode;
	videos: YoutubeVideo[];
}) {
	const searchId = useId();
	const searchRef = useRef<HTMLInputElement>(null);
	const [filter, setFilter] = useState<VideoFilter>("all");
	const [query, setQuery] = useState("");
	const [page, setPage] = useState(1);
	const tabs = filterTabs(playlists);
	const filtered = filterVideos(videos, parseVideoFilter(filter, playlists), query, playlists);
	const groups = partitionByFormat(filtered);
	const narrowed = filter !== "all" || query.trim() !== "";
	// Long-form stays above Shorts. Paginate the trailing group so Load more
	// only appends below what the reader has already seen.
	const longOnly = groups.short.length === 0;
	const visibleLongCount = longOnly ? paginateVideos(groups.long, page).length : groups.long.length;
	const visibleShortCount = longOnly
		? groups.short.length
		: paginateVideos(groups.short, page).length;
	const remaining = longOnly
		? groups.long.length - visibleLongCount
		: groups.short.length - visibleShortCount;

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-3">
				<CatalogSearch
					clearIcon={clearIcon}
					id={searchId}
					inputRef={searchRef}
					onChange={(next) => {
						setQuery(next);
						setPage(1);
					}}
					onClear={() => {
						setQuery("");
						setPage(1);
					}}
					searchIcon={searchIcon}
					value={query}
				/>
				<FilterRail
					filter={filter}
					onSelect={(next) => {
						setFilter(next);
						setPage(1);
					}}
					tabs={tabs}
				/>
			</div>
			{narrowed ? (
				<p className="flex flex-wrap items-center gap-x-3 text-copy-13 text-muted-foreground">
					<span>
						{filtered.length} {filtered.length === 1 ? "result" : "results"}
					</span>
					<button
						className="min-h-11 font-medium text-foreground"
						onClick={() => {
							setFilter("all");
							setQuery("");
							setPage(1);
							searchRef.current?.focus();
						}}
						type="button"
					>
						Reset
					</button>
				</p>
			) : null}
			{filtered.length === 0 ? (
				<p className="text-body text-copy-16">
					No videos match that filter. Clear search or pick All.
				</p>
			) : (
				<div className="flex flex-col gap-8">
					<CatalogGroup
						count={groups.long.length}
						format="long"
						playIcon={playIcon}
						playlists={playlists}
						title="Long-form"
						videos={groups.long}
						visibleCount={visibleLongCount}
					/>
					<CatalogGroup
						count={groups.short.length}
						format="short"
						playIcon={playIcon}
						playlists={playlists}
						title="Shorts"
						videos={groups.short}
						visibleCount={visibleShortCount}
					/>
				</div>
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
