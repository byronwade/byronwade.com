import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import {
	attachFullEpisodes,
	extractLinkedVideoId,
	firstParagraph,
	overviewFromDescription,
	shortOverviewFallback,
} from "../scripts/sync-youtube.mjs";

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/lib/")) {
			return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const { generateMetadata, generateVideoObjectStructuredData } = await import("../lib/seo.ts");
const { renderLlmsFullTxt, renderLlmsTxt } = await import("../lib/llms-txt.ts");
const { GET: feedGet } = await import("../app/feed.xml/route.ts");
const { displayVideoTitle, getYoutubeVideo, getYoutubeVideos } = await import("../lib/youtube.ts");

const BARE_SHORTS = [
	"7Mi6NSy-OCo",
	"hhb-uSEi0Po",
	"Z9_CVCW4SHw",
	"9p9X5wftEMw",
	"aI1hGsHodk8",
	"aQ-5HlMXC5Q",
];
const URL_IN_TEXT = /https?:\/\//i;
const YOUTUBE_WATCH = /youtube\.com\/watch/i;
const CLIP_FROM_TRAP = /clip from How a P-Trap Can Fail/;

const trapDescription = "Full video: https://www.youtube.com/watch?v=X7WK43rkMis";
const pexDescription =
	"Full video: https://www.youtube.com/watch?v=UlqhvQU4y0o\nGeneral info only.\n#plumbing #PEX #Shorts";

test("Full video lines yield a catalog id and no URL in the overview", () => {
	assert.equal(extractLinkedVideoId(trapDescription), "X7WK43rkMis");
	assert.equal(extractLinkedVideoId(pexDescription), "UlqhvQU4y0o");
	assert.equal(
		extractLinkedVideoId("Watch the full video: https://youtu.be/X7WK43rkMis"),
		"X7WK43rkMis"
	);
	assert.equal(overviewFromDescription(trapDescription), "");
	assert.equal(overviewFromDescription(pexDescription), "");
	assert.equal(
		firstParagraph(pexDescription, "How can PEX have a 50-year projection and still fail?"),
		"How can PEX have a 50-year projection and still fail?"
	);
	assert.equal(URL_IN_TEXT.test(firstParagraph(pexDescription, "fallback")), false);
});

test("prose before a Full video line is kept, without the URL, disclaimer, or hashtags", () => {
	const description =
		"Pipes that bang, a relief valve that drips.\nFull video: https://www.youtube.com/watch?v=LNaVrshPBxU\nThe narration is an AI clone of my own voice.\n#shorts #plumbing";
	assert.equal(overviewFromDescription(description), "Pipes that bang, a relief valve that drips.");
	assert.equal(extractLinkedVideoId(description), "LNaVrshPBxU");
});

test("a Short with only a Full video line gets a title-based fallback and fullVideoId", () => {
	const episode = {
		id: "X7WK43rkMis",
		title: "How a P-Trap Can Fail Even When Your Sink Drains Perfectly",
		publishedAt: "2026-01-01T00:00:00Z",
		format: "long",
		playlists: ["PLKemtKJnHNoQ"],
		overview: "A long-form episode about trap seals.",
		description: "A long-form episode about trap seals.",
	};
	const clip = {
		id: "7Mi6NSy-OCo",
		title: "How Deep Should the Water in a P-Trap Be?",
		publishedAt: "2026-12-23T14:00:07Z",
		format: "short",
		playlists: ["PLaEGJt1i4UiY"],
		overview: "How Deep Should the Water in a P-Trap Be?",
		description: trapDescription,
	};
	const [short] = attachFullEpisodes([clip, episode]);
	assert.equal(short.fullVideoId, "X7WK43rkMis");
	assert.equal(URL_IN_TEXT.test(short.overview), false);
	assert.equal(short.overview, shortOverviewFallback(clip.title, episode.title));
	assert.match(short.overview, CLIP_FROM_TRAP);
});

test("linked ids outside the catalog are not stored as fullVideoId", () => {
	const clip = {
		id: "aaaaaaaaaaa",
		title: "A stray Short",
		publishedAt: "2026-01-01T00:00:00Z",
		format: "short",
		playlists: ["PLaEGJt1i4UiY"],
		overview: "A stray Short",
		description: "Full video: https://www.youtube.com/watch?v=bbbbbbbbbbb",
	};
	const [next] = attachFullEpisodes([clip]);
	assert.equal(next.fullVideoId, undefined);
	assert.equal(URL_IN_TEXT.test(next.overview), false);
	assert.equal(next.overview, shortOverviewFallback(clip.title));
});

