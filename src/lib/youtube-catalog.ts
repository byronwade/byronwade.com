import {
	PLAYLIST_ID,
	requireId,
	requireText,
	VIDEO_ID,
	type VideoFormat,
	type YoutubeCatalog,
	type YoutubeChapter,
	type YoutubePlaylist,
	type YoutubeVideo,
	youtubePlaylistUrl,
} from "@/lib/youtube";
import catalog from "../../content/youtube/videos.json" with { type: "json" };

/**
 * The public YouTube catalog (`content/youtube/videos.json`), validated once per
 * Worker isolate. Only server code imports this module: the catalog stays out of
 * the client bundle and pages receive the videos they render from their loader.
 */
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
