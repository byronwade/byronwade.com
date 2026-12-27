import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getBlogPostByYoutubeId } from "@/lib/blog";
import { isYoutubeVideoId } from "@/lib/youtube";
import { getRelatedVideos, getYoutubeCatalog, getYoutubeVideo } from "@/lib/youtube-catalog";

/** The /videos catalog: every public video and playlist, and the channel to subscribe to. */
export const getVideosPage = createServerFn({ method: "GET" }).handler(() => {
	const { channel, playlists, videos } = getYoutubeCatalog();
	return { channelUrl: channel.url, playlists, videos };
});

/** One video's page data. Ids that are not in the public catalog are a real 404. */
export const getVideoPage = createServerFn({ method: "GET" })
	.validator((data: unknown) => {
		if (typeof data !== "string") {
			throw new TypeError("Expected a video id");
		}
		return data;
	})
	.handler(({ data: id }) => {
		const video = isYoutubeVideoId(id) ? getYoutubeVideo(id) : undefined;
		if (!video) {
			throw notFound();
		}
		const { playlists } = getYoutubeCatalog();
		const fieldNote = getBlogPostByYoutubeId(video.id);
		return {
			video,
			playlists,
			related: getRelatedVideos(video),
			fullEpisode: video.fullVideoId ? getYoutubeVideo(video.fullVideoId) : undefined,
			fieldNote: fieldNote ? { slug: fieldNote.slug, title: fieldNote.title } : undefined,
		};
	});
