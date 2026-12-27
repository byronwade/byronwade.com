import { siteUrl } from "@/lib/site";

export const VIDEO_PAGE_SIZE = 24;
const SHORTS_TITLE_MARK = /\s*#shorts?\s*$/i;
const YOUTUBE_THUMBNAIL_HOST = "https://i.ytimg.com";
const YOUTUBE_EMBED_HOST = "https://www.youtube-nocookie.com";
const YOUTUBE_WATCH_HOST = "https://www.youtube.com";

export const VIDEO_ID = /^[\w-]{11}$/;
export const PLAYLIST_ID = /^[\w-]{10,64}$/;

export type VideoFormat = "long" | "short";

export interface YoutubePlaylist {
	id: string;
	title: string;
	url: string;
}

export interface YoutubeChapter {
	label: string;
	seconds: number;
	start: string;
}

export interface YoutubeVideo {
	chapters?: YoutubeChapter[];
	description?: string;
	duration?: string;
	durationLabel?: string;
	episodeSlug?: string;
	format: VideoFormat;
	/** Catalog id of the long-form episode a Short links as "Full video:", when that episode is in this catalog. */
	fullVideoId?: string;
	id: string;
	overview: string;
	playlists: string[];
	publishedAt: string;
	tags?: string[];
	title: string;
}

interface YoutubeChannel {
	handle: string;
	id: string;
	name: string;
	url: string;
}

export interface YoutubeCatalog {
	channel: YoutubeChannel;
	playlists: YoutubePlaylist[];
	videos: YoutubeVideo[];
}

export type VideoFilter = "all" | "long" | "short" | `playlist:${string}`;

export function requireText(value: unknown, label: string): string {
	if (typeof value !== "string" || value.trim() === "") {
		throw new Error(`YouTube catalog ${label} must be text`);
	}
	return value;
}

export function requireId(value: unknown, pattern: RegExp, label: string): string {
	const text = requireText(value, label);
	if (!pattern.test(text)) {
		throw new Error(`YouTube catalog ${label} is not a valid id`);
	}
	return text;
}

/** Page titles, feeds, and llms.txt drop the trailing YouTube #Shorts tag. */
export function displayVideoTitle(title: string): string {
	return title.replace(SHORTS_TITLE_MARK, "").replace(/\s+/g, " ").trim() || title;
}

export function isYoutubeVideoId(value: string): boolean {
	return VIDEO_ID.test(value);
}

export function youtubeWatchUrl(id: string): string {
	const url = new URL("/watch", YOUTUBE_WATCH_HOST);
	url.searchParams.set("v", requireId(id, VIDEO_ID, "video id"));
	return url.href;
}

export function youtubeWatchAt(id: string, seconds: number): string {
	const url = new URL(youtubeWatchUrl(id));
	url.searchParams.set("t", `${Math.max(0, Math.floor(seconds))}s`);
	return url.href;
}

export function youtubeEmbedUrl(id: string): string {
	return new URL(
		`/embed/${encodeURIComponent(requireId(id, VIDEO_ID, "video id"))}`,
		YOUTUBE_EMBED_HOST
	).href;
}

export function youtubePlayerSrc(id: string): string {
	const embed = new URL(youtubeEmbedUrl(id));
	embed.searchParams.set("autoplay", "1");
	embed.searchParams.set("rel", "0");
	return embed.href;
}

export function youtubeThumbnailUrl(id: string): string {
	return new URL(
		`/vi/${encodeURIComponent(requireId(id, VIDEO_ID, "video id"))}/hqdefault.jpg`,
		YOUTUBE_THUMBNAIL_HOST
	).href;
}

export function youtubePlaylistUrl(id: string): string {
	const url = new URL("/playlist", YOUTUBE_WATCH_HOST);
	url.searchParams.set("list", requireId(id, PLAYLIST_ID, "playlist id"));
	return url.href;
}

export function youtubeSubscribeUrl(channelUrl: string): string {
	const url = new URL(channelUrl);
	url.searchParams.set("sub_confirmation", "1");
	return url.href;
}

export function videoPageUrl(id: string): string {
	return new URL(`/videos/${requireId(id, VIDEO_ID, "video id")}`, `${siteUrl}/`).href;
}

export function videoFormatLabel(format: VideoFormat): string {
	switch (format) {
		case "long":
			return "Long-form";
		case "short":
			return "Short";
		default: {
			const exhaustive: never = format;
			return exhaustive;
		}
	}
}

export function parseVideoFilter(
	value: string | undefined,
	playlists: YoutubePlaylist[]
): VideoFilter {
	if (value === "long" || value === "short") {
		return value;
	}
	if (value?.startsWith("playlist:")) {
		const id = value.slice("playlist:".length);
		if (playlists.some((playlist) => playlist.id === id)) {
			return `playlist:${id}`;
		}
	}
	return "all";
}

export function filterVideos(
	videos: YoutubeVideo[],
	filter: VideoFilter,
	query: string,
	playlists: YoutubePlaylist[]
): YoutubeVideo[] {
	const needle = query.trim().toLowerCase();
	const playlistTitles = new Map(playlists.map((playlist) => [playlist.id, playlist.title]));
	return videos.filter((video) => {
		if (filter === "long" && video.format !== "long") {
			return false;
		}
		if (filter === "short" && video.format !== "short") {
			return false;
		}
		if (filter.startsWith("playlist:")) {
			const playlistId = filter.slice("playlist:".length);
			if (!video.playlists.includes(playlistId)) {
				return false;
			}
		}
		if (!needle) {
			return true;
		}
		const playlistText = video.playlists.map((id) => playlistTitles.get(id) ?? "").join(" ");
		const haystack =
			`${video.title} ${video.overview} ${playlistText} ${videoFormatLabel(video.format)}`.toLowerCase();
		return haystack.includes(needle);
	});
}

export function paginateVideos<T>(items: T[], page: number, pageSize = VIDEO_PAGE_SIZE): T[] {
	const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
	return items.slice(0, safePage * pageSize);
}
