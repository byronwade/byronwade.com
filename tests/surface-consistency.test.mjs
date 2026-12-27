import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "vitest";

const { TopicNav } = await import("../src/components/blog/topic-nav.tsx");
const { PostPager } = await import("../src/components/blog/post-pager.tsx");
const { EmptyState, failureCopyClass, failureTitleClass } = await import(
	"../src/components/common/empty-state.tsx"
);
const { quietPressClass, indexRowLinkClass } = await import(
	"../src/components/common/index-list.tsx"
);
const { PageHeader, ledeClass, pageTitleClass, sectionHeadingClass } = await import(
	"../src/components/layout/page.tsx"
);

const topic = {
	label: "Product engineering",
	slug: "product-engineering",
	posts: [{ slug: "one" }, { slug: "two" }],
};
const post = {
	slug: "older-note",
	title: "An older note",
	date: "2024-01-01",
	readingTime: 4,
};

const topicHeadingPattern = /<h2[^>]*id="post-topics"[^>]*>More on these topics<\/h2>/;
const currentChipPattern = /aria-current="page"[^>]*bg-muted/;
const selectedCountPattern = /text-foreground">2</;
const writingHeadingPattern = /<h2[^>]*id="more-writing"[^>]*>More writing<\/h2>/;

function markup(element) {
	return renderToStaticMarkup(element);
}

test("topic links use the index row press and the section heading role", () => {
	const html = markup(
		createElement(TopicNav, {
			heading: "More on these topics",
			topics: [topic],
			current: topic.slug,
		})
	);
	assert.match(html, topicHeadingPattern);
	assert.ok(html.includes(sectionHeadingClass), "The topic heading is the section role");
	assert.ok(html.includes(quietPressClass), "Topic links share the index press fill");
	assert.ok(html.includes("min-h-11"), "Topic links meet the 44px target");
	assert.match(html, currentChipPattern);
	assert.match(html, selectedCountPattern, "The selected count uses foreground ink");
	assert.equal(html.includes("blur-"), false);
	assert.equal(html.includes("#"), false);
});

test("the writing pager names itself and reuses the index row", () => {
	const html = markup(
		createElement(PostPager, {
			older: post,
			newer: { ...post, slug: "newer-note", title: "A newer note" },
		})
	);
	assert.match(html, writingHeadingPattern);
	assert.ok(html.includes(sectionHeadingClass));
	assert.ok(html.includes(indexRowLinkClass));
	assert.ok(html.includes("text-copy-13"));
	assert.ok(html.includes("size-4"));
	assert.equal(html.split("<a ").length - 1, 2);
});

test("page titles, ledes and failure copy are one role each", () => {
	const header = markup(
		createElement(PageHeader, { title: "Field Notes", lede: "Stories from the truck." })
	);
	const empty = markup(
		createElement(EmptyState, { title: "Nothing here", description: "Check back later." })
	);
	assert.ok(header.includes(`class="${pageTitleClass}"`));
	assert.ok(header.includes(`class="${ledeClass}"`));
	assert.ok(empty.includes(failureTitleClass));
	assert.ok(empty.includes(failureCopyClass));
	assert.ok(empty.includes("items-start"));
});
