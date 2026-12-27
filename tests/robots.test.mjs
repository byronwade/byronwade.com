import assert from "node:assert/strict";
import { test } from "vitest";
import { renderRobotsTxt, robotsRules, sitemapUrl } from "../src/lib/robots.ts";
import { siteUrl } from "../src/lib/site.ts";
import { assertCrawlerPolicy, groupsFromRules, parseRobots } from "./fixtures/robots.mjs";

test("crawlers read pages and share cards but skip the server-work API routes", () => {
	assertCrawlerPolicy(groupsFromRules(robotsRules));
});

test("the served robots.txt says what the rules say", () => {
	const { groups, sitemaps } = parseRobots(renderRobotsTxt());
	assertCrawlerPolicy(groups);
	assert.deepEqual(groups, groupsFromRules(robotsRules));
	assert.deepEqual(sitemaps, [sitemapUrl]);
});

test("robots.txt points crawlers at the sitemap on the site origin", () => {
	assert.equal(sitemapUrl, `${siteUrl}/sitemap.xml`);
});
