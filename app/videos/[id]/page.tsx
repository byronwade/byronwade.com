import { notFound } from "next/navigation";
import { JsonLd } from "@/components/common/json-ld";
import { pageTitleClass, Section } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Link } from "@/components/ui/link";
import { FullEpisodeCard } from "@/components/videos/full-episode-card";
import { VideoDescription } from "@/components/videos/video-description";
import { YoutubePlayer } from "@/components/videos/youtube-player";
import { getBlogPostByYoutubeId } from "@/lib/blog";
import { Play } from "@/lib/icons";
import { safeFormatDate } from "@/lib/markdown-utils";
import {
	generateBreadcrumbStructuredData,
	generateMetadata as generateSEOMetadata,
	generateVideoObjectStructuredData,
} from "@/lib/seo";
import { leaksAndLogic, siteUrl } from "@/lib/site";
import {
	getRelatedVideos,
	getYoutubePlaylists,
	getYoutubeVideo,
	getYoutubeVideos,
	isYoutubeVideoId,
	videoFormatLabel,
	videoPageUrl,
	youtubeWatchAt,
	youtubeWatchUrl,
} from "@/lib/youtube";

interface VideoPageProps {
	params: Promise<{ id: string }>;
}

export function generateStaticParams() {
	return getYoutubeVideos().map((video) => ({ id: video.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: VideoPageProps) {
	const { id } = await params;
	const video = getYoutubeVideo(id);
	if (!video) {
		return generateSEOMetadata({
			title: "Video not found",
			canonical: `${siteUrl}/videos`,
			noindex: true,
		});
	}
	return generateSEOMetadata({
		title: video.title,
		description: video.overview,
		keywords: [leaksAndLogic.name, videoFormatLabel(video.format), "YouTube", "Plumbing"],
		canonical: videoPageUrl(video.id),
		publishedTime: video.publishedAt,
		type: "video.other",
	});
}

export default async function VideoPage({ params }: VideoPageProps) {
	const { id } = await params;
	if (!isYoutubeVideoId(id)) {
		notFound();
	}
	const video = getYoutubeVideo(id);
	if (!video) {
		notFound();
	}
	const playlists = getYoutubePlaylists();
	const series = playlists.filter((playlist) => video.playlists.includes(playlist.id));
	const related = getRelatedVideos(video);
	const published = safeFormatDate(video.publishedAt);
	const fieldNote = await getBlogPostByYoutubeId(video.id);
	const fullEpisode = video.fullVideoId ? getYoutubeVideo(video.fullVideoId) : undefined;
	const description = video.description || video.overview;
	const jsonLd = generateVideoObjectStructuredData(video, playlists);
	const breadcrumbs = generateBreadcrumbStructuredData([
		{ name: "Home", url: siteUrl },
		{ name: "Videos", url: `${siteUrl}/videos` },
		{ name: video.title, url: videoPageUrl(video.id) },
	]);

	return (
		<>
			<JsonLd data={jsonLd} />
			<JsonLd data={breadcrumbs} />
			<SiteShell className="video-detail" profile="showcase">
				<header className="flex flex-col gap-2">
					<h1 className={pageTitleClass}>{video.title}</h1>
					<p className="text-copy-13 text-muted-foreground">
						{videoFormatLabel(video.format)}
						{published ? (
							<>
								{" · "}
								<time dateTime={video.publishedAt}>{published}</time>
							</>
						) : null}
						{video.durationLabel ? ` · ${video.durationLabel}` : null}
					</p>
				</header>
				<YoutubePlayer
					className={video.format === "short" ? "mx-auto max-w-56" : undefined}
					durationLabel={video.durationLabel}
					format={video.format}
					playIcon={<Play aria-hidden="true" className="size-5" weight="fill" />}
					priority
					title={video.title}
					videoId={video.id}
				/>
				{fullEpisode ? (
					<Section title="Watch the full episode">
						<FullEpisodeCard video={fullEpisode} />
					</Section>
				) : null}
				<VideoDescription
					description={description}
					hasChapters={Boolean(video.chapters && video.chapters.length > 0)}
				/>
				{video.chapters && video.chapters.length > 0 ? (
					<Section title="Chapters">
						<ol className="flex flex-col gap-2">
							{video.chapters.map((chapter) => (
								<li key={`${chapter.seconds}-${chapter.label}`}>
									<a
										className="link-action"
										href={youtubeWatchAt(video.id, chapter.seconds)}
										rel="noopener noreferrer"
										target="_blank"
									>
										<span className="font-mono text-copy-12 text-muted-foreground tabular-nums">
											{chapter.start}
										</span>{" "}
										{chapter.label}
										<span className="sr-only"> (opens in a new tab)</span>
									</a>
								</li>
							))}
						</ol>
					</Section>
				) : null}
				{fieldNote ? (
					<p className="text-body text-copy-14">
						Field note:{" "}
						<Link className="link-underline" href={`/blog/${fieldNote.slug}`}>
							{fieldNote.title}
						</Link>
					</p>
				) : null}
				{series.length > 0 ? (
					<p className="text-body text-copy-14">
						In{" "}
						{series.map((playlist, index) => (
							<span key={playlist.id}>
								{index > 0 ? ", " : null}
								<a
									className="link-underline"
									href={playlist.url}
									rel="noopener noreferrer"
									target="_blank"
								>
									{playlist.title}
									<span className="sr-only"> (opens in a new tab)</span>
								</a>
							</span>
						))}
						.
					</p>
				) : null}
				<p className="flex flex-wrap gap-x-4">
					<a
						className="link-action"
						href={youtubeWatchUrl(video.id)}
						rel="noopener noreferrer"
						target="_blank"
					>
						Watch on YouTube
						<span className="sr-only"> (opens in a new tab)</span>
					</a>
					<Link className="link-action" href="/videos">
						All videos
					</Link>
					<Link className="link-action" href="/books">
						Books
					</Link>
				</p>
				{related.length > 0 ? (
					<Section description="From the same playlist or format." title="Related videos">
						<ul className="flex flex-col gap-3">
							{related.map((item) => (
								<li key={item.id}>
									<Link className="link-action" href={`/videos/${item.id}`}>
										{item.title}
									</Link>
									<p className="text-copy-12 text-muted-foreground">
										{videoFormatLabel(item.format)}
										{item.durationLabel ? ` · ${item.durationLabel}` : null}
									</p>
								</li>
							))}
						</ul>
					</Section>
				) : null}
			</SiteShell>
		</>
	);
}
