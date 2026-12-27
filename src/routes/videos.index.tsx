import { createFileRoute } from "@tanstack/react-router";
import { JsonLd } from "@/components/common/json-ld";
import { RepeatedMeta } from "@/components/common/page-meta";
import { PageHeader } from "@/components/layout/page";
import { measureClass, SiteShell } from "@/components/layout/site-shell";
import { VideoCatalog } from "@/components/videos/video-catalog";
import { ArrowUpRight, Play, Search, X } from "@/lib/icons";
import {
	generateBreadcrumbStructuredData,
	generateCollectionPageStructuredData,
	generateMetadata,
	generateVideoObjectStructuredData,
	routeHead,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { youtubeSubscribeUrl } from "@/lib/youtube";
import { getVideosPage } from "@/server/videos";

const title = "Leaks & Logic videos";
const description =
	"Plumbing investigations from Leaks & Logic: long-form episodes and shorts on PEX, traps, frozen pipes, and how drain-waste-vent systems actually fail.";

const page = generateMetadata({
	title,
	description,
	keywords: [
		"Leaks & Logic",
		"Plumbing videos",
		"YouTube",
		"PEX",
		"Drain-waste-vent",
		"Frozen pipes",
	],
	canonical: `${siteUrl}/videos`,
});

const breadcrumbs = generateBreadcrumbStructuredData([
	{ name: "Home", url: siteUrl },
	{ name: "Videos", url: `${siteUrl}/videos` },
]);

export const Route = createFileRoute("/videos/")({
	loader: () => getVideosPage(),
	head: () => routeHead(page),
	component: VideosPage,
});

function VideosPage() {
	const { channelUrl, playlists, videos } = Route.useLoaderData();
	const collection = generateCollectionPageStructuredData({
		name: title,
		description,
		url: `${siteUrl}/videos`,
		items: videos.map((video) => generateVideoObjectStructuredData(video, playlists)),
	});

	return (
		<>
			<RepeatedMeta tags={page.repeated} />
			<JsonLd data={collection} />
			<JsonLd data={breadcrumbs} />
			<SiteShell className="catalog-page" profile="showcase" width="wide">
				<div className={measureClass}>
					<PageHeader
						lede="Plumbing investigations from the field."
						meta={
							<>
								<span>{videos.length} videos</span>
								<span aria-hidden="true">·</span>
								<a
									className="catalog-subscribe link-underline"
									href={youtubeSubscribeUrl(channelUrl)}
									rel="noopener noreferrer"
									target="_blank"
								>
									Subscribe on YouTube
									<ArrowUpRight aria-hidden="true" className="size-3.5" />
									<span className="sr-only"> (opens in a new tab)</span>
								</a>
							</>
						}
						title="Videos"
					/>
				</div>
				<VideoCatalog
					clearIcon={<X aria-hidden="true" className="size-4" />}
					playIcon={<Play aria-hidden="true" className="size-5" weight="fill" />}
					playlists={playlists}
					searchIcon={<Search aria-hidden="true" className="size-4" />}
					videos={videos}
				/>
			</SiteShell>
		</>
	);
}
