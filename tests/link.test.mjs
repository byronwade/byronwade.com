import { describe, expect, it } from "vitest";
import { isAppPath } from "../src/components/ui/link.tsx";

describe("isAppPath", () => {
	it("routes app pages through the client router", () => {
		expect(isAppPath("/blog")).toBe(true);
		expect(isAppPath("/videos/abc123?t=4#top")).toBe(true);
	});

	it("keeps documents, files, APIs and external links on full navigation", () => {
		for (const href of [
			"/",
			"/?ref=nav",
			"/feed.xml",
			"/byron-wade-resume.pdf",
			"/api/resume-pdf",
			"//evil.example/blog",
			"https://www.youtube.com/@byronwade",
			"mailto:someone@example.com",
		]) {
			expect(isAppPath(href), href).toBe(false);
		}
	});
});
