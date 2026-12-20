import assert from "node:assert/strict";
import { test } from "node:test";
import { inferFormat, keepPublicVideos, mergeVideo } from "../scripts/sync-youtube.mjs";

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
