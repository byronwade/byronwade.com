import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "vitest";
import {
	acceptPublicAllowlist,
	collectLiveCatalog,
	cronPublishPlan,
	fetchText,
	inferFormat,
	isChannelListingPage,
	keepPublicVideos,
	mergeVideo,
	needsWatchDetails,
	rejectEmptyCatalogReplacement,
	requestLabel,
	runSync,
	SERVER_ERROR_RETRIES,
	scriptJson,
	syncEpisodePosts,
	toIsoDateTime,
} from "../scripts/sync-youtube.mjs";

const CHANNEL_ID = "UCF9VyM1_XVkYiZ0eK-QRd5Q";
const FEED_URL = "https://www.youtube.com/feeds/videos.xml?channel_id=UCF9VyM1_XVkYiZ0eK-QRd5Q";
const RSS_RETRY_OPTIONS = {
	fallbackServerError: true,
	retries: SERVER_ERROR_RETRIES,
	retryDelayMs: 0,
};
const EMPTY_CATALOG_MESSAGE = /refusing to replace a non-empty catalog/;

function htmlResponse(status, body = "") {
	return new Response(body, { status, headers: { "content-type": "text/html" } });
}

function listingHtml(videoId) {
	return `${"x".repeat(600)} ${CHANNEL_ID} LeaksAndLogic "videoId":"${videoId}"`;
}

function youtubeFeedsDownPagesInvalid(input) {
	const href = String(input);
	if (href.includes("/feeds/videos.xml")) {
		return Promise.resolve(htmlResponse(503));
	}
	return Promise.resolve(htmlResponse(200, "<html>consent</html>"));
}

function restoreYoutubeKey(previousKey) {
	if (previousKey === undefined) {
		delete process.env.YOUTUBE_API_KEY;
	} else {
		process.env.YOUTUBE_API_KEY = previousKey;
	}
}

test("a Short in another playlist is still a Short", () => {
	assert.equal(inferFormat(["PLaEGJt1i4UiY", "PLKemtKJnHNoQ"]), "short");
	assert.equal(inferFormat(["PLaEGJt1i4UiY"]), "short");
	assert.equal(inferFormat(["PLKemtKJnHNoQ"]), "long");
});

test("sync keeps only videos that are still public", () => {
	const existing = [
		{
			id: "QiTK1oCUnjQ",
			title: "Frozen Pipes",
			publishedAt: "2026-12-16T13:00:00Z",
			format: "long",
			playlists: ["PLKemtKJnHNoQ"],
			overview: "Frozen Pipes",
		},
		{
			id: "2tti5OUZqI4",
			title: "Recirculation loop",
			publishedAt: "2026-12-18T00:00:00Z",
			format: "short",
			playlists: ["PLaEGJt1i4UiY"],
			overview: "Recirculation loop",
		},
	];
	const merged = keepPublicVideos(existing, ["2tti5OUZqI4"]);
	assert.deepEqual(
		merged.map((video) => video.id),
		["2tti5OUZqI4"]
	);
});

test("a feed refresh keeps duration and overview when the feed omits them", () => {
	const existing = {
		id: "UlqhvQU4y0o",
		title: "Why Hot-Water PEX Leaks Keep Coming Back | A Master Plumber's Investigation",
		publishedAt: "2026-12-13T20:38:00Z",
		duration: "PT28M50S",
		format: "long",
		playlists: ["PLKemtKJnHNoQ"],
		overview: "Authored overview",
	};
	const next = mergeVideo(
		existing,
		{ id: "UlqhvQU4y0o", title: "Updated title", publishedAt: "2026-12-13T20:38:00Z" },
		["PLKemtKJnHNoQ"]
	);
	assert.equal(next.overview, "Authored overview");
	assert.equal(next.duration, "PT28M50S");
	assert.equal(next.format, "long");
	assert.deepEqual(next.playlists, ["PLKemtKJnHNoQ"]);
	assert.equal(next.title, "Updated title");
});

