import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const resume = await readFile(new URL("../app/resume/page.tsx", import.meta.url), "utf8");
const SERVICEWISE_PERIOD =
	/company: "ServiceWise Electric & Plumbing"[\s\S]*?period: "Sep 2024 – Apr 2025"/;
const SERVICEWISE_CURRENT = /company: "ServiceWise Electric & Plumbing"[\s\S]*?current:\s*true/;

function experienceBlock(source) {
	const start = source.indexOf("const workExperience = [");
	assert.ok(start >= 0, "resume must declare workExperience");
	const end = source.indexOf("];", start);
	assert.ok(end > start, "workExperience must close");
	return source.slice(start, end);
}

test("the résumé experience list no longer includes Thorbis or Lanier Plumbing", () => {
	const experience = experienceBlock(resume);
	assert.equal(experience.includes('company: "Thorbis"'), false);
	assert.equal(experience.includes("Founder & CEO"), false);
	assert.equal(experience.includes("Lanier Plumbing"), false);
	assert.equal(experience.includes("Jun 2025"), false);
	assert.equal(resume.includes("Lanier Plumbing"), false);
	assert.equal(resume.includes("Thorbis LLC"), false);
});

test("ServiceWise on the résumé is Sep 2024 – Apr 2025 and is not current", () => {
	const experience = experienceBlock(resume);
	assert.match(experience, SERVICEWISE_PERIOD);
	assert.equal(experience.includes("Apr 2025 – Nov 2025"), false);
	assert.doesNotMatch(experience, SERVICEWISE_CURRENT);
});
