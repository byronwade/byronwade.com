import assert from "node:assert/strict";
import { test } from "vitest";
import { rootMeta } from "../src/lib/root-head.ts";
import {
	generateArticleStructuredData,
	generateMetadata,
	generatePersonStructuredData,
	generateVideoObjectStructuredData,
} from "../src/lib/seo.ts";
import { siteUrl, youtubeChannelUrl } from "../src/lib/site.ts";

const ISO_DATETIME_UTC = /T\d{2}:\d{2}:\d{2}Z$/;

/** One value per tag, the way a crawler reads a page's head. */
function tags(meta) {
	const read = (key) => {
		if (key === "title") {
			return meta.find((entry) => "title" in entry)?.title;
		}
		return meta.find((entry) => entry.name === key || entry.property === key)?.content;
	};
	return { read, keywords: (read("keywords") ?? "").split(",") };
}

const root = tags(rootMeta);

test("root and page metadata share the site's current description and keywords", () => {
	const page = tags(generateMetadata({ title: "Example" }).meta);
	assert.equal(root.read("description"), page.read("description"));
	assert.deepEqual(root.keywords, page.keywords);
	assert.ok(page.keywords.includes("Master Plumber"));
	assert.ok(page.keywords.includes("Leaks & Logic"));
	assert.ok(page.keywords.includes("Plumbing Code Playbook"));
	for (const stale of ["California Developer", "JavaScript Expert", "SEO Optimization"]) {
		assert.equal(page.keywords.includes(stale), false, stale);
	}
});

test("the home description reaches social metadata and the share card", () => {
	const description = root.read("description");
	assert.equal(root.read("og:description"), description);
	assert.equal(root.read("twitter:description"), description);
	const card = new URL(root.read("og:image"));
	assert.equal(card.searchParams.get("description"), description);
	assert.equal(root.read("twitter:image"), card.href);
});

test("page keywords add context without repeating the shared keywords", () => {
	const { keywords } = tags(
		generateMetadata({
			title: "Case studies",
			keywords: ["Plumbing", "Case Studies", "Case Studies"],
		}).meta
	);
	assert.ok(keywords.includes("Plumbing"));
	assert.ok(keywords.includes("Case Studies"));
	assert.equal(keywords.length, new Set(keywords).size);
});

test("video pages publish Open Graph type video.other", () => {
	const page = tags(
		generateMetadata({
			title: "A Short",
			description: "A clean plumbing breakdown.",
			type: "video.other",
		}).meta
	);
	assert.equal(page.read("og:type"), "video.other");
});

test("a page description reaches its social metadata and generated card", () => {
	const description = "Current products and earlier experiments.";
	const page = tags(generateMetadata({ title: "Projects", description }).meta);
	assert.equal(page.read("description"), description);
	assert.equal(page.read("og:description"), description);
	assert.equal(page.read("twitter:description"), description);
	const card = new URL(page.read("og:image"));
	assert.equal(card.searchParams.get("title"), "Projects");
	assert.equal(card.searchParams.get("description"), description);
});

test("every page names its canonical address, and article tags repeat one per tag", () => {
	const page = generateMetadata({
		title: "A post",
		type: "article",
		publishedTime: "2026-12-24",
		tags: ["Plumbing", "Field notes"],
		canonical: `${siteUrl}/blog/a-post`,
	});
	assert.deepEqual(
		page.links.filter((link) => link.rel === "canonical"),
		[{ rel: "canonical", href: `${siteUrl}/blog/a-post` }]
	);
	assert.deepEqual(
		page.repeated.filter((tag) => tag.property === "article:tag").map((tag) => tag.content),
		["Plumbing", "Field notes"]
	);
	assert.equal(tags(page.meta).read("article:published_time"), "2026-12-24");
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

test("date-only Shorts uploadDate values gain a noon UTC timestamp", () => {
	const video = generateVideoObjectStructuredData({
		id: "aaaaaaaaaaa",
		title: "A plumbing Short #Shorts",
		overview: "A clean plumbing breakdown.",
		publishedAt: "2026-12-17",
		format: "short",
		playlists: [],
	});
	assert.equal(video.uploadDate, "2026-12-17T12:00:00Z");
	assert.match(String(video.uploadDate), ISO_DATETIME_UTC);
});

test("video page titles drop a trailing #Shorts tag", () => {
	const page = generateMetadata({
		title: "Is Your Pressure Reducing Valve Failing? Try This Overnight Gauge Test #Shorts",
		description: "A clean plumbing breakdown.",
		type: "video.other",
	});
	const title = tags(page.meta).read("title");
	assert.equal(title.includes("#Shorts"), false);
	assert.equal(title.includes("#shorts"), false);
	assert.equal(
		title,
		"Is Your Pressure Reducing Valve Failing? Try This Overnight Gauge Test | Byron Wade"
	);
	assert.equal(tags(page.meta).read("og:title").includes("#Shorts"), false);
});

test("blog posts publish BlogPosting JSON-LD with author, about, and episode video", () => {
	const article = generateArticleStructuredData({
		title: "How to Spot Polybutylene Pipe",
		description: "Gray or blue flexible water pipe is often polybutylene.",
		author: "Byron Wade",
		publishedTime: "2026-12-24",
		url: `${siteUrl}/blog/polybutylene-pipe-how-to-spot-it-and-when-to-repipe`,
		tags: ["Plumbing", "Leaks & Logic", "Field notes"],
		youtubeId: "nYF3mO-rh4s",
	});
	assert.equal(article["@type"], "BlogPosting");
	assert.deepEqual(article.author, { "@id": `${siteUrl}/#person` });
	assert.deepEqual(article.about, [
		{ "@type": "Thing", name: "Plumbing" },
		{ "@type": "Thing", name: "Leaks & Logic" },
		{ "@type": "Thing", name: "Field notes" },
	]);
	assert.equal(article.video["@type"], "VideoObject");
	assert.equal(article.video.url, `${siteUrl}/videos/nYF3mO-rh4s`);
});