test("description links to the apex are rewritten to the served www origin", () => {
	const next = mergeVideo(
		undefined,
		{
			id: "abc12345678",
			title: "Weak shower",
			description: "Intro.\n\nMore at https://byronwade.com. See https://byronwade.com/contact",
		},
		[]
	);
	assert.equal(
		next.description,
		"Intro.\n\nMore at https://www.byronwade.com. See https://www.byronwade.com/contact"
	);
});

test("request errors never include the YouTube API key", () => {
	const url = new URL("https://www.googleapis.com/youtube/v3/videos?key=secret-key&id=abc");
	assert.equal(requestLabel(url), "https://www.googleapis.com/youtube/v3/videos");
	assert.equal(requestLabel(url).includes("secret-key"), false);
});

test("a thin or consent public page cannot replace the catalog", () => {
	assert.equal(isChannelListingPage(""), false);
	assert.equal(isChannelListingPage("<html>consent</html>"), false);
	assert.equal(
		isChannelListingPage(`${"x".repeat(600)} UCF9VyM1_XVkYiZ0eK-QRd5Q LeaksAndLogic /videos`),
		true
	);
	assert.equal(acceptPublicAllowlist(0, 32), false);
	assert.equal(acceptPublicAllowlist(3, 32), false);
	assert.equal(acceptPublicAllowlist(31, 32), true);
	assert.equal(acceptPublicAllowlist(32, 32), true);
});

test("watch pages are skipped when duration is already known or the video is a Short", () => {
	assert.equal(
		needsWatchDetails({ id: "aaaaaaaaaaa" }, { duration: "PT12M" }, [], new Set()),
		false
	);
	assert.equal(needsWatchDetails({ id: "bbbbbbbbbbb" }, null, ["PLaEGJt1i4UiY"], new Set()), false);
	assert.equal(needsWatchDetails({ id: "ccccccccccc" }, null, [], new Set(["ccccccccccc"])), false);
	assert.equal(needsWatchDetails({ id: "ddddddddddd" }, null, ["PLKemtKJnHNoQ"], new Set()), true);
});

test("homepage JSON-LD cannot break out of its script tag", () => {
	const payload = { name: "</script><img src=x onerror=alert(1)>" };
	const json = scriptJson(payload);
	assert.equal(json.includes("</script>"), false);
	assert.equal(json.includes("<img"), false);
	assert.equal(json.includes("\\u003c/script>"), true);
});

test("a deploy hook is not a catalog publish path", () => {
	assert.deepEqual(cronPublishPlan({ changed: false, token: "tok" }), {
		action: "none",
		persist: null,
	});
	assert.equal(cronPublishPlan({ changed: true, token: "tok" }).action, "github");
	const blocked = cronPublishPlan({ changed: true, token: "" });
	assert.equal(blocked.action, "blocked");
	assert.equal(blocked.persist.includes("GITHUB_SYNC_TOKEN"), true);
});

test("RSS 503 is retried before the feed is accepted", async () => {
	const realFetch = globalThis.fetch;
	let attempts = 0;
	globalThis.fetch = () => {
		attempts += 1;
		if (attempts <= SERVER_ERROR_RETRIES) {
			return Promise.resolve(htmlResponse(503));
		}
		return Promise.resolve(
			new Response(
				"<feed><entry><yt:videoId>aaaaaaaaaaa</yt:videoId><title>T</title><published>2026-01-01T00:00:00Z</published></entry></feed>",
				{ status: 200 }
			)
		);
	};
	try {
		const result = await fetchText(FEED_URL, undefined, RSS_RETRY_OPTIONS);
		assert.equal(attempts, SERVER_ERROR_RETRIES + 1);
		assert.equal(result.status, 200);
		assert.equal(result.text?.includes("aaaaaaaaaaa"), true);
	} finally {
		globalThis.fetch = realFetch;
	}
});

