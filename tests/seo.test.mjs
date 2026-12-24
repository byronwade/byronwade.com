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

const { generateMetadata, generatePersonStructuredData, generateVideoObjectStructuredData } =
	await import("../lib/seo.ts");
const { metadata: root } = await import("../app/metadata.config.ts");
const { siteUrl, youtubeChannelUrl } = await import("../lib/site.ts");

test("root and page metadata share the site's current description and keywords", () => {
	const page = generateMetadata({ title: "Example" });
	assert.equal(root.description, page.description);
	assert.deepEqual(root.keywords, page.keywords);
	assert.ok(page.keywords.includes("Master Plumber"));
	assert.ok(page.keywords.includes("Leaks & Logic"));
	assert.ok(page.keywords.includes("Plumbing Code Playbook"));
	for (const stale of ["California Developer", "JavaScript Expert", "SEO Optimization"]) {
		assert.equal(page.keywords.includes(stale), false, stale);
	}
});

test("the home description reaches social metadata and the share card", () => {
	assert.equal(root.openGraph.description, root.description);
	assert.equal(root.twitter.description, root.description);
	const card = new URL(root.openGraph.images[0].url);
	assert.equal(card.searchParams.get("description"), root.description);
	assert.deepEqual(root.twitter.images, [card.href]);
});

test("page keywords add context without repeating the shared keywords", () => {
	const page = generateMetadata({
		title: "Case studies",
		keywords: ["Plumbing", "Case Studies", "Case Studies"],
	});
	assert.ok(page.keywords.includes("Plumbing"));
	assert.ok(page.keywords.includes("Case Studies"));
	assert.equal(page.keywords.length, new Set(page.keywords).size);
});

test("video pages publish Open Graph type video.other", () => {
	const page = generateMetadata({
		title: "A Short",
		description: "A clean plumbing breakdown.",
		type: "video.other",
	});
	assert.equal(page.openGraph.type, "video.other");
});

test("a page description reaches its social metadata and generated card", () => {
	const description = "Current products and earlier experiments.";
	const page = generateMetadata({ title: "Projects", description });
	assert.equal(page.description, description);
	assert.equal(page.openGraph.description, description);
	assert.equal(page.twitter.description, description);
	const card = new URL(page.openGraph.images[0].url);
	assert.equal(card.searchParams.get("title"), "Projects");
	assert.equal(card.searchParams.get("description"), description);
});

function isFacebookHost(hostname) {
	return hostname === "facebook.com" || hostname.endsWith(".facebook.com");
}

test("Person sameAs includes the Leaks & Logic YouTube channel and no Facebook URL", () => {
	const person = generatePersonStructuredData();
	assert.ok(Array.isArray(person.sameAs));
	assert.ok(person.sameAs.includes(youtubeChannelUrl));
	assert.equal(
		person.sameAs.some((href) => {
			const url = new URL(href);
			return url.hostname === "www.linkedin.com" && url.pathname === "/in/byronwade1";
		}),
		true
	);
	assert.equal(person["@id"], `${siteUrl}/#person`);
	assert.ok(person.knowsAbout.includes("Plumbing codes (IPC/UPC)"));
	assert.equal(person.jobTitle, "Master Plumber, Plumbing Educator & Author");
	assert.equal(person.worksFor.name, "Grassroots Plumbing");
	assert.equal(
		person.sameAs.some((href) => isFacebookHost(new URL(href).hostname)),
		false
	);
});

test("the featured episode is a VideoObject on the privacy-enhanced embed", () => {
	const video = generateVideoObjectStructuredData();
	assert.equal(video["@type"], "VideoObject");
	assert.equal(video.contentUrl, "https://www.youtube.com/watch?v=LNaVrshPBxU");
	assert.equal(video.embedUrl, "https://www.youtube-nocookie.com/embed/LNaVrshPBxU");
	assert.equal(video.uploadDate, "2026-12-19T14:00:33Z");
	assert.equal(new URL(String(video.embedUrl)).hostname, "www.youtube-nocookie.com");
});
