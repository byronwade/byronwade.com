#!/usr/bin/env node
/**
 * Refresh `content/youtube/videos.json` from YouTube Data API v3 when
 * `YOUTUBE_API_KEY` is set, otherwise from public channel pages, Atom feeds,
 * and oEmbed. Private, unlisted, and deleted videos are pruned. Episode field
 * notes and the static homepage video sections are regenerated from the catalog.
 */
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

function repoRoot() {
	const here = fileURLToPath(new URL(".", import.meta.url)).replaceAll("\\", "/");
	if (here.endsWith("/scripts/")) {
		return new URL("../", import.meta.url);
	}
	return pathToFileURL(`${process.cwd()}/`);
}

const ROOT = repoRoot();
const CATALOG_URL = new URL("content/youtube/videos.json", ROOT);
const HOMEPAGE_URL = new URL("public/channel/index.html", ROOT);
const BLOG_DIR = new URL("content/blog/", ROOT);
const CHANNEL_ID = "UCF9VyM1_XVkYiZ0eK-QRd5Q";
const VIDEO_ID = /^[\w-]{11}$/;
const FETCH_TIMEOUT_MS = 12_000;
const FALLBACK_HTTP_STATUSES = new Set([401, 403, 404]);
const SERVER_ERROR_RETRIES = 2;
const SERVER_ERROR_RETRY_DELAY_MS = 150;
const FEED_HOST = "https://www.youtube.com";
const API_HOST = "https://www.googleapis.com";
const SITE_ORIGIN = "https://www.byronwade.com";
const SHORTS_PLAYLIST_ID = "PLaEGJt1i4UiY";
const PLAYLISTS = [
	{ id: "PLKemtKJnHNoQ", title: "How Plumbing Works" },
	{ id: "PLAFOHOB9fu_o", title: "Winter Plumbing" },
	{ id: SHORTS_PLAYLIST_ID, title: "Plumbing Shorts" },
];
const MARKERS = {
	episodes: ["<!-- YOUTUBE_EPISODES_START -->", "<!-- YOUTUBE_EPISODES_END -->"],
	shorts: ["<!-- YOUTUBE_SHORTS_START -->", "<!-- YOUTUBE_SHORTS_END -->"],
	jsonld: ["<!-- YOUTUBE_JSONLD_START -->", "<!-- YOUTUBE_JSONLD_END -->"],
	count: ["<!-- YOUTUBE_COUNT_START -->", "<!-- YOUTUBE_COUNT_END -->"],
};
// Lead episode spans the grid; the other four fill two full rows of two.
const HOMEPAGE_LONG_FORM = 5;
const HOMEPAGE_SHORTS = 4;
const NON_SLUG = /[^a-z0-9]+/g;
const EDGE_DASHES = /^-+|-+$/g;
const CHAPTER_LINE = /^(?:(?:\[)?(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\])?)\s+(.+)$/;
const PARAGRAPH_BREAK = /\n\s*\n/;
const EPISODE_FILE = /^episode-.+\.md$/;
const FULL_VIDEO_LABEL = /^(?:full video|watch the full video)\s*:?\s+/i;
const YOUTUBE_VIDEO_IN_URL =
	/(?:youtube\.com\/watch\?(?:[^#]*&)?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/;
const RAW_URL_LINE = /^https?:\/\/\S+$/i;
const HASHTAGS_ONLY = /^(?:#[\p{L}\p{N}_]+\s*)+$/u;
const GENERAL_INFO_ONLY = /^general info only\.?$/i;
const AI_CLONE_LINE = /the narration is an ai clone/i;
const SHORTS_TITLE_MARK = /\s*#shorts?\s*$/i;
const DATE_ONLY = /^(\d{4}-\d{2}-\d{2})$/;
const UPLOADS_PLAYLIST_ID = `UU${CHANNEL_ID.slice(2)}`;
const PRESERVE_EPISODE_POSTS = new Set([
	"episode-why-your-outdoor-faucet-sprays-water-hose-bibb-vacuum-breaker-explained.md",
]);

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
	const url = new URL("/oembed", FEED_HOST);
	url.searchParams.set("url", watchUrl(id).href);
	url.searchParams.set("format", "json");
	return url;
}

function apiUrl(path, params) {
	const url = new URL(path, API_HOST);
	for (const [key, value] of Object.entries(params)) {
		if (value !== undefined && value !== null) {
			url.searchParams.set(key, String(value));
		}
	}
	return url;
}

function requestLabel(url) {
	try {
		const parsed = url instanceof URL ? new URL(url.href) : new URL(String(url));
		parsed.search = "";
		parsed.hash = "";
		return parsed.href;
	} catch {
		return "request";
	}
}

function fetchResponse(url, init = {}) {
	return fetch(url, {
		...init,
		headers: {
			accept: "application/atom+xml, application/json, text/html, text/xml",
			"user-agent": "byronwade.com youtube-sync",
			...init.headers,
		},
		redirect: "follow",
		signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
	});
}

function isServerErrorStatus(status) {
	return status >= 500 && status < 600;
}

function wait(ms) {
	if (ms <= 0) {
		return Promise.resolve();
	}
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

/**
 * @param {URL | string} url
 * @param {RequestInit} [init]
 * @param {{
 *   fallbackServerError?: boolean;
 *   retries?: number;
 *   retryDelayMs?: number;
 * }} [options]
 */
function fetchErrorStatus(error) {
	if (error && typeof error === "object" && "name" in error) {
		if (error.name === "TimeoutError") {
			return "timeout";
		}
		if (error.name === "AbortError") {
			return "aborted";
		}
	}
	return "network";
}

async function fetchText(url, init, options = {}) {
	const retries = options.retries ?? 0;
	const retryDelayMs = options.retryDelayMs ?? SERVER_ERROR_RETRY_DELAY_MS;
	const fallbackServerError = options.fallbackServerError === true;
	let lastStatus = 0;
	for (let attempt = 0; attempt <= retries; attempt++) {
		if (attempt > 0) {
			await wait(retryDelayMs);
		}
		let response;
		try {
			response = await fetchResponse(url, init);
		} catch (error) {
			lastStatus = fetchErrorStatus(error);
			if (attempt < retries) {
				continue;
			}
			if (fallbackServerError) {
				return { status: lastStatus, text: null };
			}
			throw error;
		}
		lastStatus = response.status;
		if (response.ok) {
			return { status: response.status, text: await response.text() };
		}
		if (FALLBACK_HTTP_STATUSES.has(response.status)) {
			return { status: response.status, text: null };
		}
		if (isServerErrorStatus(response.status) && attempt < retries) {
			continue;
		}
		if (fallbackServerError && isServerErrorStatus(response.status)) {
			return { status: response.status, text: null };
		}
		throw new Error(`${requestLabel(url)} answered ${response.status}`);
	}
	throw new Error(`${requestLabel(url)} answered ${lastStatus}`);
}

function fetchFeedText(url) {
	return fetchText(url, undefined, {
		fallbackServerError: true,
		retries: SERVER_ERROR_RETRIES,
	});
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
		const description = decodeXml(
			xmlTag(block, "media:description") || xmlTag(block, "media\\:description")
		);
		if (title) {
			videos.push({ id, title, publishedAt, description });
		}
	}
	return videos;
}

function collectVideoIds(source) {
	const ids = new Set();
	for (const match of source.matchAll(/"videoId":"([\w-]{11})"/g)) {
		ids.add(match[1]);
	}
	for (const match of source.matchAll(/\/shorts\/([\w-]{11})/g)) {
		ids.add(match[1]);
	}
	for (const match of source.matchAll(/[?&]v=([\w-]{11})/g)) {
		ids.add(match[1]);
	}
	return ids;
}

function isChannelListingPage(html) {
	return (
		typeof html === "string" &&
		html.length > 500 &&
		html.includes(CHANNEL_ID) &&
		html.includes("LeaksAndLogic")
	);
}

function acceptPublicAllowlist(scrapedCount, existingCount) {
	if (scrapedCount === 0) {
		return false;
	}
	if (existingCount === 0) {
		return scrapedCount >= 1;
	}
	return scrapedCount >= Math.max(1, existingCount - 2);
}

async function mapPool(items, limit, worker) {
	if (items.length === 0) {
		return [];
	}
	const out = new Array(items.length);
	let cursor = 0;
	async function run() {
		while (cursor < items.length) {
			const index = cursor;
			cursor += 1;
			out[index] = await worker(items[index], index);
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
	return out;
}

function episodeSlug(title) {
	return title
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(NON_SLUG, "-")
		.replace(EDGE_DASHES, "")
		.slice(0, 80);
}

function parseChapters(description) {
	if (!description) {
		return [];
	}
	const chapters = [];
	for (const raw of description.split("\n")) {
		const line = raw.trim();
		const match = CHAPTER_LINE.exec(line);
		if (!match) {
			continue;
		}
		const hours = match[3] === undefined ? 0 : Number(match[1]);
		const minutes = match[3] === undefined ? Number(match[1]) : Number(match[2]);
		const seconds = match[3] === undefined ? Number(match[2]) : Number(match[3]);
		const label = match[4].trim();
		if (!(Number.isFinite(minutes) && Number.isFinite(seconds)) || label.length === 0) {
			continue;
		}
		const total = hours * 3600 + minutes * 60 + seconds;
		const start =
			hours > 0
				? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
				: `${minutes}:${String(seconds).padStart(2, "0")}`;
		chapters.push({ start, label, seconds: total });
	}
	return chapters.length >= 2 ? chapters : [];
}

function isBoilerplateLine(line) {
	if (!line) {
		return true;
	}
	if (FULL_VIDEO_LABEL.test(line) || RAW_URL_LINE.test(line) || HASHTAGS_ONLY.test(line)) {
		return true;
	}
	return GENERAL_INFO_ONLY.test(line) || AI_CLONE_LINE.test(line) || CHAPTER_LINE.test(line);
}

function extractLinkedVideoId(description) {
	if (!description) {
		return;
	}
	for (const raw of description.split("\n")) {
		const line = raw.trim();
		if (!FULL_VIDEO_LABEL.test(line)) {
			continue;
		}
		const match = YOUTUBE_VIDEO_IN_URL.exec(line);
		if (match?.[1] && VIDEO_ID.test(match[1])) {
			return match[1];
		}
	}
}

function overviewFromDescription(description) {
	if (!description) {
		return "";
	}
	for (const block of description.split(PARAGRAPH_BREAK)) {
		const kept = block
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => !isBoilerplateLine(line));
		if (kept.length > 0) {
			return kept.join(" ");
		}
	}
	return "";
}

function clipShortTitle(title) {
	return title.replace(SHORTS_TITLE_MARK, "").replace(/\s+/g, " ").trim() || title;
}

/**
 * Google requires VideoObject.uploadDate as a full ISO-8601 datetime with a
 * timezone. Public-feed Shorts sometimes arrive as a calendar day only.
 */
function toIsoDateTime(value) {
	if (typeof value !== "string") {
		return value;
	}
	const trimmed = value.trim();
	const dateOnly = DATE_ONLY.exec(trimmed);
	return dateOnly ? `${dateOnly[1]}T12:00:00Z` : trimmed;
}

function actionableRemovedPosts(names) {
	return names.filter((name) => !PRESERVE_EPISODE_POSTS.has(name));
}

function shortOverviewFallback(title, episodeTitle) {
	const topic = clipShortTitle(title);
	if (episodeTitle) {
		return `Quick plumbing breakdown from Leaks & Logic on ${topic} — clip from ${episodeTitle}.`;
	}
	return `Quick plumbing breakdown from Leaks & Logic on ${topic}.`;
}

function firstParagraph(description, fallback) {
	return overviewFromDescription(description) || fallback;
}

function attachFullEpisodes(videos) {
	const ids = new Set(videos.map((video) => video.id));
	const byId = new Map(videos.map((video) => [video.id, video]));
	return videos.map((video) => {
		const linked = extractLinkedVideoId(video.description || video.overview || "");
		const fullVideoId = linked && linked !== video.id && ids.has(linked) ? linked : undefined;
		const prose = overviewFromDescription(video.overview);
		const needsFallback =
			!prose || /https?:\/\//i.test(prose) || (video.format === "short" && prose === video.title);
		const overview = needsFallback
			? video.format === "short"
				? shortOverviewFallback(video.title, fullVideoId ? byId.get(fullVideoId)?.title : undefined)
				: video.title
			: prose;
		const next = { ...video, overview };
		if (fullVideoId) {
			next.fullVideoId = fullVideoId;
		} else {
			next.fullVideoId = undefined;
		}
		return next;
	});
}

function inferFormat(playlists, title = "", description = "", durationSeconds) {
	if (playlists.includes(SHORTS_PLAYLIST_ID)) {
		return "short";
	}
	const haystack = `${title} ${description}`.toLowerCase();
	if (haystack.includes("#shorts") || haystack.includes("#short")) {
		return "short";
	}
	if (typeof durationSeconds === "number" && durationSeconds > 0 && durationSeconds < 60) {
		return "short";
	}
	return "long";
}

function parseIsoDurationSeconds(value) {
	if (typeof value !== "string") {
		return;
	}
	const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
	if (!match) {
		return;
	}
	return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
}

function isoDuration(seconds) {
	const total = Math.max(0, Math.floor(seconds));
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	const remainder = total % 60;
	if (hours > 0) {
		return `PT${hours}H${minutes}M${remainder}S`;
	}
	if (minutes > 0) {
		return `PT${minutes}M${remainder}S`;
	}
	return `PT${remainder}S`;
}

function durationLabel(seconds) {
	const total = Math.max(0, Math.floor(seconds));
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	const remainder = total % 60;
	if (hours > 0) {
		return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
	}
	return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function byPublishedThenId(a, b) {
	const time = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
	return time === 0 ? a.id.localeCompare(b.id) : time;
}

function keepPublicVideos(videos, publicIds) {
	const allowed = new Set(publicIds);
	return videos.filter((video) => allowed.has(video.id));
}

function needsWatchDetails(incoming, previous, playlists, shortIds) {
	if (incoming.durationSeconds || incoming.duration || previous?.duration) {
		return false;
	}
	if (shortIds.has(incoming.id)) {
		return false;
	}
	const title = incoming.title || previous?.title || "";
	const description = incoming.description || previous?.description || "";
	return inferFormat(playlists, title, description) !== "short";
}

function cronPublishPlan({ token, changed }) {
	if (!changed) {
		return { action: "none", persist: null };
	}
	if (token) {
		return { action: "github", persist: null };
	}
	return {
		action: "blocked",
		persist:
			"GITHUB_SYNC_TOKEN required to persist the catalog. A deploy hook rebuilds git and would keep the previous videos.json.",
	};
}

function mergeVideo(existing, incoming, playlists) {
	const title = incoming.title || existing?.title || incoming.id;
	const description =
		incoming.description ||
		existing?.description ||
		incoming.overview ||
		existing?.overview ||
		title;
	const durationSeconds =
		incoming.durationSeconds ??
		parseIsoDurationSeconds(incoming.duration) ??
		parseIsoDurationSeconds(existing?.duration);
	const format = incoming.format || inferFormat(playlists, title, description, durationSeconds);
	const chapters = incoming.chapters?.length ? incoming.chapters : parseChapters(description);
	const tags = incoming.tags?.length ? incoming.tags : existing?.tags;
	const next = {
		id: incoming.id,
		title,
		publishedAt: toIsoDateTime(incoming.publishedAt || existing?.publishedAt || ""),
		format,
		playlists,
		overview: firstParagraph(description, title),
		episodeSlug: episodeSlug(title),
	};
	if (description && description !== title) {
		next.description = publicEpisodeText(description);
	}
	if (typeof durationSeconds === "number" && durationSeconds > 0) {
		next.duration = isoDuration(durationSeconds);
		next.durationLabel = durationLabel(durationSeconds);
	} else if (existing?.duration) {
		next.duration = existing.duration;
		if (existing.durationLabel) {
			next.durationLabel = existing.durationLabel;
		}
	}
	if (tags?.length) {
		next.tags = tags;
	}
	if (chapters.length > 0) {
		next.chapters = chapters;
	}
	return next;
}

async function readCatalog() {
	try {
		return JSON.parse(await readFile(CATALOG_URL, "utf8"));
	} catch {
		return {
			channel: {
				id: CHANNEL_ID,
				name: "Leaks & Logic",
				handle: "@LeaksAndLogic",
				url: "https://www.youtube.com/@LeaksAndLogic",
			},
			playlists: PLAYLISTS.map((playlist) => ({ ...playlist, url: playlistUrl(playlist.id) })),
			videos: [],
		};
	}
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
			const { status, text } = await fetchFeedText(feedUrl(source.kind, source.id));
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

async function collectPublicPageIds() {
	const ids = new Set();
	const shortIds = new Set();
	const pages = [
		{ url: "https://www.youtube.com/@LeaksAndLogic/videos", shorts: false },
		{ url: "https://www.youtube.com/@LeaksAndLogic/shorts", shorts: true },
	];
	const results = await Promise.all(
		pages.map(async (page) => {
			const { status, text } = await fetchText(page.url);
			return { ...page, status, text };
		})
	);
	let authentic = 0;
	for (const { url, shorts, status, text } of results) {
		if (text === null) {
			console.warn(`skip public page ${url}: ${status}`);
			continue;
		}
		if (!isChannelListingPage(text)) {
			console.warn(`skip public page ${url}: not a channel listing`);
			continue;
		}
		authentic += 1;
		for (const id of collectVideoIds(text)) {
			ids.add(id);
			if (shorts) {
				shortIds.add(id);
			}
		}
	}
	return { authentic: authentic === pages.length, ids, shortIds };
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

async function oembedOwned(id) {
	const { status, text } = await fetchText(oembedUrl(id));
	if (text === null) {
		console.warn(`skip ${id}: oEmbed ${status}`);
		return null;
	}
	try {
		const payload = JSON.parse(text);
		const author = `${payload.author_url ?? ""} ${payload.author_name ?? ""}`;
		if (!/LeaksAndLogic|UCF9VyM1_XVkYiZ0eK-QRd5Q/i.test(author)) {
			return null;
		}
		return typeof payload.title === "string" ? payload.title : null;
	} catch {
		console.warn(`skip ${id}: oEmbed was not JSON`);
		return null;
	}
}

async function watchDetails(id) {
	const { text } = await fetchText(watchUrl(id));
	if (text === null) {
		return null;
	}
	const match = text.match(/ytInitialPlayerResponse\s*=\s*(\{[\s\S]*?\});/);
	if (!match?.[1]) {
		return null;
	}
	try {
		const payload = JSON.parse(match[1]);
		const details = payload.videoDetails;
		if (!details || details.videoId !== id) {
			return null;
		}
		if (details.isPrivate === true) {
			return null;
		}
		if (typeof details.channelId === "string" && details.channelId !== CHANNEL_ID) {
			return null;
		}
		const seconds = Number(details.lengthSeconds);
		const fallback = Number((text.match(/"lengthSeconds":"(\d+)"/) ?? [])[1]);
		const durationSeconds =
			Number.isFinite(seconds) && seconds > 0
				? seconds
				: Number.isFinite(fallback) && fallback > 0
					? fallback
					: undefined;
		return {
			title: typeof details.title === "string" ? details.title : undefined,
			description:
				typeof details.shortDescription === "string" ? details.shortDescription : undefined,
			durationSeconds,
			tags: Array.isArray(details.keywords)
				? details.keywords.filter((tag) => typeof tag === "string")
				: undefined,
		};
	} catch {
		return null;
	}
}

async function youtubeApiJson(path, params, key) {
	const url = apiUrl(path, { ...params, key });
	const { status, text } = await fetchText(url);
	if (text === null) {
		throw new Error(`YouTube API ${path} answered ${status}`);
	}
	return JSON.parse(text);
}

async function collectApiVideos(key) {
	const found = new Map();
	const playlistMembership = new Map();
	let pageToken;
	do {
		const page = await youtubeApiJson(
			"/youtube/v3/playlistItems",
			{
				part: "snippet,status",
				playlistId: UPLOADS_PLAYLIST_ID,
				maxResults: 50,
				pageToken,
			},
			key
		);
		for (const item of page.items ?? []) {
			const id = item.snippet?.resourceId?.videoId;
			const privacy = item.status?.privacyStatus;
			if (!VIDEO_ID.test(id) || privacy !== "public") {
				continue;
			}
			found.set(id, {
				id,
				title: item.snippet?.title ?? id,
				publishedAt: item.snippet?.publishedAt,
				description: item.snippet?.description ?? "",
			});
		}
		pageToken = page.nextPageToken;
	} while (pageToken);

	const ids = [...found.keys()];
	for (let index = 0; index < ids.length; index += 50) {
		const batch = ids.slice(index, index + 50);
		const page = await youtubeApiJson(
			"/youtube/v3/videos",
			{
				part: "snippet,contentDetails,status",
				id: batch.join(","),
			},
			key
		);
		for (const item of page.items ?? []) {
			if (item.status?.privacyStatus !== "public" || item.status?.uploadStatus !== "processed") {
				found.delete(item.id);
				continue;
			}
			const incoming = found.get(item.id);
			if (!incoming) {
				continue;
			}
			incoming.title = item.snippet?.title || incoming.title;
			incoming.description = item.snippet?.description || incoming.description;
			incoming.publishedAt = item.snippet?.publishedAt || incoming.publishedAt;
			incoming.tags = item.snippet?.tags;
			incoming.duration = item.contentDetails?.duration;
			incoming.durationSeconds = parseIsoDurationSeconds(incoming.duration);
			found.set(item.id, incoming);
		}
	}

	for (const playlist of PLAYLISTS) {
		let token;
		do {
			const page = await youtubeApiJson(
				"/youtube/v3/playlistItems",
				{
					part: "snippet,status",
					playlistId: playlist.id,
					maxResults: 50,
					pageToken: token,
				},
				key
			);
			for (const item of page.items ?? []) {
				const id = item.snippet?.resourceId?.videoId;
				if (!found.has(id) || item.status?.privacyStatus !== "public") {
					continue;
				}
				const list = playlistMembership.get(id) ?? [];
				if (!list.includes(playlist.id)) {
					list.push(playlist.id);
				}
				playlistMembership.set(id, list);
			}
			token = page.nextPageToken;
		} while (token);
	}

	return { found, playlistMembership, publicIds: [...found.keys()] };
}

function catalogShape(videos) {
	return {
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
		videos,
	};
}

function serializeCatalog(catalog) {
	return `${JSON.stringify(catalog, null, "\t")}\n`;
}

function yamlQuote(value) {
	return JSON.stringify(value);
}

const HARVESTABLE_EMAIL = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g;

function publicEpisodeText(text) {
	return text.replace(HARVESTABLE_EMAIL, "").replace(/Contact:\s*$/gm, "Contact: /contact");
}

function episodeMarkdown(video) {
	const watch = watchUrl(video.id).href;
	const page = `/videos/${video.id}`;
	const description = publicEpisodeText(video.description || video.overview);
	const chapters = video.chapters ?? [];
	const body = [
		description,
		"",
		`Watch on the site: ${page}`,
		`Watch on YouTube: ${watch}`,
		chapters.length > 0
			? `\n## Chapters\n\n${chapters.map((chapter) => `- ${chapter.start} ${chapter.label}`).join("\n")}`
			: null,
	]
		.filter((part) => part !== null)
		.join("\n");
	return `---
title: ${yamlQuote(video.title)}
date: ${yamlQuote(video.publishedAt)}
excerpt: ${yamlQuote(video.overview)}
tags:
  - Plumbing
  - Leaks & Logic
  - Field notes
autoGenerated: true
youtubeId: ${yamlQuote(video.id)}
---

${body}
`;
}

function episodeFileName(video) {
	return `episode-${video.episodeSlug || episodeSlug(video.title)}.md`;
}

async function unlinkEpisodePost(name) {
	if (PRESERVE_EPISODE_POSTS.has(name)) {
		return;
	}
	await unlink(new URL(name, BLOG_DIR));
}

async function syncEpisodePosts(videos, { write }) {
	await mkdir(BLOG_DIR, { recursive: true });
	const files = await readdir(fileURLToPath(BLOG_DIR));
	const existing = new Map();
	for (const name of files) {
		if (!EPISODE_FILE.test(name)) {
			continue;
		}
		const source = await readFile(new URL(name, BLOG_DIR), "utf8");
		const idMatch = source.match(/^youtubeId:\s*["']?([\w-]{11})["']?/m);
		const auto = /^autoGenerated:\s*true\s*$/m.test(source);
		if (auto && idMatch) {
			const id = idMatch[1];
			const names = existing.get(id);
			if (names) {
				names.add(name);
			} else {
				existing.set(id, new Set([name]));
			}
		}
	}
	const longForm = videos.filter((video) => video.format === "long");
	const keep = new Set(longForm.map((video) => video.id));
	const removed = [];
	const written = [];
	for (const [id, names] of existing) {
		if (!keep.has(id)) {
			for (const name of names) {
				removed.push(name);
				if (write) {
					await unlinkEpisodePost(name);
				}
			}
		}
	}
	for (const video of longForm) {
		const name = episodeFileName(video);
		const previous = existing.get(video.id);
		if (previous) {
			for (const oldName of previous) {
				if (oldName !== name) {
					removed.push(oldName);
					if (write) {
						await unlinkEpisodePost(oldName);
					}
				}
			}
		}
		const content = episodeMarkdown(video);
		written.push({ path: `content/blog/${name}`, content });
		if (write) {
			await writeFile(new URL(name, BLOG_DIR), content);
		}
	}
	return { written, removed };
}

function escapeHtml(value) {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function formatCardDate(iso) {
	const stamp = Date.parse(iso);
	if (!Number.isFinite(stamp)) {
		return "";
	}
	return new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(stamp));
}

function videoCard(video, { lazy }) {
	const page = `/videos/${video.id}`;
	const date = formatCardDate(video.publishedAt);
	const kind = video.format === "short" ? "Short" : "Long-form";
	const duration =
		video.format === "long" && video.durationLabel
			? `<span class="duration">${escapeHtml(video.durationLabel)}</span>`
			: "";
	const loading = lazy ? `\n                loading="lazy"` : "";
	return `<a
            class="video"
            data-id="${escapeHtml(video.id)}"
            href="${escapeHtml(page)}"
            ><div class="still">
              <img
                alt=""
                width="480"
                height="360"${loading}
                src="https://i.ytimg.com/vi/${escapeHtml(video.id)}/hqdefault.jpg"
              /><span class="play" aria-hidden="true"
                ><svg class="play-mark"><use href="#icon-play" /></svg></span
              >${duration}
            </div>
            <p class="meta">${kind}${date ? ` · ${escapeHtml(date)}` : ""}</p>
            <h3>${escapeHtml(video.title)}</h3></a>`;
}

function replaceMarked(html, [start, end], inner) {
	const from = html.indexOf(start);
	const to = html.indexOf(end);
	if (from === -1 || to === -1 || to < from) {
		throw new Error(`Homepage is missing ${start} / ${end} markers`);
	}
	return `${html.slice(0, from + start.length)}\n${inner}\n            ${html.slice(to)}`;
}

function replaceAllCounts(html, total) {
	const [start, end] = MARKERS.count;
	const label = String(total);
	let next = html;
	let from = 0;
	while (true) {
		const open = next.indexOf(start, from);
		if (open === -1) {
			break;
		}
		const close = next.indexOf(end, open);
		if (close === -1) {
			break;
		}
		next = `${next.slice(0, open + start.length)}${label}${next.slice(close)}`;
		from = open + start.length + label.length + end.length;
	}
	return next;
}

function jsonLdVideos(videos, playlists) {
	return videos.map((video, index) => {
		const series = playlists.filter((playlist) => video.playlists.includes(playlist.id));
		const item = {
			"@type": "VideoObject",
			name: video.title,
			description: video.overview,
			thumbnailUrl: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
			uploadDate: toIsoDateTime(video.publishedAt),
			contentUrl: watchUrl(video.id).href,
			embedUrl: `https://www.youtube-nocookie.com/embed/${video.id}`,
			url: `${SITE_ORIGIN}/videos/${video.id}`,
		};
		if (video.duration) {
			item.duration = video.duration;
		}
		if (series.length === 1) {
			item.isPartOf = { "@type": "CreativeWorkSeries", name: series[0].title, url: series[0].url };
		} else if (series.length > 1) {
			item.isPartOf = series.map((playlist) => ({
				"@type": "CreativeWorkSeries",
				name: playlist.title,
				url: playlist.url,
			}));
		}
		return { "@type": "ListItem", position: index + 1, item };
	});
}

function renderJsonLd(catalog) {
	const longForm = catalog.videos
		.filter((video) => video.format === "long")
		.slice(0, HOMEPAGE_LONG_FORM);
	const payload = {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "Person",
				"@id": `${SITE_ORIGIN}/#person`,
				name: "Byron Wade",
				url: SITE_ORIGIN,
				jobTitle: "Master Plumber, Plumbing Educator & Author",
				worksFor: { "@type": "Organization", name: "Grassroots Plumbing" },
				hasCredential: [
					{
						"@type": "EducationalOccupationalCredential",
						credentialCategory: "license",
						name: "Georgia Master Plumber",
						recognizedBy: { "@type": "GovernmentOrganization", name: "State of Georgia" },
					},
					{
						"@type": "EducationalOccupationalCredential",
						credentialCategory: "license",
						name: "California C-36 Plumbing Contractor",
						recognizedBy: { "@type": "GovernmentOrganization", name: "State of California" },
					},
				],
				knowsAbout: [
					"Residential plumbing diagnostics",
					"Plumbing codes (IPC/UPC)",
					"PEX piping",
					"Water pressure & PRVs",
					"Drains & P-traps",
					"Venting",
					"Frozen pipes",
					"Water heaters",
					"Polybutylene",
					"Sewer gas",
					"Septic systems",
					"Plumbing education",
				],
				sameAs: [
					"https://www.youtube.com/@LeaksAndLogic",
					"https://www.instagram.com/byronwade",
					"https://www.linkedin.com/in/byronwade1",
					"https://github.com/byronwade",
					"https://x.com/byron_c_wade",
				],
			},
			{
				"@type": "Organization",
				"@id": `${SITE_ORIGIN}/#leaks-and-logic`,
				name: "Leaks & Logic",
				url: "https://www.youtube.com/@LeaksAndLogic",
				logo: `${SITE_ORIGIN}/leaks-and-logic.avif`,
				founder: { "@id": `${SITE_ORIGIN}/#person` },
				sameAs: [
					"https://www.youtube.com/@LeaksAndLogic",
					`https://www.youtube.com/channel/${CHANNEL_ID}`,
				],
			},
			{
				"@type": "WebSite",
				name: "Byron Wade",
				url: SITE_ORIGIN,
				publisher: { "@id": `${SITE_ORIGIN}/#person` },
			},
			{
				"@type": "ItemList",
				name: "Featured Leaks & Logic episodes",
				itemListElement: jsonLdVideos(longForm, catalog.playlists),
			},
			{
				"@type": "Book",
				"@id": `${SITE_ORIGIN}/books/plumbing-code-playbook`,
				name: "Plumbing Code Playbook",
				description:
					"An illustrated plumbing and code field guide. The drawing sits next to the rule.",
				inLanguage: "en",
				author: { "@id": `${SITE_ORIGIN}/#person` },
				creativeWorkStatus: "Forthcoming",
				url: `${SITE_ORIGIN}/books/plumbing-code-playbook`,
			},
			{
				"@type": "Book",
				"@id": `${SITE_ORIGIN}/books/the-trust-sale`,
				name: "The Trust Sale",
				alternativeHeadline:
					"How High-Pressure Selling Is Breaking the Trades and Why Human Honesty Will Win the AI Era",
				description: "A field book on selling home-service work without the pressure script.",
				inLanguage: "en",
				author: { "@id": `${SITE_ORIGIN}/#person` },
				creativeWorkStatus: "Forthcoming",
				bookFormat: ["Paperback", "EPUB", "Audio"],
				url: `${SITE_ORIGIN}/books/the-trust-sale`,
			},
		],
	};
	const json = scriptJson(payload).replace(/^/gm, "      ");
	return `    <script type="application/ld+json">\n${json}\n    </script>`;
}

/**
 * Same breakout escape as `components/common/json-ld.tsx`: a JSON string that
 * contains `</script>` must not close the inline script tag.
 */
function scriptJson(payload) {
	return JSON.stringify(payload, null, 2).replaceAll("<", "\\u003c");
}

// Channel chrome uses the page's inline SVG sprite, never Unicode arrow glyphs.
function arrowGlyphsToSvg(html) {
	return html.replaceAll(
		'<span aria-hidden="true">↗</span>',
		'<svg class="icon icon-out" aria-hidden="true"><use href="#icon-out" /></svg>'
	);
}

function patchHomepage(html, catalog) {
	const longForm = catalog.videos
		.filter((video) => video.format === "long")
		.slice(0, HOMEPAGE_LONG_FORM);
	const shorts = catalog.videos
		.filter((video) => video.format === "short")
		.slice(0, HOMEPAGE_SHORTS);
	const episodes = longForm
		.map((video, index) => videoCard(video, { lazy: index > 0 }))
		.join("\n          ");
	const shortCards = shorts.map((video) => videoCard(video, { lazy: true })).join("\n          ");
	let next = replaceMarked(html, MARKERS.episodes, `          ${episodes}`);
	next = replaceMarked(next, MARKERS.shorts, `          ${shortCards}`);
	next = replaceMarked(next, MARKERS.jsonld, renderJsonLd(catalog).trimEnd());
	return arrowGlyphsToSvg(replaceAllCounts(next, catalog.videos.length));
}

async function collectLiveCatalog(existing) {
	const apiKey = process.env.YOUTUBE_API_KEY?.trim();
	let found;
	let playlistMembership;
	let publicIds;
	let source = "feeds";
	let feedOwned = new Set();
	const shortIds = new Set(
		existing.videos.filter((video) => video.format === "short").map((video) => video.id)
	);
	if (apiKey) {
		const api = await collectApiVideos(apiKey);
		found = api.found;
		playlistMembership = api.playlistMembership;
		publicIds = api.publicIds;
		source = "api";
		feedOwned = new Set(publicIds);
	} else {
		const feeds = await collectFeedVideos();
		found = feeds.found;
		playlistMembership = feeds.playlistMembership;
		feedOwned = new Set(found.keys());
		const pages = await collectPublicPageIds();
		for (const id of pages.shortIds) {
			shortIds.add(id);
		}
		if (pages.authentic && acceptPublicAllowlist(pages.ids.size, existing.videos.length)) {
			publicIds = [...pages.ids];
			source = "public-pages";
			for (const id of publicIds) {
				if (!found.has(id)) {
					found.set(id, { id, title: "", publishedAt: "", description: "" });
				}
			}
		} else {
			console.warn("public channel pages failed; leaving the existing catalog unpruned");
			for (const video of existing.videos) {
				if (!found.has(video.id)) {
					found.set(video.id, {
						id: video.id,
						title: video.title ?? "",
						publishedAt: video.publishedAt ?? "",
						description: video.description || video.overview || "",
					});
				}
			}
			publicIds = [...found.keys()];
			source = "feeds-unpruned";
		}
	}

	const existingById = new Map(existing.videos.map((video) => [video.id, video]));
	const allowed = new Set(publicIds);
	const candidates = [];
	for (const [id, incoming] of found) {
		if (!allowed.has(id)) {
			continue;
		}
		const previous = existingById.get(id);
		const playlists = playlistMembership.get(id) ?? previous?.playlists ?? [];
		candidates.push({ id, incoming, previous, playlists });
	}

	const owned = [];
	for (const item of candidates) {
		if (item.previous || feedOwned.has(item.id)) {
			owned.push(item);
			continue;
		}
		const title = item.incoming.title || (await oembedOwned(item.id));
		if (!title) {
			continue;
		}
		item.incoming.title = item.incoming.title || title;
		owned.push(item);
	}

	const watchNeeded = owned.filter((item) =>
		needsWatchDetails(item.incoming, item.previous, item.playlists, shortIds)
	);
	const watched = await mapPool(watchNeeded, 4, async (item) => ({
		item,
		details: await watchDetails(item.id),
	}));
	for (const { item, details } of watched) {
		if (!details) {
			continue;
		}
		if (details.durationSeconds) {
			item.incoming.durationSeconds = details.durationSeconds;
		}
		if (details.description && !item.incoming.description) {
			item.incoming.description = details.description;
		}
		if (details.tags?.length) {
			item.incoming.tags = details.tags;
		}
		if (details.title && !item.incoming.title) {
			item.incoming.title = details.title;
		}
	}

	const videos = [];
	for (const { incoming, previous, playlists } of owned) {
		if (!incoming.title) {
			incoming.title = previous?.title || (await oembedTitle(incoming.id));
			if (!incoming.title) {
				continue;
			}
		}
		if (!incoming.description && previous?.description) {
			incoming.description = previous.description;
		}
		if (!incoming.publishedAt) {
			incoming.publishedAt = previous?.publishedAt;
		}
		videos.push(mergeVideo(previous, incoming, playlists));
	}
	videos.sort(byPublishedThenId);
	return { catalog: catalogShape(videos), source, publicIds };
}

function rejectEmptyCatalogReplacement(existing, next) {
	if (existing.videos.length > 0 && next.videos.length === 0) {
		throw new Error("refusing to replace a non-empty catalog with zero videos");
	}
}

function catalogDiff(previous, next) {
	const before = new Set(previous.videos.map((video) => video.id));
	const after = new Set(next.videos.map((video) => video.id));
	const added = [...after].filter((id) => !before.has(id));
	const removed = [...before].filter((id) => !after.has(id));
	return { added, removed, total: next.videos.length };
}

async function githubJson(url, token, init = {}) {
	const response = await fetchResponse(url, {
		...init,
		headers: {
			accept: "application/vnd.github+json",
			authorization: `Bearer ${token}`,
			"x-github-api-version": "2022-11-28",
			"user-agent": "byronwade.com youtube-sync",
			...init.headers,
		},
	});
	const text = await response.text();
	if (!response.ok) {
		throw new Error(`GitHub ${url} answered ${response.status}: ${text.slice(0, 240)}`);
	}
	return text ? JSON.parse(text) : {};
}

/**
 * @param {{
 *   deleted?: string[];
 *   files: { content: string; path: string }[];
 *   message: string;
 *   token: string;
 * }} params
 */
async function commitCatalogToGithub({ files, deleted = [], message, token }) {
	const owner = process.env.GITHUB_SYNC_OWNER || "byronwade";
	const repo = process.env.GITHUB_SYNC_REPO || "byronwade.com";
	const branch = process.env.GITHUB_SYNC_BRANCH || "main";
	const api = `https://api.github.com/repos/${owner}/${repo}`;
	const ref = await githubJson(`${api}/git/ref/heads/${branch}`, token);
	const sha = ref.object?.sha;
	if (typeof sha !== "string") {
		throw new Error("GitHub ref is missing a commit SHA");
	}
	const commit = await githubJson(`${api}/git/commits/${sha}`, token);
	const blobs = await Promise.all(
		files.map(async (file) => {
			const blob = await githubJson(`${api}/git/blobs`, token, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ content: file.content, encoding: "utf-8" }),
			});
			return { path: file.path, sha: blob.sha, mode: "100644", type: "blob" };
		})
	);
	const removals = deleted.map((path) => ({
		path,
		sha: null,
		mode: "100644",
		type: "blob",
	}));
	const tree = await githubJson(`${api}/git/trees`, token, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ base_tree: commit.tree.sha, tree: [...blobs, ...removals] }),
	});
	const created = await githubJson(`${api}/git/commits`, token, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ message, tree: tree.sha, parents: [sha] }),
	});
	await githubJson(`${api}/git/refs/heads/${branch}`, token, {
		method: "PATCH",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ sha: created.sha }),
	});
	return created.sha;
}