test("persistent RSS 503 falls back instead of throwing", async () => {
	const realFetch = globalThis.fetch;
	let attempts = 0;
	globalThis.fetch = () => {
		attempts += 1;
		return Promise.resolve(htmlResponse(503));
	};
	try {
		const result = await fetchText(FEED_URL, undefined, RSS_RETRY_OPTIONS);
		assert.equal(attempts, SERVER_ERROR_RETRIES + 1);
		assert.equal(result.status, 503);
		assert.equal(result.text, null);
	} finally {
		globalThis.fetch = realFetch;
	}
});

test("persistent RSS 503 falls back to the public channel pages", async () => {
	const previousKey = process.env.YOUTUBE_API_KEY;
	delete process.env.YOUTUBE_API_KEY;
	const realFetch = globalThis.fetch;
	const video = {
		id: "aaaaaaaaaaa",
		title: "Existing episode",
		publishedAt: "2026-01-01T00:00:00Z",
		duration: "PT12M",
		durationLabel: "12:00",
		format: "long",
		playlists: ["PLKemtKJnHNoQ"],
		overview: "Existing episode",
	};
	globalThis.fetch = (input) => {
		const href = String(input);
		if (href.includes("/feeds/videos.xml")) {
			return Promise.resolve(htmlResponse(503));
		}
		if (href.includes("/@LeaksAndLogic/")) {
			return Promise.resolve(htmlResponse(200, listingHtml(video.id)));
		}
		return Promise.resolve(htmlResponse(404));
	};
	try {
		const live = await collectLiveCatalog({
			channel: {
				id: CHANNEL_ID,
				name: "Leaks & Logic",
				handle: "@LeaksAndLogic",
				url: "https://www.youtube.com/@LeaksAndLogic",
			},
			playlists: [],
			videos: [video],
		});
		assert.equal(live.source, "public-pages");
		assert.equal(live.catalog.videos.length, 1);
		assert.equal(live.catalog.videos[0]?.id, video.id);
	} finally {
		globalThis.fetch = realFetch;
		restoreYoutubeKey(previousKey);
	}
});

async function assertFeedFetchFallback(errorName, expectedStatus) {
	const realFetch = globalThis.fetch;
	let attempts = 0;
	globalThis.fetch = () => {
		attempts += 1;
		return Promise.reject(Object.assign(new Error("fetch failed"), { name: errorName }));
	};
	try {
		const result = await fetchText(FEED_URL, undefined, RSS_RETRY_OPTIONS);
		assert.equal(attempts, SERVER_ERROR_RETRIES + 1);
		assert.equal(result.status, expectedStatus);
		assert.equal(result.text, null);
	} finally {
		globalThis.fetch = realFetch;
	}
}

test("RSS timeout errors fall back after retries instead of aborting", async () => {
	await assertFeedFetchFallback("TimeoutError", "timeout");
});

test("RSS abort errors fall back after retries instead of aborting", async () => {
	await assertFeedFetchFallback("AbortError", "aborted");
});

test("RSS 503 plus failed public pages keeps the existing catalog", async () => {
	const previousKey = process.env.YOUTUBE_API_KEY;
	delete process.env.YOUTUBE_API_KEY;
	const realFetch = globalThis.fetch;
	const video = {
		id: "aaaaaaaaaaa",
		title: "Existing episode",
		publishedAt: "2026-01-01T00:00:00Z",
		duration: "PT12M",
		durationLabel: "12:00",
		format: "long",
		playlists: ["PLKemtKJnHNoQ"],
		overview: "Existing episode",
	};
	globalThis.fetch = youtubeFeedsDownPagesInvalid;
	try {
		const live = await collectLiveCatalog({
			channel: {
				id: CHANNEL_ID,
				name: "Leaks & Logic",
				handle: "@LeaksAndLogic",
				url: "https://www.youtube.com/@LeaksAndLogic",
			},
			playlists: [],
			videos: [video],
		});
		assert.equal(live.source, "feeds-unpruned");
		assert.equal(live.catalog.videos.length, 1);
		assert.equal(live.catalog.videos[0]?.id, video.id);
		assert.equal(live.catalog.videos[0]?.title, video.title);
	} finally {
		globalThis.fetch = realFetch;
		restoreYoutubeKey(previousKey);
	}
});

