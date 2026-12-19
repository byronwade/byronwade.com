import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === "next/cache") {
			return nextResolve("next/cache.js", context);
		}
		if (specifier.startsWith("@/lib/")) {
			return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const { generateMetadata, generateWebSiteStructuredData } = await import("../lib/seo.ts");
const {
	entryMatchesQuery,
	groupSearchResults,
	normalizeSearchQuery,
	SEARCH_QUERY_MAX,
	searchExcerpt,
} = await import("../lib/search-match.ts");
const { xHandle } = await import("../lib/site.ts");

const entries = [
	{ kind: "Page", label: "Resume", href: "/resume", keywords: "cv experience" },
	{
		kind: "Project",
		label: "Thorbis",
		href: "/projects/thorbis",
		meta: "Active",
		keywords: "field service",
	},
	{
		kind: "Writing",
		label: "What service businesses actually need",
		href: "/blog/need",
		meta: "8 min read",
		keywords: "dispatch invoice",
	},
];

test("search queries collapse whitespace and stop at the shared limit", () => {
	assert.equal(normalizeSearchQuery(undefined), "");
	assert.equal(normalizeSearchQuery("   "), "");
	assert.equal(normalizeSearchQuery("  thorbis   design "), "thorbis design");
	assert.equal(normalizeSearchQuery("  thorbis \t design \n systems   "), "thorbis design systems");
	assert.equal(
		normalizeSearchQuery(`thorbis   design${" ".repeat(SEARCH_QUERY_MAX)}systems`),
		"thorbis design systems"
	);
	assert.equal(normalizeSearchQuery("a".repeat(SEARCH_QUERY_MAX + 40)).length, SEARCH_QUERY_MAX);
});

test("every word must match, and an empty query keeps the full palette", () => {
	assert.equal(entryMatchesQuery(entries[1], ""), true);
	assert.equal(entryMatchesQuery(entries[1], "THORBIS"), true);
	assert.equal(entryMatchesQuery(entries[1], "field active"), true);
	assert.equal(entryMatchesQuery(entries[1], "thorbis missing"), false);
	assert.equal(entryMatchesQuery(entries[2], "invoice"), true);
});

test("a result quotes the passage around its first query word, words kept whole", () => {
	const text = `${"lead in words that set the scene and ".repeat(4)}Dispatch keeps the job context attached from call to invoice. ${"Trailing detail after the match. ".repeat(6)}`;
	const parts = searchExcerpt(text, "invoice  DISPATCH");
	assert.ok(parts);
	const passage = parts.map((part) => part.text).join("");
	assert.ok(passage.startsWith("…"), "a cut start is marked");
	assert.ok(passage.endsWith("…"), "a cut end is marked");
	assert.ok(passage.length <= 182);
	assert.ok(text.includes(` ${passage.slice(1, 12)}`), "the passage starts on a word boundary");
	assert.deepEqual(
		parts.filter((part) => part.hit).map((part) => part.text),
		["Dispatch", "invoice"],
		"hits keep the article's own casing"
	);
	assert.equal(
		searchExcerpt("Short summary about pricing.", "pricing")?.[0]?.text,
		"Short summary about "
	);
	assert.equal(
		searchExcerpt("Nothing relevant here.", "dispatch"),
		null,
		"a title-only match has no passage"
	);
	assert.equal(searchExcerpt(undefined, "dispatch"), null);
	const sentence = searchExcerpt(
		`${"Filler before the point. ".repeat(6)}That is the standard I use when thinking about dispatch. More after.`,
		"dispatch"
	)
		?.map((part) => part.text)
		.join("");
	assert.ok(
		sentence?.startsWith("That is the standard"),
		"a passage opens on the hit's sentence, not the tail of the one before"
	);
	const comma = searchExcerpt(`Dispatch ${"words, ".repeat(40)}`, "dispatch")
		?.map((part) => part.text)
		.join("");
	assert.ok(comma?.endsWith("words…"), "a cut end drops its dangling comma");
	// The window's own first word may follow a sentence end exactly.
	const middle = "That is the standard ".padEnd(54, "z");
	const edge = `${"x".repeat(40)} people. ${middle}dispatch.`;
	assert.equal(searchExcerpt(edge, "dispatch")?.[0]?.text, middle);
	const phrase = searchExcerpt(
		`An average day. ${"Filler words between the two. ".repeat(12)}Average ticket is not a harmless metric.`,
		"average ticket"
	);
	assert.deepEqual(
		phrase?.filter((part) => part.hit).map((part) => part.text),
		["Average", "ticket"],
		"a multi-word query centres on the phrase, not the first stray word"
	);
});

test("search matches article text without folding it into the header's keywords", () => {
	const entry = { kind: "Writing", label: "Post", href: "/blog/post", text: "Dispatch boards" };
	assert.equal(entryMatchesQuery(entry, "dispatch boards"), true);
});

test("results stay in page, project, then writing order and drop empty groups", () => {
	const groups = groupSearchResults(entries, "i");
	assert.deepEqual(
		groups.map((group) => group.kind),
		["Page", "Project", "Writing"]
	);
	assert.deepEqual(
		groupSearchResults(entries, "invoice").map((group) => group.label),
		["Writing"]
	);
	assert.equal(groupSearchResults(entries, "not-a-real-page").length, 0);
});

test("an entry named exactly for the query leads entries that only contain it", () => {
	const writing = [
		{ kind: "Writing", label: "Teaching Plumbing Companies", href: "/blog/a" },
		{ kind: "Writing", label: "What My Plumbing Company Taught Me", href: "/blog/b" },
		{ kind: "Writing", label: "Plumbing", href: "/blog/topic/plumbing" },
	];
	assert.deepEqual(
		groupSearchResults(writing, "  PLUMBING ")[0].items.map((entry) => entry.href),
		["/blog/topic/plumbing", "/blog/a", "/blog/b"]
	);
});

test("within a group, a name match leads a summary match, which leads a text-only match", () => {
	const ranked = [
		{ kind: "Project", label: "Ui kit", href: "/a", text: "Built for Thorbis and others." },
		{ kind: "Project", label: "Dispatch", href: "/b", keywords: "thorbis scheduling" },
		{ kind: "Project", label: "Thorbis Design", href: "/c" },
		{ kind: "Project", label: "Unrelated", href: "/d", text: "Nothing here." },
		{ kind: "Project", label: "Thorbis Network", href: "/e" },
	];
	assert.deepEqual(
		groupSearchResults(ranked, "thorbis")[0].items.map((entry) => entry.href),
		["/c", "/e", "/b", "/a"]
	);
	assert.deepEqual(
		groupSearchResults(ranked, "")[0].items.map((entry) => entry.href),
		["/a", "/b", "/c", "/d", "/e"],
		"an empty query keeps corpus order"
	);
});

const { searchPlainText } = await import("../lib/search-text.ts");
const { buildPageSearchIndex, buildSearchIndex } = await import("../lib/search-index.ts");

test("search text keeps readable words and drops samples, links, and notes", () => {
	const text = searchPlainText(`
# Hosting

See [Ciel](https://ciel.example/docs) for the idea.

\`\`\`
uniqueFenceToken
\`\`\`

A readable sentence about legibility.

<!-- hiddenAuthorNote -->
`);
	assert.equal(text.includes("Hosting"), true);
	assert.equal(text.includes("Ciel"), true);
	assert.equal(text.includes("legibility"), true);
	assert.equal(text.includes("uniqueFenceToken"), false);
	assert.equal(text.includes("ciel.example"), false);
	assert.equal(text.includes("hiddenAuthorNote"), false);
});

test("search text preserves words across inline formatting and decodes visible characters", () => {
	assert.equal(
		searchPlainText("A **search**able [leg](https://hidden.example)ibility &amp; caf&#233;."),
		"A searchable legibility & café."
	);
	assert.equal(
		searchPlainText("Keep \\_signal\\_ and `inline_code` readable."),
		"Keep _signal_ and inline_code readable."
	);
});

test("reference links contribute their label, while destinations, images, and comments stay out", () => {
	assert.equal(
		searchPlainText(
			[
				"See [the guide][guide].",
				"",
				'[guide]: https://hiddenDestination.example "hiddenTitle"',
				"",
				"![hiddenImageLabel](https://hiddenImage.example)",
				"",
				"<!-- hiddenNote -->",
			].join("\n")
		),
		"See the guide."
	);
});

test("visible URLs stay searchable while raw HTML follows the article's skipHtml policy", () => {
	assert.equal(
		searchPlainText("See <https://visible.example/docs>."),
		"See https://visible.example/docs."
	);
	assert.equal(
		searchPlainText("Before.\n\n<script>hiddenScript</script>\n\nAfter."),
		"Before. After."
	);
});

for (const [name, markdown] of [
	["tilde fence", "~~~text\nhiddenCode\n~~~"],
	["long fence containing shorter fences", "````text\n```\nhiddenCode\n```\n````"],
	["indented sample", "    hiddenCode"],
	["quoted sample", "> ~~~text\n> hiddenCode\n> ~~~"],
	["unclosed fence", "```text\nhiddenCode"],
]) {
	test(`search excludes code: ${name}`, () => {
		assert.equal(searchPlainText(`Visible prose.\n\n${markdown}`), "Visible prose.");
	});
}

test("search keeps table cells, list items, and paragraphs as separate sentences", () => {
	assert.equal(
		searchPlainText(
			"| First | Second |\n| --- | --- |\n| Third | Fourth |\n\n- Fifth\n- Sixth\n\nSeventh\n\nEighth"
		),
		"First. Second. Third. Fourth. Fifth. Sixth. Seventh. Eighth."
	);
});

test("a heading ends like a sentence, so an excerpt never runs it into the next one", () => {
	assert.equal(
		searchPlainText("Still in progress.\n\n## Performance\n\nThe repository includes results."),
		"Still in progress. Performance. The repository includes results."
	);
	assert.equal(
		searchPlainText("## Why it matters?\n\n- one panel changes width,\n- one does not"),
		"Why it matters? one panel changes width, one does not."
	);
});

test("the header finds tags and legal pages, and the search page also finds article text", async () => {
	const header = await buildSearchIndex();
	const page = await buildPageSearchIndex();
	const scaling = header.find((entry) => entry.href === "/blog/scaling-plumbing-business");
	const cielHeader = header.find((entry) => entry.href === "/projects/ciel");
	const cielPage = page.find((entry) => entry.href === "/projects/ciel");
	const memoriaHeader = header.find((entry) => entry.href === "/projects/memoria");
	const memoriaPage = page.find((entry) => entry.href === "/projects/memoria");
	assert.ok(scaling);
	assert.ok(cielHeader);
	assert.ok(cielPage);
	assert.ok(memoriaHeader);
	assert.ok(memoriaPage);
	assert.equal(entryMatchesQuery(scaling, "entrepreneurship"), true);
	assert.equal(entryMatchesQuery(cielHeader, "actually"), true);
	assert.equal(cielHeader.label.startsWith("Ciel"), true);
	assert.equal(entryMatchesQuery(cielHeader, "netlify"), false);
	assert.equal(entryMatchesQuery(cielPage, "netlify"), true);
	assert.equal(entryMatchesQuery(memoriaHeader, "claude_desktop_config.json"), false);
	assert.equal(entryMatchesQuery(memoriaPage, "claude_desktop_config.json"), true);
	assert.equal(
		header.some((entry) => entry.href === "/work"),
		true
	);
	assert.equal(
		header.some((entry) => entry.href === "/privacy"),
		true
	);
	assert.equal(
		header.some((entry) => entry.href === "/terms"),
		true
	);
});

test("the site search box and shared cards point at real destinations", () => {
	const website = generateWebSiteStructuredData();
	const action = website.potentialAction;
	assert.equal(action["@type"], "SearchAction");
	assert.equal(action.target.urlTemplate.endsWith("/search?q={search_term_string}"), true);
	const metadata = generateMetadata({ title: "Example" });
	assert.deepEqual(metadata.title, { absolute: "Example | Byron Wade" });
	assert.equal(metadata.twitter.creator, `@${xHandle}`);
	assert.equal(metadata.twitter.site, `@${xHandle}`);
	assert.equal(xHandle, "byron_c_wade");
});
