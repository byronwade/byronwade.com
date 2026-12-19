import { JsonLd } from "@/components/common/json-ld";
import { Section } from "@/components/layout/page";
import { Sheet } from "@/components/layout/sheet";
import { ArrowUpRight, Play } from "@/lib/icons";
import { generateVideoObjectStructuredData } from "@/lib/seo";
import { leaksAndLogic } from "@/lib/site";
import { YoutubeEmbed } from "./youtube-embed";

const videoJsonLd = generateVideoObjectStructuredData();

export function HomeLeaksAndLogic() {
	const { channelUrl, featuredVideo, handle, logoPath, name, playlist } = leaksAndLogic;

	return (
		<Section
			description="Plumbing investigations from the pipe outward. I film the failures I used to repair."
			link={
				<a
					className="link-action shrink-0"
					href={channelUrl}
					rel="noopener noreferrer"
					target="_blank"
				>
					{handle}
					<ArrowUpRight aria-hidden="true" className="size-3.5" />
					<span className="sr-only"> (opens in a new tab)</span>
				</a>
			}
			title={name}
		>
			<JsonLd data={videoJsonLd} />
			<Sheet
				caption={
					<>
						Featured episode of{" "}
						<a
							className="link-underline"
							href={playlist.url}
							rel="noopener noreferrer"
							target="_blank"
						>
							{playlist.title}
							<span className="sr-only"> (opens in a new tab)</span>
						</a>
						.
					</>
				}
			>
				<div className="flex items-start gap-3 px-1.5 pt-1 pb-3">
					{/* biome-ignore lint/performance/noImgElement: local AVIF; next/image would steal the layout's Image chunk. */}
					<img
						alt=""
						className="size-10 shrink-0 rounded-md"
						decoding="async"
						height={40}
						src={logoPath}
						width={40}
					/>
					<div className="flex min-w-0 flex-col gap-1.5">
						<h3 className="font-medium text-copy-14 text-foreground">{featuredVideo.label}</h3>
						<p className="text-pretty text-body text-copy-14">{featuredVideo.title}</p>
					</div>
				</div>
				<YoutubeEmbed
					playIcon={<Play aria-hidden="true" className="size-5" />}
					thumbnailSrc={featuredVideo.thumbnailPath}
					title={featuredVideo.label}
					videoId={featuredVideo.id}
					watchUrl={featuredVideo.watchUrl}
				/>
			</Sheet>
		</Section>
	);
}
