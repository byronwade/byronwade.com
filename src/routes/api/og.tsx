import { env } from "cloudflare:workers";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import { createFileRoute } from "@tanstack/react-router";
import layoutWasm from "satori/layout.wasm";
import satori, { init as initSatori } from "satori/standalone";
import { safeFormatDate } from "@/lib/markdown-utils";
import { type OGImageType, ogImageTypes } from "@/lib/seo";

const siteName = "Byron Wade";
const WIDTH = 1200;
const HEIGHT = 630;

// Satori cannot read oklch, so these are the sRGB values of the dark (deep
// space) Thorbis tokens in src/styles/globals.css, the site's default theme; the
// share card is the space theme in one frame, over the same Hubble photograph.
// tests/share-card.test.mjs fails when they drift.
const palette = {
	background: "#050714", // --thorbis-bg (dark)
	foreground: "#f1f5fa", // --thorbis-fg (dark)
	body: "#d7deec", // --thorbis-body (dark)
	marker: "#a8b1c5", // --thorbis-marker (dark)
	border: "#1d1f2b", // --thorbis-border over --thorbis-bg (dark)
	planet: "#0e1329", // --space-planet (dark)
	rim: "#4e7de8", // --thorbis-accent (dark)
};

const kickers: Record<OGImageType, string | undefined> = {
	article: "Blog",
	blog: undefined,
	project: "Project",
	website: undefined,
};

/** Cards depend only on their query and the deployed assets, never on a visitor. */
const CARD_CACHE_CONTROL = "public, max-age=86400, s-maxage=604800";

// Workers cannot compile WebAssembly from bytes, so both engines start from the
// modules Wrangler bundles (`*.wasm` imports), once per isolate.
let engines: Promise<void> | undefined;
function startEngines(): Promise<void> {
	engines ??= Promise.all([initSatori(layoutWasm), initWasm(resvgWasm)]).then(() => undefined);
	return engines;
}

// Asset URLs keep the request's origin: in `vite dev` the ASSETS binding proxies to
// the Vite server, which refuses hosts it does not know with a 403.
async function assetBytes(path: string, origin: string): Promise<ArrayBuffer> {
	const response = await env.ASSETS.fetch(new URL(path, origin));
	if (!response.ok) {
		throw new Error(`Share card asset ${path} answered ${response.status}`);
	}
	return response.arrayBuffer();
}

function dataUrl(bytes: ArrayBuffer, type: string): string {
	let binary = "";
	for (const byte of new Uint8Array(bytes)) {
		binary += String.fromCharCode(byte);
	}
	return `data:${type};base64,${btoa(binary)}`;
}

// Static Inter instances of the site's own Latin face (scripts/build-og-fonts.py).
// Satori reads TTF but not the WOFF2 the pages use. Without these it would fall
// back to a font the site never shows, so a missing file fails the request instead.
let assets:
	| Promise<{ regular: ArrayBuffer; medium: ArrayBuffer; mark: string; sky: string }>
	| undefined;
function loadAssets(origin: string) {
	assets ??= Promise.all([
		assetBytes("/og/inter-og-regular.ttf", origin),
		assetBytes("/og/inter-og-medium.ttf", origin),
		assetBytes("/icon-192x192.png", origin),
		// The Hubble eXtreme Deep Field, dimmed under the type (scripts/build-space-band.py).
		assetBytes("/og/hubble-xdf-card.jpg", origin),
	]).then(([regular, medium, mark, sky]) => ({
		regular,
		medium,
		mark: dataUrl(mark, "image/png"),
		sky: dataUrl(sky, "image/jpeg"),
	}));
	// A failed load is retried by the next request rather than cached for the isolate.
	assets.catch(() => {
		assets = undefined;
	});
	return assets;
}

// About two lines of the description at 30px. lineClamp stays as the backstop,
// but it would cut mid-word.
const descriptionLimit = 120;
const titleLimit = 200;
// Metadata descriptions can exceed the two visible lines. Bound the requested
// values separately so the site's existing URLs remain cacheable unchanged.
const cacheParamLimits = new Map([
	["title", titleLimit],
	["description", 1024],
	["type", 7],
	["date", 32],
]);
const TRAILING_PUNCTUATION = /[\s,;:.–—-]+$/;

function clip(text: string, limit: number): string {
	if (text.length <= limit) {
		return text;
	}
	const cut = text.slice(0, limit + 1);
	const lastSpace = cut.lastIndexOf(" ");
	return `${cut.slice(0, lastSpace > 0 ? lastSpace : limit).replace(TRAILING_PUNCTUATION, "")}…`;
}

function readType(value: string | null): OGImageType {
	return ogImageTypes.find((type) => type === value) ?? "website";
}

