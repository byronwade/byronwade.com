import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "vitest";
import { resolveRedirect } from "../src/lib/redirects.ts";
import { leaksAndLogic, siteUrl, youtubeChannelUrl } from "../src/lib/site.ts";

const ROOT = new URL("../", import.meta.url);
const CHANNEL = new URL("public/channel/", ROOT);
const HTTP_URL = /https?:\/\/[^\s"'`<>\\]+/g;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const JSON_LD = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/;
const TITLE = /<h1[^>]*>\s*Leaks/;
const SITE_CSS = /href="\/channel\/site\.css"/;
const SITE_JS = /src="\/channel\/site\.js"/;
const INTER_FONT = /href="\/channel\/inter\.woff2"/;
const HERO_ART = /src="\/channel\/leaks-and-logic\.webp"/;
const FIELD_SECTION = /id="field"/;
const CANONICAL = /rel="canonical" href="https:\/\/www\.byronwade\.com\/"/;
const CHANNEL_IMPORT = /import channelHome from "\.\.\/public\/channel\/index\.html\?raw"/;
const HOME_ROUTE = /url\.pathname === "\/"/;
const RETIRED_PACKAGES = [
	"next",
	"@next/bundle-analyzer",
	"@opennextjs/cloudflare",
	"@vercel/analytics",
	"@vercel/speed-insights",
	"next-themes",
	"@sparticuz/chromium",
	"sharp",
];
const RETIRED_FILES = [
	"next.config.js",
	"next-env.d.ts",
	"vercel.json",
	"open-next.config.ts",
	"app",
	"scripts/cloudflare.mjs",
	"scripts/worker-entry.mjs",
];
const CHANNEL_ASSETS = [
	"index.html",
	"site.css",
	"site.js",
	"inter.woff2",
	"leaks-and-logic.webp",
	"og-share.png",
];
const LOCAL_ASSET = /(?:href|src)="\/(channel\/[^"#?]+)"/g;
const UI_EMOJI = /\p{Extended_Pictographic}|[↗↓↑×✅🚧]/u;
const CHANNEL_CONTACT_RULE = /\.channel-contact \{[\s\S]*?\n {2}\}/;
const VIDEO_COUNT_LABEL =
	/Browse all <!-- YOUTUBE_COUNT_START -->\d+<!-- YOUTUBE_COUNT_END --> videos/;
const DISPLAY_DECLARATION = /\bdisplay\s*:/;

function isFacebookHost(hostname) {
	return hostname === "facebook.com" || hostname.endsWith(".facebook.com");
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

function jsonLdGraph(html) {
	const block = html.match(JSON_LD)?.[1];
	assert.ok(block, "channel HTML must include JSON-LD");
	const document = JSON.parse(block);
	assert.equal(document["@context"], "https://schema.org");
	assert.ok(Array.isArray(document["@graph"]));
	return document["@graph"];
}

test("the channel homepage files are present for the Vercel rewrite", () => {
	for (const name of CHANNEL_ASSETS) {
		assert.equal(existsSync(new URL(name, CHANNEL)), true, name);
	}
});

test("the channel share card is a 1200×630 PNG", async () => {
	const image = await readFile(new URL("og-share.png", CHANNEL));
	// PNG signature, then the IHDR chunk: width and height as big-endian uint32s.
	assert.deepEqual([...image.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
	assert.equal(image.readUInt32BE(16), 1200);
	assert.equal(image.readUInt32BE(20), 630);
});

test("the Worker serves / as the static channel document and owns the redirects", async () => {
	const server = await readFile(new URL("src/server.ts", ROOT), "utf8");
	assert.match(server, CHANNEL_IMPORT);
	assert.match(server, HOME_ROUTE);
	const redirect = (path) => resolveRedirect(new URL(path, siteUrl));
	assert.equal(redirect("/book"), "/books");
	assert.equal(
		redirect(
			"/blog/episode-why-your-outdoor-faucet-sprays-water-hose-bibb-vacuum-breaker-explained"
		),
		"/blog/why-your-outdoor-faucet-sprays-water"
	);
	for (const source of ["/blog/topic/product-engineering", "/blog/topic/product"]) {
		assert.equal(redirect(source), "/blog", source);
	}
	for (const source of ["/rss.xml", "/feed", "/rss"]) {
		assert.equal(redirect(source), "/feed.xml", source);
	}
	assert.equal(redirect("/videos"), null, "/videos is a catalog page, not a hash redirect");
	assert.equal(redirect("/"), null);
});

test("no Next.js, Vercel or OpenNext leftovers remain", async () => {
	const packageJson = JSON.parse(await readFile(new URL("package.json", ROOT), "utf8"));
	const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
	for (const name of RETIRED_PACKAGES) {
		assert.equal(dependencies[name], undefined, name);
	}
	for (const path of RETIRED_FILES) {
		assert.equal(existsSync(fileURLToPath(new URL(path, ROOT))), false, path);
	}
});

test("channel HTML names Leaks & Logic, the PEX episode, and the playlist", async () => {
	const html = await readFile(new URL("index.html", CHANNEL), "utf8");
	assert.match(html, TITLE);
	assert.match(html, SITE_CSS);
	assert.match(html, SITE_JS);
	assert.match(html, INTER_FONT);
	assert.match(html, HERO_ART);
	assert.equal(html.includes(youtubeChannelUrl), true);
	assert.equal(html.includes(leaksAndLogic.featuredVideo.watchUrl), true);
	assert.equal(html.includes(`data-id="${leaksAndLogic.featuredVideo.id}"`), true);
	assert.equal(html.includes(`href="/videos/${leaksAndLogic.featuredVideo.id}"`), true);
	assert.equal(html.includes(leaksAndLogic.playlist.url), true);
	assert.match(html, FIELD_SECTION);
	assert.ok(html.includes("/contact?topic=episode-question"));
	assert.ok(html.includes("Subscribe on YouTube"));
	assert.match(html, CANONICAL);
	assert.equal(html.includes('name="twitter:card" content="summary_large_image"'), true);
	assert.equal(html.includes('name="twitter:title"'), true);
	assert.equal(html.includes('name="twitter:description"'), true);
	assert.equal(html.includes('name="twitter:image"'), true);
	assert.equal(html.includes('property="og:image"'), true);
	assert.equal(html.includes("https://www.byronwade.com/channel/og-share.png"), true);
	assert.equal(html.includes('property="og:image:width" content="1200"'), true);
	assert.equal(html.includes('property="og:image:height" content="630"'), true);
	assert.equal(html.includes('type="application/rss+xml"'), true);
	assert.equal(html.includes('href="/feed.xml"'), true);
	assert.equal(EMAIL.test(html), false, "channel HTML must not ship a raw email");
	assert.equal(sourceHasFacebookHost(html), false);
});

test("channel JSON-LD sameAs is GitHub, X, LinkedIn, and YouTube, with featured VideoObjects", async () => {
	const html = await readFile(new URL("index.html", CHANNEL), "utf8");
	const graph = jsonLdGraph(html);
	const person = graph.find((node) => node["@type"] === "Person");
	const organization = graph.find((node) => node["@type"] === "Organization");
	const list = graph.find((node) => node["@type"] === "ItemList");
	const books = graph.filter((node) => node["@type"] === "Book");
	const videos = list.itemListElement.map((entry) => entry.item);
	const pex = videos.find((node) => node.contentUrl === leaksAndLogic.featuredVideo.watchUrl);
	assert.ok(person);
	assert.ok(organization);
	assert.equal(organization.name, leaksAndLogic.name);
	assert.ok(videos.length >= 1);
	assert.ok(pex);
	assert.deepEqual(person.sameAs, [
		youtubeChannelUrl,
		"https://www.instagram.com/byronwade",
		"https://www.linkedin.com/in/byronwade1",
		"https://github.com/byronwade",
		"https://x.com/byron_c_wade",
	]);
	assert.equal(
		person.sameAs.some((href) => isFacebookHost(new URL(href).hostname)),
		false
	);
	assert.equal(pex.name, leaksAndLogic.featuredVideo.title);
	assert.equal(
		pex.embedUrl,
		`https://www.youtube-nocookie.com/embed/${leaksAndLogic.featuredVideo.id}`
	);
	assert.equal(pex.isPartOf?.url, leaksAndLogic.playlist.url);
	assert.equal(new URL(String(pex.embedUrl)).hostname, "www.youtube-nocookie.com");
	assert.equal(books.length, 2);
	assert.ok(html.includes("/videos"));
	assert.match(html, VIDEO_COUNT_LABEL);
});

test("mobile channel links wrap as a strip, Contact lives in More, and covers sit above copy", async () => {
	const html = await readFile(new URL("index.html", CHANNEL), "utf8");
	const css = await readFile(new URL("site.css", CHANNEL), "utf8");
	const script = await readFile(new URL("site.js", CHANNEL), "utf8");
	const moreStart = html.indexOf('id="more"');
	const more = html.slice(moreStart, html.indexOf("</section>", moreStart));
	const booksStart = html.indexOf('id="book"');
	const books = html.slice(booksStart, html.indexOf("</section>", booksStart));
	assert.equal(html.includes('class="channel-links"'), true);
	assert.equal(more.includes('href="/contact"'), true);
	assert.equal(more.includes("Contact"), true);
	assert.equal(css.includes("flex-wrap: wrap"), true);
	assert.equal(css.includes("white-space: nowrap"), true);
	assert.equal(css.includes("min-height: 44px"), true);
	assert.equal(css.includes("aspect-ratio: 9/16"), true);
	assert.equal(css.includes("body.locked"), true);
	assert.equal(css.includes("position: fixed"), true);
	assert.equal(script.includes("function lockPage()"), true);
	assert.equal(script.includes("window.scrollTo(0, scrollY)"), true);
	assert.equal(script.includes("href = link.href"), false);
	assert.ok(script.includes("youtube.com/watch?v="));
	assert.ok(script.includes("link.dataset.id"));
	assert.ok(books.indexOf('class="object"') < books.indexOf('class="book-copy"'));
	assert.ok(books.lastIndexOf('class="book-layout"') < books.indexOf("Both books on the site"));
});

test("channel chrome uses inline SVGs instead of emoji or Unicode arrows", async () => {
	const html = await readFile(new URL("index.html", CHANNEL), "utf8");
	const dock = await readFile(new URL("src/components/layout/nav-dock.tsx", ROOT), "utf8");
	const header = await readFile(new URL("src/components/layout/site-header.tsx", ROOT), "utf8");
	for (const [name, source] of [
		["channel HTML", html],
		["nav-dock", dock],
	]) {
		assert.equal(UI_EMOJI.test(source), false, `${name} still has an emoji or UI arrow glyph`);
	}
	assert.equal(html.includes('href="#icon-out"'), true);
	assert.equal(html.includes('href="#icon-caret"'), true);
	assert.equal(html.includes('href="#icon-x"'), true);
	assert.equal(header.includes("ArrowUpRight"), true);
	assert.equal(dock.includes("@/lib/icons"), false);
});

test("channel Contact chrome does not override compact-header hidden", async () => {
	const css = await readFile(new URL("src/styles/channel.css", ROOT), "utf8");
	const page = await readFile(new URL("src/components/layout/page.tsx", ROOT), "utf8");
	const contact = css.match(CHANNEL_CONTACT_RULE)?.[0] ?? "";
	assert.ok(contact.includes("gap:"), "channel-contact rule exists");
	assert.equal(
		DISPLAY_DECLARATION.test(contact),
		false,
		"unlayered display would override Tailwind hidden on compact headers"
	);
	assert.equal(page.includes("data-page-kicker"), true);
	assert.equal(css.includes("[data-page-intro] > p:not([data-page-kicker])"), true);
});

test("channel section labels do not restate the heading in small caps", async () => {
	const html = await readFile(new URL("index.html", CHANNEL), "utf8");
	assert.equal(html.includes('<p class="eyebrow">Episodes</p>'), false);
	assert.equal(html.includes('<p class="eyebrow">Shorts</p>'), false);
	assert.equal(html.includes('<p class="eyebrow books-kicker">Books</p>'), false);
	assert.equal(html.includes('<p class="eyebrow">Index</p>'), false);
	assert.equal(html.includes("<h2>On the channel</h2>"), true);
	assert.equal(html.includes("<h3>Recent Shorts</h3>"), true);
});

const BOOK_EYEBROW_RULE =
	/\.book-copy \.eyebrow \{[^}]*?color: color-mix\(in srgb, var\(--ink\) (\d+)%, transparent\)/;
const ROOT_TOKEN = (name) => new RegExp(`--${name}: (#[0-9a-f]{6});`);

function luminance(hex) {
	const channel = (index) => {
		const value = Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
		return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

test("book eyebrows on the orange band meet AA contrast for small text", async () => {
	const css = await readFile(new URL("site.css", CHANNEL), "utf8");
	const ink = css.match(ROOT_TOKEN("ink"))?.[1];
	const accent = css.match(ROOT_TOKEN("accent"))?.[1];
	const percent = Number(css.match(BOOK_EYEBROW_RULE)?.[1]);
	assert.ok(ink && accent && percent, "ink, accent and the eyebrow mix are found");
	// color-mix with transparent, painted on the band, is ink blended over accent.
	const mixed = `#${[0, 1, 2]
		.map((index) => {
			const from = Number.parseInt(ink.slice(1 + index * 2, 3 + index * 2), 16);
			const to = Number.parseInt(accent.slice(1 + index * 2, 3 + index * 2), 16);
			return Math.round(from * (percent / 100) + to * (1 - percent / 100))
				.toString(16)
				.padStart(2, "0");
		})
		.join("")}`;
	const [light, dark] = [luminance(accent), luminance(mixed)].sort((a, b) => b - a);
	const ratio = (light + 0.05) / (dark + 0.05);
	assert.ok(ratio >= 4.5, `eyebrow ${mixed} on ${accent} is ${ratio.toFixed(2)}:1`);
});

test("every /channel asset the homepage links exists in public", async () => {
	const html = await readFile(new URL("index.html", CHANNEL), "utf8");
	const paths = [...html.matchAll(LOCAL_ASSET)].map((match) => match[1]);
	assert.ok(paths.includes("channel/navigation.css"), "header stylesheet is linked");
	for (const path of paths) {
		assert.equal(existsSync(new URL(`public/${path}`, ROOT)), true, `${path} is missing`);
	}
});
