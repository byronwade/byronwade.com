import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import matter from "gray-matter";
import { afterEach, beforeEach, test, vi } from "vitest";
import { generateOGImageUrl } from "../src/lib/seo.ts";

const fixture = vi.hoisted(() => {
	const image = { asPng: vi.fn(), free: vi.fn() };
	const renderer = { render: vi.fn(), free: vi.fn() };
	return {
		image,
		renderer,
		Resvg: vi.fn(
			class {
				render() {
					return renderer.render();
				}
				free() {
					renderer.free();
				}
			}
		),
		assetsFetch: vi.fn(),
		satori: vi.fn(),
	};
});

vi.mock("cloudflare:workers", () => ({ env: { ASSETS: { fetch: fixture.assetsFetch } } }));
vi.mock("@resvg/resvg-wasm", () => ({ Resvg: fixture.Resvg, initWasm: vi.fn() }));
vi.mock("@resvg/resvg-wasm/index_bg.wasm", () => ({ default: {} }));
vi.mock("satori/layout.wasm", () => ({ default: {} }));
vi.mock("satori/standalone", () => ({ default: fixture.satori, init: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options) => options }));

const { Route } = await import("../src/routes/api/og.tsx");
const get = (url) => Route.server.handlers.GET({ request: new Request(url) });
const png = new Uint8Array([137, 80, 78, 71]);
const PUBLIC_CACHE = /public/;
let cache;
let open;

beforeEach(() => {
	vi.clearAllMocks();
	fixture.assetsFetch.mockImplementation(() => new Response(new Uint8Array([0])));
	fixture.satori.mockResolvedValue("<svg/>");
	fixture.renderer.render.mockReturnValue(fixture.image);
	fixture.image.asPng.mockReturnValue(png);
	cache = { match: vi.fn(), put: vi.fn() };
	open = vi.fn().mockResolvedValue(cache);
	vi.stubGlobal("caches", { open });
	vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => vi.unstubAllGlobals());

test("normal cards retain their title, PNG bytes and cache policy, and free both allocations", async () => {
	const url = generateOGImageUrl({ title: "Byron Wade" });
	const response = await get(url);
	assert.equal(response.status, 200);
	assert.equal(response.headers.get("Content-Type"), "image/png");
	assert.match(response.headers.get("Cache-Control"), PUBLIC_CACHE);
	assert.deepEqual(new Uint8Array(await response.arrayBuffer()), png);
	const content = fixture.satori.mock.lastCall[0].props.children[2].props.children;
	assert.equal(content[1].props.children, "Byron Wade");
	assert.equal(cache.put.mock.calls.length, 1);
	assert.equal(cache.put.mock.calls[0][0].url, url);
	assert.equal(fixture.image.free.mock.calls.length, 1);
	assert.equal(fixture.renderer.free.mock.calls.length, 1);
	assert.ok(
		fixture.image.free.mock.invocationCallOrder[0] <
			fixture.renderer.free.mock.invocationCallOrder[0]
	);
});

for (const stage of ["render", "asPng"]) {
	test(`${stage} failure frees every allocated WASM object and is never cached`, async () => {
		const action = stage === "render" ? fixture.renderer.render : fixture.image.asPng;
		action.mockImplementationOnce(() => {
			throw new Error("Fixture rendering failure");
		});
		const response = await get("https://example.com/api/og?title=Byron+Wade");
		assert.equal(response.status, 500);
		assert.equal(response.headers.get("Cache-Control"), "no-store");
		assert.equal(fixture.renderer.free.mock.calls.length, 1);
		assert.equal(fixture.image.free.mock.calls.length, stage === "render" ? 0 : 1);
		assert.equal(cache.put.mock.calls.length, 0);
	});
}

test("a cache hit returns without allocating a renderer", async () => {
	const cached = new Response(png);
	cache.match.mockResolvedValue(cached);
	assert.equal(await get("https://example.com/api/og?title=Byron+Wade"), cached);
	assert.equal(fixture.Resvg.mock.calls.length, 0);
});

test("long titles are clipped at a word boundary and still render without caching", async () => {
	const url = generateOGImageUrl({ title: "Plumbing ".repeat(1000) });
	const response = await get(url);
	assert.equal(response.status, 200);
	const content = fixture.satori.mock.lastCall[0].props.children[2].props.children;
	assert.equal(content[1].props.children, `${"Plumbing ".repeat(22).trim()}…`);
	assert.equal(response.headers.get("Cache-Control"), "no-store");
	assert.equal(open.mock.calls.length, 0);
});

for (const query of [
	`title=${"x".repeat(201)}`,
	`description=${"x".repeat(1025)}`,
	`date=${"x".repeat(33)}`,
	"type=unknown",
	"tracking=first",
	"tracking=second",
	"title=First&title=Second",
	"description=First&description=Second",
	"title=Byron+Wade&",
	"title=Byron%20Wade",
	`title=Byron+Wade${"&".repeat(8000)}`,
]) {
	test(`noncanonical query bypasses cache: ${query.slice(0, 40)}`, async () => {
		const response = await get(`https://example.com/api/og?${query}`);
		assert.equal(response.status, 200);
		assert.equal(response.headers.get("Cache-Control"), "no-store");
		assert.equal(open.mock.calls.length, 0);
	});
}

test("inclusive query limits remain cacheable and preserve normal title text", async () => {
	const title = "x".repeat(200);
	const response = await get(generateOGImageUrl({ title, description: "x".repeat(1024) }));
	assert.equal(response.status, 200);
	assert.equal(cache.put.mock.calls.length, 1);
	const content = fixture.satori.mock.lastCall[0].props.children[2].props.children;
	assert.equal(content[1].props.children, title);
	assert.equal(content[2].props.children, `${"x".repeat(120)}…`);
});

test("all current authored blog OG URLs remain cacheable with identical title text", async () => {
	const posts = readdirSync("content/blog")
		.filter((name) => name.endsWith(".md"))
		.map((file) => matter(readFileSync(`content/blog/${file}`, "utf8")).data);
	await Promise.all(
		posts.map(async (data) => {
			const response = await get(
				generateOGImageUrl({
					title: String(data.title),
					description: data.excerpt,
					type: "article",
					date: data.date instanceof Date ? data.date.toISOString() : String(data.date),
				})
			);
			assert.equal(response.status, 200, data.title);
			assert.match(response.headers.get("Cache-Control"), PUBLIC_CACHE, data.title);
		})
	);
	const titles = fixture.satori.mock.calls.map(
		([element]) => element.props.children[2].props.children[1].props.children
	);
	assert.deepEqual(titles.toSorted(), posts.map((data) => String(data.title)).toSorted());
});