function canCache({ search, searchParams }: URL): boolean {
	// The Cache API keys the raw URL. Match the site's URLSearchParams encoding
	// so redundant separators or alternate escapes cannot create extra entries.
	if (search.slice(1) !== searchParams.toString()) {
		return false;
	}
	for (const [name, value] of searchParams) {
		const limit = cacheParamLimits.get(name);
		if (limit === undefined || value.length > limit || searchParams.getAll(name).length !== 1) {
			return false;
		}
	}
	const type = searchParams.get("type");
	return type === null || ogImageTypes.some((known) => known === type);
}

async function renderCard(request: Request, cacheable: boolean): Promise<Response> {
	try {
		const { origin, searchParams } = new URL(request.url);
		const title = clip(searchParams.get("title") || siteName, titleLimit);
		const description = clip(searchParams.get("description") || "", descriptionLimit);
		const type = readType(searchParams.get("type"));
		const date = safeFormatDate(searchParams.get("date"));
		const kicker = [kickers[type], date].filter(Boolean).join(" · ");
		const titleIsName = title === siteName;

		const [{ regular, medium, mark, sky }] = await Promise.all([
			loadAssets(origin),
			startEngines(),
		]);

		const svg = await satori(
			<div
				style={{
					height: "100%",
					width: "100%",
					display: "flex",
					flexDirection: "column",
					justifyContent: "space-between",
					backgroundColor: palette.background,
					color: palette.foreground,
					fontFamily: "Inter",
					padding: "72px 80px 64px",
					position: "relative",
				}}
			>
				<img
					alt=""
					height={HEIGHT}
					src={sky}
					style={{ position: "absolute", left: 0, top: 0 }}
					width={WIDTH}
				/>
				{/* The footer's planet horizon, rising from the card's lower right. */}
				<div
					style={{
						position: "absolute",
						left: 640,
						top: 430,
						width: 1100,
						height: 1100,
						borderRadius: 999,
						backgroundColor: palette.planet,
						border: `2px solid ${palette.rim}`,
					}}
				/>
				<div style={{ display: "flex", flexDirection: "column" }}>
					{kicker && (
						<div style={{ fontSize: 26, color: palette.marker, marginBottom: 28 }}>{kicker}</div>
					)}
					<div
						style={{
							display: "block",
							fontSize: title.length > 48 ? 60 : 76,
							fontWeight: 500,
							lineHeight: 1.12,
							letterSpacing: "-0.025em", // tracking-tight, as on the page titles
							lineClamp: 3,
						}}
					>
						{title}
					</div>
					{description && (
						<div
							style={{
								display: "block",
								marginTop: 28,
								maxWidth: 980,
								fontSize: 30,
								lineHeight: 1.45,
								color: palette.body,
								lineClamp: 2,
							}}
						>
							{description}
						</div>
					)}
				</div>
				<div
					style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						borderTop: `2px solid ${palette.border}`,
						paddingTop: 32,
					}}
				>
					<div style={{ display: "flex", alignItems: "center" }}>
						<img src={mark} alt="" width={48} height={43} />
						<div style={{ display: "flex", flexDirection: "column", marginLeft: 18 }}>
							{!titleIsName && <div style={{ fontSize: 26, fontWeight: 500 }}>{siteName}</div>}
							<div style={{ fontSize: 22, color: palette.marker }}>Design & engineering</div>
						</div>
					</div>
					<div style={{ fontSize: 24, color: palette.marker }}>byronwade.com</div>
				</div>
			</div>,
			{
				width: WIDTH,
				height: HEIGHT,
				fonts: [
					{ name: "Inter", data: regular, style: "normal", weight: 400 },
					{ name: "Inter", data: medium, style: "normal", weight: 500 },
				],
			}
		);
		const resvg = new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } });
		try {
			const image = resvg.render();
			try {
				return new Response(image.asPng(), {
					headers: {
						"Cache-Control": cacheable ? CARD_CACHE_CONTROL : "no-store",
						"Content-Type": "image/png",
					},
				});
			} finally {
				image.free();
			}
		} finally {
			resvg.free();
		}
	} catch (error) {
		console.error("OG image generation error:", error);
		return new Response("Failed to generate OG image", {
			status: 500,
			headers: { "Cache-Control": "no-store" },
		});
	}
}

export const Route = createFileRoute("/api/og")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const cacheable = canCache(new URL(request.url));
				if (!cacheable) {
					return renderCard(request, false);
				}
				// Cards are pure functions of their address: serve repeats from this
				// data centre's cache instead of rendering again.
				// Keyed by a GET for the same address, so HEAD requests share the entry.
				const cache = await caches.open("og");
				const key = new Request(request.url);
				const cached = await cache.match(key);
				if (cached) {
					return cached;
				}
				const response = await renderCard(request, true);
				if (response.ok) {
					await cache.put(key, response.clone());
				}
				return response;
			},
		},
	},
});
