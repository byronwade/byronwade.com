import { siteUrl } from "@/lib/site";
import catalog from "../content/youtube/videos.json" with { type: "json" };

export const VIDEO_PAGE_SIZE = 24;
const SHORTS_TITLE_MARK = /\s*#shorts?\s*$/i;
const YOUTUBE_THUMBNAIL_HOST = "https://i.ytimg.com";
const YOUTUBE_EMBED_HOST = "https://www.youtube-nocookie.com";
const YOUTUBE_WATCH_HOST = "https://www.youtube.com";

const VIDEO_ID = /^[\w-]{11}$/;
const PLAYLIST_ID = /^[\w-]{10,64}$/;

export type VideoFormat = "long" | "short";

export interface YoutubePlaylist {
	id: string;
	title: string;
	url: string;
}

interface YoutubeChapter {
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

function isVideoFormat(value: string): value is VideoFormat {
	return value === "long" || value === "short";
}

function asCatalog(value: unknown): YoutubeCatalog {
	if (typeof value !== "object" || value === null) {
		throw new Error("YouTube catalog must be an object");
	}
	const record = value as Record<string, unknown>;
	const channel = record.channel;
	const playlists = record.playlists;
	const videos = record.videos;
	if (typeof channel !== "object" || channel === null) {
		throw new Error("YouTube catalog is missing a channel");
	}
	if (!(Array.isArray(playlists) && Array.isArray(videos))) {
		throw new Error("YouTube catalog is missing playlists or videos");
	}
	const channelRecord = channel as Record<string, unknown>;
	return {
		channel: {
			id: requireId(channelRecord.id, PLAYLIST_ID, "channel id"),
			name: requireText(channelRecord.name, "channel name"),
			handle: requireText(channelRecord.handle, "channel handle"),
			url: requireHttpUrl(channelRecord.url, "channel url"),
		},
		playlists: playlists.map((item, index) => readPlaylist(item, index)),
		videos: videos.map((item, index) => readVideo(item, index)),
	};
}

function requireText(value: unknown, label: string): string {
	if (typeof value !== "string" || value.trim() === "") {
		throw new Error(`YouTube catalog ${label} must be text`);
	}
	return value;
}

function requireId(value: unknown, pattern: RegExp, label: string): string {
	const text = requireText(value, label);
	if (!pattern.test(text)) {
		throw new Error(`YouTube catalog ${label} is not a valid id`);
	}
	return text;
}

function requireHttpUrl(value: unknown, label: string): string {
	const text = requireText(value, label);
	if (!URL.canParse(text)) {
		throw new Error(`YouTube catalog ${label} is not a URL`);
	}
	const url = new URL(text);
	if (url.protocol !== "https:") {
		throw new Error(`YouTube catalog ${label} must be https`);
	}
	return url.href;
}

function readPlaylist(value: unknown, index: number): YoutubePlaylist {
	if (typeof value !== "object" || value === null) {
		throw new Error(`YouTube playlist ${index} must be an object`);
	}
	const record = value as Record<string, unknown>;
	const id = requireId(record.id, PLAYLIST_ID, `playlist ${index} id`);
	return {
		id,
		title: requireText(record.title, `playlist ${index} title`),
		url: youtubePlaylistUrl(id),
	};
}

function readVideo(value: unknown, index: number): YoutubeVideo {
	if (typeof value !== "object" || value === null) {
		throw new Error(`YouTube video ${index} must be an object`);
	}
	const record = value as Record<string, unknown>;
	const format = requireText(record.format, `video ${index} format`);
	if (!isVideoFormat(format)) {
		throw new Error(`YouTube video ${index} format must be long or short`);
	}
	const playlists = record.playlists;
	if (!Array.isArray(playlists) || playlists.some((id) => typeof id !== "string")) {
		throw new Error(`YouTube video ${index} playlists must be text ids`);
	}
	const duration = record.duration;
	const durationLabel = record.durationLabel;
	const description = record.description;
	const episodeSlug = record.episodeSlug;
	const fullVideoId = record.fullVideoId;
	const tags = record.tags;
	return {
		id: requireId(record.id, VIDEO_ID, `video ${index} id`),
		title: requireText(record.title, `video ${index} title`),
		publishedAt: requireText(record.publishedAt, `video ${index} publishedAt`),
		format,
		playlists: playlists.map((id, playlistIndex) =>
			requireId(id, PLAYLIST_ID, `video ${index} playlist ${playlistIndex}`)
		),
		overview: requireText(record.overview, `video ${index} overview`),
		...(typeof duration === "string" ? { duration } : {}),
		...(typeof durationLabel === "string" ? { durationLabel } : {}),
		...(typeof description === "string" ? { description } : {}),
		...(typeof episodeSlug === "string" ? { episodeSlug } : {}),
		...(typeof fullVideoId === "string"
			? { fullVideoId: requireId(fullVideoId, VIDEO_ID, `video ${index} fullVideoId`) }
			: {}),
		...(Array.isArray(tags) && tags.every((tag) => typeof tag === "string") ? { tags } : {}),
		...readChapters(record.chapters, index),
	};
}

function readChapters(value: unknown, index: number): { chapters?: YoutubeChapter[] } {
	if (value === undefined || value === null) {
		return {};
	}
	if (!Array.isArray(value)) {
		throw new Error(`YouTube video ${index} chapters must be a list`);
	}
	const chapters: YoutubeChapter[] = [];
	for (const item of value) {
		if (typeof item !== "object" || item === null) {
			continue;
		}
		const record = item as Record<string, unknown>;
		if (
			typeof record.start === "string" &&
			typeof record.label === "string" &&
			typeof record.seconds === "number"
		) {
			chapters.push({ start: record.start, label: record.label, seconds: record.seconds });
		}
	}
	return chapters.length > 0 ? { chapters } : {};
}

const youtubeCatalog = asCatalog(catalog);

export function getYoutubeCatalog(): YoutubeCatalog {
	return youtubeCatalog;
}

export function getYoutubePlaylists(): YoutubePlaylist[] {
	return youtubeCatalog.playlists;
}

export function getYoutubeVideos(): YoutubeVideo[] {
	return youtubeCatalog.videos;
}

/** Page titles, feeds, and llms.txt drop the trailing YouTube #Shorts tag. */
export function displayVideoTitle(title: string): string {
	return title.replace(SHORTS_TITLE_MARK, "").replace(/\s+/g, " ").trim() || title;
}

export function getYoutubeVideo(id: string): YoutubeVideo | undefined {
	return youtubeCatalog.videos.find((video) => video.id === id);
}

export function getLongFormVideos(): YoutubeVideo[] {
	return youtubeCatalog.videos.filter((video) => video.format === "long");
}

function getPlaylistVideos(playlistId: string): YoutubeVideo[] {
	return youtubeCatalog.videos.filter((video) => video.playlists.includes(playlistId));
}

export function getRelatedVideos(video: YoutubeVideo, limit = 6): YoutubeVideo[] {
	const related: YoutubeVideo[] = [];
	const seen = new Set([video.id]);
	for (const playlistId of video.playlists) {
		for (const candidate of getPlaylistVideos(playlistId)) {
			if (seen.has(candidate.id)) {
				continue;
			}
			seen.add(candidate.id);
			related.push(candidate);
			if (related.length >= limit) {
				return related;
			}
		}
	}
	for (const candidate of youtubeCatalog.videos) {
		if (seen.has(candidate.id) || candidate.format !== video.format) {
			continue;
		}
		seen.add(candidate.id);
		related.push(candidate);
		if (related.length >= limit) {
			return related;
		}
	}
	return related;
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

function youtubePlaylistUrl(id: string): string {
	const url = new URL("/playlist", YOUTUBE_WATCH_HOST);
	url.searchParams.set("list", requireId(id, PLAYLIST_ID, "playlist id"));
	return url.href;
}

export function youtubeSubscribeUrl(): string {
	const url = new URL(getYoutubeCatalog().channel.url);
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
	playlists: YoutubePlaylist[] = getYoutubePlaylists()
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
	playlists: YoutubePlaylist[] = getYoutubePlaylists()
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
