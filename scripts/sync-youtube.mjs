#!/usr/bin/env node
/**
 * Refresh `content/youtube/videos.json` from YouTube's public feeds and oEmbed.
 * No API key. Private, deleted, and 403 videos are skipped. Authored fields
 * (overview, duration, format, playlists) on existing ids are preserved.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ROOT = new URL("../", import.meta.url);
const CATALOG_URL = new URL("content/youtube/videos.json", ROOT);
const CHANNEL_ID = "UCF9VyM1_XVkYiZ0eK-QRd5Q";
const VIDEO_ID = /[\w-]{11}/;
const FETCH_TIMEOUT_MS = 12_000;
const FEED_HOST = "https://www.youtube.com";
const OEMBED_HOST = "https://www.youtube.com";

const SHORTS_PLAYLIST_ID = "PLaEGJt1i4UiY";
const PLAYLISTS = [
	{ id: "PLKemtKJnHNoQ", title: "How Plumbing Works" },
	{ id: "PLAFOHOB9fu_o", title: "Winter Plumbing" },
	{ id: SHORTS_PLAYLIST_ID, title: "Plumbing Shorts" },
];

function feedUrl(kind, id) {
	const url = new URL("/feeds/videos.xml", FEED_HOST);
	url.searchParams.set(kind, id);
	return url;
}

function watchUrl(id) {
	const url = new URL("/watch", FEED_HOST);
	url.searchParams.set("v", id);
	return url;
}

function playlistUrl(id) {
	const url = new URL("/playlist", FEED_HOST);
	url.searchParams.set("list", id);
	return url.href;
}

function oembedUrl(id) {
	const url = new URL("/oembed", OEMBED_HOST);
	url.searchParams.set("url", watchUrl(id).href);
	url.searchParams.set("format", "json");
	return url;
}

async function fetchText(url) {
	const response = await fetch(url, {
		headers: { accept: "application/atom+xml, application/json, text/xml" },
		redirect: "follow",
		signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
	});
	if (response.status === 401 || response.status === 403 || response.status === 404) {
		return { status: response.status, text: null };
	}
	if (!response.ok) {
		throw new Error(`${url} answered ${response.status}`);
	}
	return { status: response.status, text: await response.text() };
}

function xmlTag(block, name) {
	const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
	return match?.[1]?.trim() ?? "";
}

function decodeXml(value) {
	return value
		.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&amp;/g, "&");
}

function parseFeed(xml) {
	const videos = [];
	for (const block of xml.split("<entry").slice(1)) {
		const id = xmlTag(block, "yt:videoId") || xmlTag(block, "yt\\:videoId");
		if (!VIDEO_ID.test(id)) {
			continue;
		}
		const title = decodeXml(xmlTag(block, "title"));
		const publishedAt = xmlTag(block, "published");
		if (title) {
			videos.push({ id, title, publishedAt });
		}
	}
	return videos;
}

async function readCatalog() {
	return JSON.parse(await readFile(CATALOG_URL, "utf8"));
}

async function oembedTitle(id) {
	const { status, text } = await fetchText(oembedUrl(id));
	if (text === null) {
		console.warn(`skip ${id}: oEmbed ${status}`);
		return null;
	}
	try {
		const payload = JSON.parse(text);
		return typeof payload.title === "string" ? payload.title : null;
	} catch {
		console.warn(`skip ${id}: oEmbed was not JSON`);
		return null;
	}
}

function byPublishedThenId(a, b) {
	const time = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
	return time === 0 ? a.id.localeCompare(b.id) : time;
}

async function collectFeedVideos() {
	const found = new Map();
	const playlistMembership = new Map();
	const sources = [
		{ kind: "channel_id", id: CHANNEL_ID, playlistId: null },
		...PLAYLISTS.map((playlist) => ({
			kind: "playlist_id",
			id: playlist.id,
			playlistId: playlist.id,
		})),
	];
	const feeds = await Promise.all(
		sources.map(async (source) => {
			const { status, text } = await fetchText(feedUrl(source.kind, source.id));
			return { source, status, text };
		})
	);
	for (const { source, status, text } of feeds) {
		if (text === null) {
			console.warn(`skip feed ${source.kind}=${source.id}: ${status}`);
			continue;
		}
		for (const entry of parseFeed(text)) {
			found.set(entry.id, entry);
			if (source.playlistId) {
				const list = playlistMembership.get(entry.id) ?? [];
				if (!list.includes(source.playlistId)) {
					list.push(source.playlistId);
				}
				playlistMembership.set(entry.id, list);
			}
		}
	}
	return { found, playlistMembership };
}

function inferFormat(playlists) {
	return playlists.includes(SHORTS_PLAYLIST_ID) ? "short" : "long";
}

function mergeVideo(existing, incoming, playlists) {
	if (existing) {
		return {
			...existing,
			title: incoming.title || existing.title,
			publishedAt: incoming.publishedAt || existing.publishedAt,
			playlists: existing.playlists.length > 0 ? existing.playlists : playlists,
		};
	}
	return {
		id: incoming.id,
		title: incoming.title,
		publishedAt: incoming.publishedAt,
		format: inferFormat(playlists),
		playlists,
		overview: incoming.title,
	};
}

function keepExistingVideos(feedVideos, existingVideos) {
	const seen = new Set(feedVideos.map((video) => video.id));
	return [...feedVideos, ...existingVideos.filter((video) => !seen.has(video.id))];
}

async function main() {
	const catalog = await readCatalog();
	const existingById = new Map(catalog.videos.map((video) => [video.id, video]));
	const { found, playlistMembership } = await collectFeedVideos();
	const missing = [...found.entries()].filter(([id]) => !existingById.has(id));
	const discoveredTitles = new Map(
		await Promise.all(missing.map(async ([id]) => [id, await oembedTitle(id)]))
	);
	const videos = [];
	for (const [id, incoming] of found) {
		const existing = existingById.get(id);
		if (!existing) {
			const title = discoveredTitles.get(id);
			if (!title) {
				continue;
			}
			incoming.title = title;
		}
		videos.push(
			mergeVideo(existing, incoming, playlistMembership.get(id) ?? existing?.playlists ?? [])
		);
	}
	const nextVideos = keepExistingVideos(videos, catalog.videos).sort(byPublishedThenId);
	const next = {
		channel: {
			id: CHANNEL_ID,
			name: "Leaks & Logic",
			handle: "@LeaksAndLogic",
			url: "https://www.youtube.com/@LeaksAndLogic",
		},
		playlists: PLAYLISTS.map((playlist) => ({
			...playlist,
			url: playlistUrl(playlist.id),
		})),
		videos: nextVideos,
	};
	const serialized = `${JSON.stringify(next, null, "\t")}\n`;
	await writeFile(CATALOG_URL, serialized);
	console.log(`Wrote ${nextVideos.length} videos to ${fileURLToPath(CATALOG_URL)}`);
}

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);
if (isDirectRun) {
	main().catch((error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	});
}

export { inferFormat, keepExistingVideos, mergeVideo };
