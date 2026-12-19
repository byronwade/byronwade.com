import { JsonLd } from "@/components/common/json-ld";
import { PageHeader } from "@/components/layout/page";
import { measureClass, SiteShell } from "@/components/layout/site-shell";
import { VideoCatalog } from "@/components/videos/video-catalog";
import { Play } from "@/lib/icons";
import {
	generateBreadcrumbStructuredData,
	generateCollectionPageStructuredData,
	generateMetadata as generateSEOMetadata,
	generateVideoObjectStructuredData,
} from "@/lib/seo";
import { leaksAndLogic, siteUrl } from "@/lib/site";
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
			<SiteShell profile="showcase" width="wide">
				<div className={`${measureClass} flex flex-col gap-5`}>
					<PageHeader
						kicker="Videos"
						lede="Plumbing investigations from the field. Watch here, or open an episode for notes and related videos."
						title="Videos"
					/>
					<p className="text-body text-copy-14">
						{leaksAndLogic.name} on{" "}
						<a
							className="link-underline"
							href={leaksAndLogic.channelUrl}
							rel="noopener noreferrer"
							target="_blank"
						>
							YouTube
							<span className="sr-only"> (opens in a new tab)</span>
						</a>
						. {videos.length} public videos, with more to come.
					</p>
				</div>
				<VideoCatalog
					playIcon={<Play aria-hidden="true" className="size-5" weight="fill" />}
					playlists={playlists}
					subscribeHref={youtubeSubscribeUrl()}
					videos={videos}
				/>
			</SiteShell>
		</>
	);
}
