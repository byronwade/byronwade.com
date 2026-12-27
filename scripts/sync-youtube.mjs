#!/usr/bin/env node
/**
 * Refresh `content/youtube/videos.json`, the static homepage video sections,
 * and the auto-generated episode notes in this checkout. The sync itself lives
 * in src/lib/youtube-sync-core.mjs, shared with the Worker cron; this file only
 * reads and writes the repository.
 *
 *   node scripts/sync-youtube.mjs                 live fetch, write files
 *   node scripts/sync-youtube.mjs --from-catalog  re-render from the saved catalog
 *   node scripts/sync-youtube.mjs --cron          live fetch, commit through GitHub
 */
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
	EPISODE_FILE,
	planEpisodePosts,
	planSync,
	runCron as runCoreCron,
} from "../src/lib/youtube-sync-core.mjs";

function repoRoot() {
	const here = fileURLToPath(new URL(".", import.meta.url)).replaceAll("\\", "/");
	if (here.endsWith("/scripts/")) {
		return new URL("../", import.meta.url);
	}
	return pathToFileURL(`${process.cwd()}/`);
}

const ROOT = repoRoot();
const CATALOG_URL = new URL("content/youtube/videos.json", ROOT);
const HOMEPAGE_URL = new URL("public/channel/index.html", ROOT);
const BLOG_DIR = new URL("content/blog/", ROOT);

async function readCatalog() {
	try {
		return JSON.parse(await readFile(CATALOG_URL, "utf8"));
	} catch {
		return null;
	}
}

async function readEpisodeSources() {
	await mkdir(BLOG_DIR, { recursive: true });
	const sources = new Map();
	for (const name of await readdir(fileURLToPath(BLOG_DIR))) {
		if (EPISODE_FILE.test(name)) {
			sources.set(name, await readFile(new URL(name, BLOG_DIR), "utf8"));
		}
	}
	return sources;
}

async function readInputs() {
	const [existing, homepage, episodeSources] = await Promise.all([
		readCatalog(),
		readFile(HOMEPAGE_URL, "utf8"),
		readEpisodeSources(),
	]);
	return { existing, homepage, episodeSources };
}

async function runSync({ write = true, fromCatalog = false } = {}) {
	const result = await planSync({ ...(await readInputs()), fromCatalog });
	if (write) {
		for (const name of result.removedPosts) {
			await unlink(new URL(name, BLOG_DIR));
		}
		for (const file of result.files) {
			await writeFile(new URL(file.path, ROOT), file.content);
		}
	}
	return result;
}

async function syncEpisodePosts(videos, { write }) {
	const plan = planEpisodePosts(videos, await readEpisodeSources());
	if (write) {
		for (const name of plan.removed) {
			await unlink(new URL(name, BLOG_DIR));
		}
		for (const post of plan.written) {
			await writeFile(new URL(post.name, BLOG_DIR), post.content);
		}
	}
	return {
		written: plan.written.map(({ path, content }) => ({ path, content })),
		removed: plan.removed,
	};
}

async function runCron() {
	return runCoreCron(await readInputs());
}

async function main() {
	if (process.argv.includes("--cron")) {
		process.stdout.write(`${JSON.stringify(await runCron())}\n`);
		return;
	}
	const fromCatalog = process.argv.includes("--from-catalog");
	const result = await runSync({ write: true, fromCatalog });
	console.log(
		`Wrote ${result.total} videos (${result.source}). added=${result.added.length} removed=${result.removed.length}`
	);
	if (result.removedPosts.length > 0) {
		console.log(`Pruned episode posts: ${result.removedPosts.join(", ")}`);
	}
}

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);
if (isDirectRun) {
	main().catch((error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	});
}

export {
	acceptPublicAllowlist,
	attachFullEpisodes,
	collectLiveCatalog,
	commitCatalogToGithub,
	cronPublishPlan,
	episodeSlug,
	extractLinkedVideoId,
	fetchText,
	firstParagraph,
	HOMEPAGE_LONG_FORM,
	inferFormat,
	isChannelListingPage,
	keepPublicVideos,
	mergeVideo,
	needsWatchDetails,
	overviewFromDescription,
	parseChapters,
	patchHomepage,
	rejectEmptyCatalogReplacement,
	requestLabel,
	SERVER_ERROR_RETRIES,
	scriptJson,
	serializeCatalog,
	shortOverviewFallback,
	toIsoDateTime,
} from "../src/lib/youtube-sync-core.mjs";
export { runSync, syncEpisodePosts };