test("RSS 503 plus failed public pages leave catalog files and episode posts untouched", async () => {
	const previousKey = process.env.YOUTUBE_API_KEY;
	delete process.env.YOUTUBE_API_KEY;
	const realFetch = globalThis.fetch;
	const catalogUrl = new URL("../content/youtube/videos.json", import.meta.url);
	const homepageUrl = new URL("../public/channel/index.html", import.meta.url);
	const blogDir = new URL("../content/blog/", import.meta.url);
	const catalogBefore = await readFile(catalogUrl, "utf8");
	const homepageBefore = await readFile(homepageUrl, "utf8");
	const existingIds = JSON.parse(catalogBefore).videos.map((video) => video.id);
	const episodeNames = (await readdir(fileURLToPath(blogDir))).filter((name) =>
		name.startsWith("episode-")
	);
	assert.ok(episodeNames.length > 0, "fixture episode posts exist");
	const episodeSnapshots = await Promise.all(
		episodeNames.map(async (name) => [name, await readFile(new URL(name, blogDir), "utf8")])
	);
	const episodesBefore = new Map(episodeSnapshots);
	globalThis.fetch = youtubeFeedsDownPagesInvalid;
	try {
		const result = await runSync({ write: false });
		assert.equal(result.source, "feeds-unpruned");
		assert.equal(result.removed.length, 0);
		assert.deepEqual(result.removedPosts, [], "failed feeds must not prune live episode posts");
		assert.deepEqual(
			result.catalog.videos.map((video) => video.id),
			existingIds
		);
		assert.equal(await readFile(catalogUrl, "utf8"), catalogBefore);
		assert.equal(await readFile(homepageUrl, "utf8"), homepageBefore);
		const episodeNamesAfter = (await readdir(fileURLToPath(blogDir))).filter((name) =>
			name.startsWith("episode-")
		);
		assert.deepEqual([...episodeNamesAfter].sort(), [...episodeNames].sort());
		const episodeAfter = await Promise.all(
			episodeNames.map(async (name) => [name, await readFile(new URL(name, blogDir), "utf8")])
		);
		for (const [name, content] of episodeAfter) {
			assert.equal(content, episodesBefore.get(name));
		}
	} finally {
		globalThis.fetch = realFetch;
		restoreYoutubeKey(previousKey);
	}
});

test("a non-empty catalog is never replaced with zero videos", () => {
	assert.throws(
		() => rejectEmptyCatalogReplacement({ videos: [{ id: "aaaaaaaaaaa" }] }, { videos: [] }),
		EMPTY_CATALOG_MESSAGE
	);
	assert.doesNotThrow(() =>
		rejectEmptyCatalogReplacement(
			{ videos: [{ id: "aaaaaaaaaaa" }] },
			{ videos: [{ id: "aaaaaaaaaaa" }] }
		)
	);
});

test("the redirected outdoor-faucet episode dump is gone; write:false does not revive it", async () => {
	const retired =
		"episode-why-your-outdoor-faucet-sprays-water-hose-bibb-vacuum-breaker-explained.md";
	const catalog = JSON.parse(
		await readFile(new URL("../content/youtube/videos.json", import.meta.url), "utf8")
	);
	const { removed } = await syncEpisodePosts(catalog.videos, { write: false });
	assert.equal(removed.includes(retired), false);
	const names = await readdir(fileURLToPath(new URL("../content/blog/", import.meta.url)));
	assert.equal(names.includes(retired), false);
});

test("date-only publishedAt values become full ISO-8601 datetimes with a timezone", () => {
	assert.equal(toIsoDateTime("2026-12-17"), "2026-12-17T12:00:00Z");
	assert.equal(toIsoDateTime("2026-12-17T14:00:33Z"), "2026-12-17T14:00:33Z");
	const next = mergeVideo(
		null,
		{ id: "aaaaaaaaaaa", title: "A Short", publishedAt: "2026-12-17" },
		["PLaEGJt1i4UiY"]
	);
	assert.equal(next.publishedAt, "2026-12-17T12:00:00Z");
});