async function runSync({ write = true, fromCatalog = false } = {}) {
	const existing = await readCatalog();
	const live = fromCatalog
		? { catalog: existing, source: "catalog", publicIds: existing.videos.map((video) => video.id) }
		: await collectLiveCatalog(existing);
	const nextVideos = attachFullEpisodes(
		live.catalog.videos.map((video) => mergeVideo(video, video, video.playlists))
	);
	const catalog = catalogShape(nextVideos);
	rejectEmptyCatalogReplacement(existing, catalog);
	const homepage = patchHomepage(await readFile(HOMEPAGE_URL, "utf8"), catalog);
	const posts = await syncEpisodePosts(catalog.videos, { write });
	const files = [
		{ path: "content/youtube/videos.json", content: serializeCatalog(catalog) },
		{ path: "public/channel/index.html", content: homepage },
		...posts.written,
	];
	if (write) {
		await writeFile(CATALOG_URL, serializeCatalog(catalog));
		await writeFile(HOMEPAGE_URL, homepage);
	}
	const diff = catalogDiff(existing, catalog);
	return {
		...diff,
		catalog,
		files,
		removedPosts: posts.removed,
		source: live.source,
		changed:
			serializeCatalog(existing) !== serializeCatalog(catalog) ||
			actionableRemovedPosts(posts.removed).length > 0,
	};
}

