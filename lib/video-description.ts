// Turns a YouTube description into paragraphs of text and link runs for the video page.
// The page lists chapters as their own section, so the timestamp lines (and a bare
// "Chapters" label) are dropped here; hashtag-only lines are YouTube metadata, not copy.

interface DescriptionRun {
	href?: string;
	text: string;
}

type DescriptionLine = DescriptionRun[];
type DescriptionParagraph = DescriptionLine[];

const PARAGRAPH_BREAK = /\n\s*\n/;
const CHAPTER_LINE = /^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s+\S/;
const CHAPTERS_LABEL = /^chapters:?$/i;
const HASHTAGS_ONLY = /^(?:#[\p{L}\p{N}_]+\s*)+$/u;
const URL_PATTERN = /https?:\/\/[^\s<>"]+/g;
const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;

function linkRuns(line: string): DescriptionLine {
	const runs: DescriptionLine = [];
	let last = 0;
	for (const match of line.matchAll(URL_PATTERN)) {
		const start = match.index ?? 0;
		const trailing = TRAILING_PUNCTUATION.exec(match[0])?.[0] ?? "";
		const href = match[0].slice(0, match[0].length - trailing.length);
		if (start > last) {
			runs.push({ text: line.slice(last, start) });
		}
		runs.push({ href, text: href });
		last = start + href.length;
	}
	if (last < line.length) {
		runs.push({ text: line.slice(last) });
	}
	return runs;
}

function keepLine(line: string, hasChapters: boolean): boolean {
	if (line === "" || HASHTAGS_ONLY.test(line)) {
		return false;
	}
	return !(hasChapters && (CHAPTER_LINE.test(line) || CHAPTERS_LABEL.test(line)));
}

export function parseVideoDescription(
	description: string,
	{ hasChapters }: { hasChapters: boolean }
): DescriptionParagraph[] {
	return description
		.split(PARAGRAPH_BREAK)
		.map((block) =>
			block
				.split("\n")
				.map((line) => line.trim())
				.filter((line) => keepLine(line, hasChapters))
				.map(linkRuns)
		)
		.filter((paragraph) => paragraph.length > 0);
}
