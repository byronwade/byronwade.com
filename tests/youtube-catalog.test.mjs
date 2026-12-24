import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { HOMEPAGE_LONG_FORM } from "../scripts/sync-youtube.mjs";

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/lib/")) {
			return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const {
	VIDEO_PAGE_SIZE,
	filterVideos,
	getLongFormVideos,
	getYoutubeCatalog,
	getYoutubeVideos,
	paginateVideos,
	videoPageUrl,
} = await import("../lib/youtube.ts");

const VIDEO_ID = /^[\w-]{11}$/;
const HTTP_URL = /https?:\/\//i;
const PRUNED = new Set([
	"QiTK1oCUnjQ",
	"HL_CQUKALz0",
	"CNwXNtBrNt4",
	"KTtQ2xMpWOU",
	"awtPOi3ilHI",
	"cfJo4uyYe98",
]);

test("the catalog holds public long-form and Shorts with unique valid ids", () => {
	const catalog = getYoutubeCatalog();
	const videos = getYoutubeVideos();
	const longs = getLongFormVideos();
	const shorts = videos.filter((video) => video.format === "short");
	assert.ok(longs.length >= 1, "at least one long-form episode");
	assert.ok(shorts.length >= 1, "at least one Short");
	assert.equal(catalog.channel.id, "UCF9VyM1_XVkYiZ0eK-QRd5Q");
	assert.ok(catalog.playlists.length >= 1);
	const ids = videos.map((video) => video.id);
	assert.equal(new Set(ids).size, ids.length);
	for (const video of videos) {
		assert.match(video.id, VIDEO_ID);
		assert.ok(video.title.trim());
		assert.ok(video.overview.trim());
		assert.equal(HTTP_URL.test(video.overview), false, video.id);
		assert.ok(video.publishedAt);
		assert.equal(PRUNED.has(video.id), false, video.id);
	}
	assert.ok(ids.includes("LNaVrshPBxU"));
	assert.ok(ids.includes("6vpSebms0B0"));
});

test("pagination and search stay usable as the catalog grows", () => {
	const videos = getYoutubeVideos();
	assert.equal(VIDEO_PAGE_SIZE, 24);
	assert.equal(paginateVideos(videos, 1).length, Math.min(videos.length, VIDEO_PAGE_SIZE));
	const pex = filterVideos(videos, "all", "hot-water PEX");
	assert.equal(
		pex.some((video) => video.id === "UlqhvQU4y0o"),
		true
	);
	assert.equal(filterVideos(videos, "long", "").length, getLongFormVideos().length);
	assert.ok(videoPageUrl("LNaVrshPBxU").endsWith("/videos/LNaVrshPBxU"));
});

test("the channel homepage lists the current catalog", async () => {
	const html = await readFile(new URL("../public/channel/index.html", import.meta.url), "utf8");
	const videos = getYoutubeVideos();
	const longs = getLongFormVideos();
	assert.ok(
		html.includes(`<!-- YOUTUBE_COUNT_START -->${videos.length}<!-- YOUTUBE_COUNT_END -->`)
	);
	// The homepage shows the newest long-form episodes; /videos lists the rest.
	assert.equal((HOMEPAGE_LONG_FORM - 1) % 2, 0, "lead card plus full rows of two");
	for (const video of longs.slice(0, HOMEPAGE_LONG_FORM)) {
		assert.ok(html.includes(`data-id="${video.id}"`), video.id);
		assert.ok(html.includes(`href="/videos/${video.id}"`), video.id);
	}
	assert.equal(html.includes("QiTK1oCUnjQ"), false);
	assert.equal(html.includes("HL_CQUKALz0"), false);
});