test("catalog Shorts that started as Full video URLs never leak a URL into overview, meta, llms, or the feed", async () => {
	for (const id of BARE_SHORTS) {
		const video = getYoutubeVideo(id);
		assert.ok(video, id);
		assert.equal(video.format, "short");
		assert.ok(video.fullVideoId, `${id} should link a catalog episode`);
		assert.ok(getYoutubeVideo(video.fullVideoId), `${id} fullVideoId must exist`);
		assert.equal(URL_IN_TEXT.test(video.overview), false, `${id} overview: ${video.overview}`);
		assert.equal(YOUTUBE_WATCH.test(video.overview), false, id);
		const meta = generateMetadata({
			title: video.title,
			description: video.overview,
			type: "video.other",
		});
		assert.equal(meta.openGraph.type, "video.other");
		assert.equal(URL_IN_TEXT.test(meta.description), false, id);
		assert.equal(URL_IN_TEXT.test(meta.openGraph.description), false, id);
		assert.equal(URL_IN_TEXT.test(meta.twitter.description), false, id);
		const jsonLd = generateVideoObjectStructuredData(video);
		assert.equal(URL_IN_TEXT.test(String(jsonLd.description)), false, id);
	}
	const llms = await renderLlmsFullTxt();
	for (const id of BARE_SHORTS) {
		const video = getYoutubeVideo(id);
		const heading = displayVideoTitle(video.title);
		assert.ok(llms.includes(heading));
		assert.equal(heading.endsWith("#Shorts"), false);
		const start = llms.indexOf(`### ${heading}`);
		const next = llms.indexOf("\n### ", start + 1);
		const block = llms.slice(start, next === -1 ? undefined : next);
		const overviewLine = block
			.split("\n")
			.find((line) => line && !line.startsWith("#") && !line.startsWith("-"));
		assert.ok(overviewLine, id);
		assert.equal(URL_IN_TEXT.test(overviewLine), false, `${id}: ${overviewLine}`);
		assert.equal(block.includes("Full video:"), false, id);
	}
	const feed = await (await feedGet()).text();
	assert.equal(feed.includes("Full video:"), false, "the feed must not copy Full video lines");
	for (const id of BARE_SHORTS) {
		const video = getYoutubeVideo(id);
		if (!feed.includes(`/videos/${id}`)) {
			continue;
		}
		assert.ok(feed.includes(displayVideoTitle(video.title)), id);
		assert.equal(YOUTUBE_WATCH.test(video.overview), false, id);
	}
	assert.equal(
		getYoutubeVideos().some((video) => YOUTUBE_WATCH.test(video.overview)),
		false,
		"no catalog overview may contain a watch URL"
	);
	assert.equal(feed.includes("#Shorts"), false);
	assert.equal(llms.includes("#Shorts"), false);
	assert.equal(
		llms.includes("hose-bibb-vacuum-breaker-explained"),
		false,
		"the redirected duplicate slug must not appear in llms-full.txt"
	);
	assert.ok(llms.includes("/blog/why-your-outdoor-faucet-sprays-water"));
	assert.equal(
		llms.includes("episode-why-your-outdoor-faucet-sprays-water-it-s-not-broken"),
		false,
		"llms-full.txt lists the authored outdoor-faucet note, not the auto-generated dump"
	);
});

test("llms.txt lists authored field notes, including the polybutylene post", async () => {
	const llms = await renderLlmsTxt();
	assert.ok(llms.includes("/blog/polybutylene-pipe-how-to-spot-it-and-when-to-repipe"));
	assert.ok(llms.includes("/blog/why-hot-water-pex-leaks-keep-coming-back"));
	assert.ok(llms.includes("/blog/how-a-p-trap-can-fail-when-the-sink-still-drains"));
	assert.ok(llms.includes("/blog/why-frozen-pipes-burst-where-theres-no-ice"));
	assert.ok(llms.includes("/blog/why-high-water-pressure-wrecks-your-plumbing"));
	assert.ok(llms.includes("/blog/why-your-outdoor-faucet-sprays-water"));
	assert.ok(llms.includes("/blog/nexstar-win-invoice-lose-customer"));
	assert.ok(llms.includes("/blog/scaling-plumbing-business"));
	assert.equal(llms.includes("hose-bibb-vacuum-breaker-explained"), false);
	assert.equal(llms.includes("autoGenerated"), false);
});

test("a trailing #Shorts tag is stripped from display titles", () => {
	assert.equal(
		displayVideoTitle("Signs Your Pressure Reducing Valve Is Failing #Shorts"),
		"Signs Your Pressure Reducing Valve Is Failing"
	);
	assert.equal(displayVideoTitle("A P-trap explainer #shorts"), "A P-trap explainer");
	assert.equal(
		displayVideoTitle("High Water Pressure Is Wrecking Your Plumbing"),
		"High Water Pressure Is Wrecking Your Plumbing"
	);
});
