// Thorbis Design port: rules/page + guidelines/specimen @ 46b6654.
// Showcase adaptation; provenance and sync: docs/THORBIS-DESIGN-PORT.md.

import Link from "next/link";
import { Orbit } from "@/components/common/orbit";
import { pageTitleClass } from "@/components/layout/page";
import { Sheet } from "@/components/layout/sheet";
import { ArrowRight, ArrowUpRight } from "@/lib/icons";
import { getProjects } from "@/lib/projects";
import { cn } from "@/lib/utils";
import { HomeActions } from "./home-actions";

/**
 * The chain Thorbis organizes, in the order a service call moves through it.
 * Stages, not records: there are no invented customers or totals here, so the
 * specimen cannot be mistaken for live product data.
 */
const CHAIN = [
	{ stage: "Call", detail: "The customer and the job, from the first conversation" },
	{ stage: "Schedule", detail: "An estimate and a time on the calendar" },
	{ stage: "Dispatch", detail: "The right tech, with the job’s history" },
	{ stage: "Invoice", detail: "Priced from the work that was done" },
] as const;

function Fact({ value, label }: { value: string; label: string }) {
	return (
		<div className="flex flex-col gap-1">
			<dt className="text-copy-12 text-muted-foreground">{label}</dt>
			<dd className="order-first font-medium text-heading-20 tabular-nums">{value}</dd>
		</div>
	);
}

function ThorbisSpecimen() {
	return (
		<Sheet caption="How a service call moves through Thorbis.">
			<div className="flex flex-col gap-1.5 px-1.5 pt-1 pb-3">
				<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
					<h2 className="font-medium text-copy-14 text-foreground">Thorbis</h2>
					<a
						className="link-action text-copy-13"
						href="https://thorbis.com"
						rel="noopener noreferrer"
						target="_blank"
					>
						Explore Thorbis
						<ArrowUpRight aria-hidden="true" className="size-3.5" />
						<span className="sr-only"> (opens in a new tab)</span>
					</a>
				</div>
				<p className="text-pretty text-body text-copy-14">
					I’m building Thorbis so the dispatcher, the technician and the person sending the bill all
					work from the same job history.
				</p>
			</div>
			{/* The stages read as one flight path: a dashed trajectory through a node per
			    stage, ending on the filled node where the work lands. On the measure each
			    stage is one ledger line; phones stack the detail under the stage. */}
			<ol className="relative flex flex-col gap-0.5 before:pointer-events-none before:absolute before:top-5 before:bottom-5 before:left-[0.6875rem] before:border-(--space-rim) before:border-l before:border-dashed">
				{CHAIN.map(({ stage, detail }, index) => (
					<li
						className="grid grid-cols-[0.625rem_auto_minmax(0,1fr)] items-baseline gap-x-3 rounded-md px-1.5 py-2 sm:grid-cols-[0.625rem_auto_5.5rem_minmax(0,1fr)]"
						key={stage}
					>
						<span
							aria-hidden="true"
							className={cn(
								"relative size-2.5 self-center rounded-full border",
								index === CHAIN.length - 1
									? "border-brand bg-brand"
									: "border-(--space-rim) bg-card"
							)}
						/>
						<span className="text-copy-12 text-muted-foreground tabular-nums">
							{String(index + 1).padStart(2, "0")}
						</span>
						<span className="font-medium text-copy-14 text-foreground">{stage}</span>
						<span className="col-start-3 text-pretty text-body text-copy-14 sm:col-start-auto">
							{detail}
						</span>
					</li>
				))}
			</ol>
		</Sheet>
	);
}

export async function HomeHero() {
	const projects = await getProjects();
	return (
		// Claim, then the product it led to, then the facts behind the claim: one
		// column on the shared measure, so the title keeps the header's edge.
		<section aria-labelledby="home-title" className="flex flex-col gap-8">
			{/* The planet locks to the title, not the paragraph. A column beside the
			    whole opening left a hole next to the lede; the claim still uses the measure. */}
			<div className="flex flex-col items-start gap-5">
				{/* On phones the planet rides the eyebrow line, so the claim gets the
				    whole width (three lines, not four beside a planet column). Its
				    negative margins keep the eyebrow row as tall as its text. */}
				<div className="flex w-full items-center justify-between gap-4">
					<p className="text-copy-13 text-muted-foreground">Product engineer and founder</p>
					<Orbit className="-my-3.5 size-12 shrink-0 sm:hidden" />
				</div>
				{/* From sm up the planet sits inside the title so the lede stays the
				    next sibling and still uses the full measure. */}
				<h1
					className={cn(
						pageTitleClass,
						"w-full sm:grid sm:grid-cols-[minmax(0,1fr)_7rem] sm:items-center sm:gap-4"
					)}
					id="home-title"
				>
					<span className="wrap-anywhere min-w-0 text-balance">
						I ran a plumbing company. Now I build software for the trades.
					</span>
					<Orbit className="hidden size-28 justify-self-end sm:block" />
				</h1>
				{/* The story behind the claim is a link inside the lede, not a third
				    stranded action under the buttons: the opening ends on its CTAs. */}
				<p className="text-pretty text-body text-copy-16 leading-relaxed">
					My company brought in $2.4M in year two. Then it closed. Today I build tools for the
					people answering calls, dispatching crews and collecting payment.{" "}
					<Link prefetch={false} className="link-underline" href="/blog/scaling-plumbing-business">
						Why we closed
					</Link>
					.
				</p>
				<HomeActions arrow={<ArrowRight aria-hidden="true" className="size-4" />} />
			</div>
			<ThorbisSpecimen />
			<dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5rem),1fr))] gap-4">
				<Fact label="Year-two revenue" value="$2.4M" />
				<Fact label="Years in software" value="8+" />
				<Fact label="Projects" value={String(projects.length)} />
			</dl>
		</section>
	);
}
