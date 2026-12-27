import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "vitest";

const ROOT = new URL("../", import.meta.url);
const DETAIL_PLAYER = /<YoutubePlayer\b[\s\S]*?\n\s*\/>/;

test("video navigation remounts the click-to-play facade for each video", async () => {
	const detail = await readFile(new URL("src/routes/videos.$id.tsx", ROOT), "utf8");
	const player = detail.match(DETAIL_PLAYER)?.[0];
	assert.ok(player, "The video detail route should render the canonical player");
	assert.ok(player.includes("key={video.id}"), "Playback state belongs to one video ID");
	assert.ok(player.includes("videoId={video.id}"));
});

test("the videos catalog drops duplicate labels and uses a compact search rail", async () => {
	const page = await readFile(new URL("src/routes/videos.index.tsx", ROOT), "utf8");
	const catalog = await readFile(new URL("src/components/videos/video-catalog.tsx", ROOT), "utf8");
	const detail = await readFile(new URL("src/routes/videos.$id.tsx", ROOT), "utf8");
	assert.equal(page.includes('kicker="Videos"'), false);
	assert.equal(page.includes("catalog-page"), true);
	assert.equal(page.includes("Subscribe on YouTube"), true);
	assert.equal(page.includes("ArrowUpRight"), true);
	assert.equal(page.includes("leaksAndLogic"), false);
	assert.equal(catalog.includes('eyebrow="Episodes"'), false);
	assert.equal(catalog.includes("uppercase"), false);
	assert.equal(catalog.includes("sr-only"), true);
	assert.equal(catalog.includes("Search episodes & shorts..."), true);
	assert.equal(catalog.includes("video-filter-rail"), true);
	assert.equal(catalog.includes("-m-1.5"), true);
	assert.equal(catalog.includes("p-1.5"), true);
	assert.equal(catalog.includes("inputRef.current?.focus()"), true);
	assert.equal(catalog.includes("searchRef.current?.focus()"), true);
	assert.equal(catalog.includes("video-card"), true);
	assert.equal(catalog.includes("hidden={index >= visibleCount}"), true);
	assert.equal(catalog.includes("videos={groups.long}"), true);
	assert.equal(catalog.includes("videos={groups.short}"), true);
	assert.equal(catalog.includes("videoFormatLabel"), false);
	assert.equal(detail.includes("kicker="), false);
	assert.equal(detail.includes("video-detail"), true);
	assert.equal(detail.includes("Watch the full episode"), true);
	assert.equal(detail.includes("FullEpisodeCard"), true);
	assert.equal(detail.includes('type: "video.other"'), true);
});
