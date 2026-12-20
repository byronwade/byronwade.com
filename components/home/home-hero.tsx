import Link from "next/link";
import { Orbit } from "@/components/common/orbit";
import { pageTitleClass } from "@/components/layout/page";
import { ArrowRight } from "@/lib/icons";
import { leaksAndLogic } from "@/lib/site";
import { cn } from "@/lib/utils";
import { getLongFormVideos, getYoutubeVideos } from "@/lib/youtube";
import { HomeActions } from "./home-actions";

function Fact({ value, label }: { value: string; label: string }) {
	return (
		<div className="flex flex-col gap-1">
			<dt className="text-copy-12 text-muted-foreground">{label}</dt>
			<dd className="order-first font-medium text-heading-20 tabular-nums">{value}</dd>
		</div>
	);
}

export function HomeHero() {
	const videos = getYoutubeVideos();
	const episodes = getLongFormVideos();
	return (
		<section aria-labelledby="home-title" className="flex flex-col gap-8">
			<div className="flex flex-col items-start gap-5">
				<div className="flex w-full items-center justify-between gap-4">
					<p className="text-copy-13 text-muted-foreground">
						Master plumber and host of Leaks & Logic
					</p>
					<Orbit className="-my-3.5 size-12 shrink-0 sm:hidden" />
				</div>
				<h1
					className={cn(
						pageTitleClass,
						"w-full sm:grid sm:grid-cols-[minmax(0,1fr)_7rem] sm:items-center sm:gap-4"
					)}
					id="home-title"
				>
					<span className="wrap-anywhere min-w-0 text-balance">
						I plumb houses. Then I film what actually failed.
					</span>
					<Orbit className="hidden size-28 justify-self-end sm:block" />
				</h1>
				<p className="text-pretty text-body text-copy-16 leading-relaxed">
					Master plumber licensed in Georgia and California. I used to run Wade’s Plumbing &amp;
					Septic in Santa Cruz County. Now I do day-to-day residential service plumbing and
					estimating across North Georgia, and I share those jobs on{" "}
					<a
						className="link-underline"
						href={leaksAndLogic.channelUrl}
						rel="noopener noreferrer"
						target="_blank"
					>
						{leaksAndLogic.name}
						<span className="sr-only"> (opens in a new tab)</span>
					</a>
					. Two books are in progress:{" "}
					<Link className="link-underline" href="/books/plumbing-code-playbook" prefetch={false}>
						Plumbing Code Playbook
					</Link>{" "}
					and{" "}
					<Link className="link-underline" href="/books/the-trust-sale" prefetch={false}>
						The Trust Sale
					</Link>
					.
				</p>
				<HomeActions arrow={<ArrowRight aria-hidden="true" className="size-4" />} />
			</div>
			<dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5rem),1fr))] gap-4">
				<Fact label="Public videos" value={String(videos.length)} />
				<Fact label="Long-form episodes" value={String(episodes.length)} />
				<Fact label="Licenses" value="GA · CA" />
			</dl>
		</section>
	);
}