async function runCron() {
	const result = await runSync({ write: false });
	const token = process.env.GITHUB_SYNC_TOKEN?.trim();
	const plan = cronPublishPlan({
		changed: result.changed,
		token,
	});
	let committed = false;
	if (plan.action === "github" && token) {
		await commitCatalogToGithub({
			files: result.files,
			deleted: actionableRemovedPosts(result.removedPosts).map((name) => `content/blog/${name}`),
			message: `chore(youtube): sync public catalog (${result.total} videos)`,
			token,
		});
		committed = true;
	}
	return {
		added: result.added,
		removed: result.removed,
		total: result.total,
		committed,
		source: result.source,
		persist: plan.persist,
	};
}

async function main() {
	if (process.argv.includes("--cron")) {
		process.stdout.write(`${JSON.stringify(await runCron())}\n`);
		return;
	}
	const fromCatalog = process.argv.includes("--from-catalog");
	const result = await runSync({ write: true, fromCatalog });
	console.log(
		`Wrote ${result.total} videos (${result.source}). added=${result.added.length} removed=${result.removed.length}`
	);
	if (result.removedPosts.length > 0) {
		console.log(`Pruned episode posts: ${result.removedPosts.join(", ")}`);
	}
}

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);
if (isDirectRun) {
	main().catch((error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	});
}

export {
	acceptPublicAllowlist,
	attachFullEpisodes,
	collectLiveCatalog,
	commitCatalogToGithub,
	cronPublishPlan,
	episodeSlug,
	extractLinkedVideoId,
	fetchText,
	firstParagraph,
	HOMEPAGE_LONG_FORM,
	inferFormat,
	isChannelListingPage,
	keepPublicVideos,
	mergeVideo,
	needsWatchDetails,
	overviewFromDescription,
	parseChapters,
	patchHomepage,
	rejectEmptyCatalogReplacement,
	requestLabel,
	runSync,
	SERVER_ERROR_RETRIES,
	scriptJson,
	serializeCatalog,
	shortOverviewFallback,
	syncEpisodePosts,
	toIsoDateTime,
};
