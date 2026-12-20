import assert from "node:assert/strict";
import { test } from "node:test";
import {
	acceptPublicAllowlist,
	cronPublishPlan,
	inferFormat,
	isChannelListingPage,
	keepPublicVideos,
	mergeVideo,
	needsWatchDetails,
	requestLabel,
	scriptJson,
} from "../scripts/sync-youtube.mjs";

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
