#!/usr/bin/env node
// Builds and ships the Cloudflare Worker with DEPLOY_TARGET=cloudflare set, on any OS.
//   node scripts/cloudflare.mjs build     OpenNext build into .open-next/
//   node scripts/cloudflare.mjs preview   build, then serve it locally in workerd
//   node scripts/cloudflare.mjs upload    build, then upload a version with a preview URL (no traffic change)
//   node scripts/cloudflare.mjs deploy    build, then deploy to production traffic
import { spawnSync } from "node:child_process";

import { copyFileSync, cpSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Only these files belong in the Worker virtual filesystem. Keep the module
// root separate from public static assets, build caches and server traces.
function stageRuntime() {
	const root = ".open-next/runtime";
	cpSync("public/channel", ".open-next/assets/channel", { recursive: true });
	const files = [
		"assets/og/inter-og-regular.ttf",
		"assets/og/inter-og-medium.ttf",
		"assets/space/hubble-xdf-card.jpg",
		"public/icon-192x192.png",
	];
	for (const folder of ["content/blog", "content/projects"]) {
		for (const name of readdirSync(folder)) {
			if (name.endsWith(".md")) {
				files.push(join(folder, name));
			}
		}
	}
	for (const path of files) {
		const target = join(root, path);
		mkdirSync(dirname(target), { recursive: true });
		copyFileSync(path, target);
	}
	copyFileSync("scripts/worker-entry.mjs", join(root, "entry.js"));
}

const command = process.argv[2];
if (!["build", "preview", "upload", "deploy", "stage"].includes(command)) {
	console.error("Expected build, preview, upload, deploy or stage");
	process.exit(2);
}
const cli = fileURLToPath(
	new URL("../node_modules/@opennextjs/cloudflare/dist/cli/index.js", import.meta.url)
);
function run(step, args = []) {
	const result = spawnSync(process.execPath, [cli, step, ...args], {
		env: {
			...process.env,
			CLOUDFLARE_ACCOUNT_ID: "7394204a70731bdea88aef080b02ad21",
			DEPLOY_TARGET: "cloudflare",
			NEXT_TELEMETRY_DISABLED: "1",
		},
		stdio: "inherit",
	});
	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
}
if (command !== "stage") {
	run("build", command === "build" ? process.argv.slice(3) : []);
}
stageRuntime();
if (command !== "build" && command !== "stage") {
	run(command, process.argv.slice(3));
}
