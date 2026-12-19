import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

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

test("the catalog holds 21 public videos, 3 long-form, and 3 playlists", () => {
	const catalog = getYoutubeCatalog();
	const videos = getYoutubeVideos();
	assert.equal(videos.length, 21);
	assert.equal(getLongFormVideos().length, 3);
	assert.equal(catalog.playlists.length, 3);
	assert.equal(catalog.channel.id, "UCF9VyM1_XVkYiZ0eK-QRd5Q");
	assert.deepEqual(
		videos.filter((video) => video.format === "short").map((video) => video.id),
		[
			"2tti5OUZqI4",
			"HL_CQUKALz0",
			"j_suWgQXNMU",
			"nYF3mO-rh4s",
			"cfJo4uyYe98",
			"SfRJHjvyQAw",
			"STNXRWtqYks",
			"KTtQ2xMpWOU",
			"3dv7vZCyhzQ",
			"dmDzwSLeHPc",
			"CNwXNtBrNt4",
			"Wczqj3_qGQ0",
			"F2iPtZVYYOY",
			"awtPOi3ilHI",
			"MiN6kTN_Qcw",
			"HMX5fatGUv8",
			"8TpwmH0DZ10",
			"_c6KCfH2_Vw",
		]
	);
});

test("pagination and search stay usable as the catalog grows", () => {
	const videos = getYoutubeVideos();
	assert.equal(VIDEO_PAGE_SIZE, 24);
	assert.equal(paginateVideos(videos, 1).length, videos.length);
	const pex = filterVideos(videos, "all", "hot-water PEX");
	assert.equal(
		pex.some((video) => video.id === "UlqhvQU4y0o"),
		true
	);
	assert.equal(filterVideos(videos, "long", "").length, 3);
	assert.ok(videoPageUrl("QiTK1oCUnjQ").endsWith("/videos/QiTK1oCUnjQ"));
});
