import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "vitest";
import { leaksAndLogic, publicProfiles, youtubeChannelUrl } from "../src/lib/site.ts";

/** Un-numbered vanity path. `byronwade1` is this Byron; the bare slug is not. */
const WRONG_LINKEDIN = /linkedin\.com\/in\/byronwade(?!1)/;
const PUBLIC_PROFILES = /publicProfiles/;
const HTTP_URL = /https?:\/\/[^\s"'`<>\\]+/g;

function isFacebookHost(hostname) {
	return hostname === "facebook.com" || hostname.endsWith(".facebook.com");
}

function hrefHasFacebookHost(href) {
	return isFacebookHost(new URL(href).hostname);
}

function sourceHasFacebookHost(source) {
	return [...source.matchAll(HTTP_URL)].some((match) => {
		try {
			return isFacebookHost(new URL(match[0]).hostname);
		} catch {
			return false;
		}
	});
}
const PROFILE_SOURCES = [
	"src/lib/site.ts",
	"src/lib/seo.ts",
	"src/components/layout/footer.tsx",
	"src/routes/__root.tsx",
];

test("public profiles are the verified GitHub, X, LinkedIn, and YouTube accounts", () => {
	assert.deepEqual(
		publicProfiles.map((profile) => [profile.name, profile.href]),
		[
			["YouTube", youtubeChannelUrl],
			["Instagram", "https://www.instagram.com/byronwade"],
			["LinkedIn", "https://www.linkedin.com/in/byronwade1"],
			["GitHub", "https://github.com/byronwade"],
			["X", "https://x.com/byron_c_wade"],
		]
	);
});

test("Leaks & Logic is the YouTube channel, with no Facebook URL", () => {
	assert.equal(leaksAndLogic.channelUrl, "https://www.youtube.com/@LeaksAndLogic");
	assert.equal(leaksAndLogic.featuredVideo.id, "LNaVrshPBxU");
	assert.equal(leaksAndLogic.playlist.id, "PLKemtKJnHNoQ");
	assert.equal(
		[...publicProfiles.map((profile) => profile.href), leaksAndLogic.channelUrl].some(
			hrefHasFacebookHost
		),
		false
	);
});

test("Leaks & Logic source never names a Facebook URL", async () => {
	const files = [
		"src/lib/site.ts",
		"src/lib/seo.ts",
		"public/channel/index.html",
		"public/channel/site.js",
		"src/components/layout/footer.tsx",
	];
	const sources = await Promise.all(
		files.map(async (path) => {
			const source = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
			return [path, source];
		})
	);
	for (const [path, source] of sources) {
		assert.equal(sourceHasFacebookHost(source), false, path);
	}
});

test("the footer and profile cards do not link the other Byron Wade", async () => {
	const entries = await Promise.all(
		PROFILE_SOURCES.map(async (path) => {
			const source = await readFile(new URL(`../${path}`, import.meta.url), "utf8");
			return [path, source];
		})
	);
	const sources = new Map(entries);
	for (const [path, source] of sources) {
		assert.equal(WRONG_LINKEDIN.test(source), false, path);
	}
	assert.match(sources.get("src/components/layout/footer.tsx"), PUBLIC_PROFILES);
	assert.match(sources.get("src/lib/seo.ts"), PUBLIC_PROFILES);
});
