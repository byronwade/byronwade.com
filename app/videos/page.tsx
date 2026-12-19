import { JsonLd } from "@/components/common/json-ld";
import { PageHeader } from "@/components/layout/page";
import { measureClass, SiteShell } from "@/components/layout/site-shell";
import { VideoCatalog } from "@/components/videos/video-catalog";
import { ArrowUpRight, Play, Search, X } from "@/lib/icons";
import {
	generateBreadcrumbStructuredData,
	generateCollectionPageStructuredData,
	generateMetadata as generateSEOMetadata,
	generateVideoObjectStructuredData,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getYoutubePlaylists, getYoutubeVideos, youtubeSubscribeUrl } from "@/lib/youtube";

const title = "Leaks & Logic videos";
const description =
	"Plumbing investigations from Leaks & Logic: long-form episodes and shorts on PEX, traps, frozen pipes, and how drain-waste-vent systems actually fail.";

export function generateMetadata() {
	return generateSEOMetadata({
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
}

export default function VideosPage() {
	const videos = getYoutubeVideos();
	const playlists = getYoutubePlaylists();
	const collection = generateCollectionPageStructuredData({
		name: title,
		description,
		url: `${siteUrl}/videos`,
		items: videos.map((video) => generateVideoObjectStructuredData(video, playlists)),
	});
	const breadcrumbs = generateBreadcrumbStructuredData([
		{ name: "Home", url: siteUrl },
		{ name: "Videos", url: `${siteUrl}/videos` },
	]);

	return (
		<>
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
									href={youtubeSubscribeUrl()}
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
