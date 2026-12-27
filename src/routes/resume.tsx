import { createFileRoute } from "@tanstack/react-router";
import { IndexList, IndexRow, MetaLine } from "@/components/common";
import { JsonLd } from "@/components/common/json-ld";
import { RepeatedMeta } from "@/components/common/page-meta";
import { SiteShell } from "@/components/layout/site-shell";
import { CopyEmailButton, DownloadResumeButton } from "@/components/resume/resume-actions";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { StatusPill } from "@/components/ui/status-pill";
import { ArrowRight, ArrowUpRight, Check, Download, Mail, MapPin } from "@/lib/icons";
import { generateMetadata, generatePersonStructuredData, routeHead } from "@/lib/seo";
import { leaksAndLogic, siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const page = generateMetadata({
	title: "Resume",
	description:
		"Byron Wade's resume: Georgia and California licensed master plumber, creator of Leaks & Logic, and author of Plumbing Code Playbook and The Trust Sale.",
	keywords: [
		"Resume",
		"CV",
		"Byron Wade",
		"Master Plumber",
		"Leaks & Logic",
		"Georgia Master Plumber",
		"California C-36",
		"Plumbing Code Playbook",
		"The Trust Sale",
	],
	canonical: `${siteUrl}/resume`,
	type: "website",
});

const workExperience = [
	{
		role: "Service Plumber / Master Plumber",
		company: "Grassroots Plumbing",
		location: "Woodstock, GA",
		period: "Nov 2025 – Present",
		description: "Handle plumbing service calls, diagnostics, and estimates in the field.",
		current: true,
	},
	{
		role: "Service Plumber",
		company: "ServiceWise Electric & Plumbing",
		location: "Georgia",
		period: "Sep 2024 – Apr 2025",
		description:
			"Residential and commercial plumbing service: diagnostics, repairs, and explaining the work to the homeowner.",
	},
	{
		role: "Chief Executive Officer",
		company: "Wade's Plumbing & Septic",
		companyUrl: "https://wadesplumbingandseptic.com",
		location: "Los Gatos, CA",
		period: "2021–2024",
		description:
			"Built and ran a plumbing and septic service company in Santa Cruz County. Scaled it from startup to $2.4M in annual revenue in the second year. The company did not survive that growth and closed in 2024.",
		highlight: "$2.4M",
	},
	{
		role: "Foreman Plumber & Project Manager",
		company: "Garrison Septic & Plumbing",
		location: "Scotts Valley, CA",
		period: "2016–2021",
		description:
			"Dual role managing field operations and project oversight for residential and commercial plumbing and septic installations.",
	},
];

const skills = [
	"Residential plumbing diagnostics",
	"Plumbing codes (IPC/UPC)",
	"Water pressure and PRVs",
	"PEX piping",
	"Drains and P-traps",
	"Venting",
	"Frozen pipes",
	"Water heaters",
	"Polybutylene",
	"Sewer gas",
	"Septic systems",
	"Estimating",
];

const certifications: { name: string; year: string; pending?: boolean }[] = [
	{ name: "Master Plumber License (GA)", year: "2026" },
	{ name: "C-42 Sanitation License (CA)", year: "2020" },
	{ name: "Project Management", year: "2019" },
	{ name: "C-36 Plumbing License (CA)", year: "2018" },
	{ name: "Septic System Installer (Santa Clara County)", year: "2017" },
	{ name: "Septic System Installer (Santa Cruz County)", year: "2016" },
];

function Period({ value }: { value: string }) {
	const [start, end] = value.split(" – ");
	if (end === undefined) {
		return value;
	}
	return (
		<>
			<span className="whitespace-nowrap">{start} –</span>{" "}
			<span className="whitespace-nowrap">{end}</span>
		</>
	);
}

export const Route = createFileRoute("/resume")({
	head: () => routeHead(page),
	component: ResumePage,
});

function ResumePage() {
	return (
		<>
			<RepeatedMeta tags={page.repeated} />
			<JsonLd data={generatePersonStructuredData()} />

			<SiteShell className="print:max-w-none print:gap-4 print:p-0" profile="evidence">
				<header data-resume-heading className="w-full">
					<div className="flex w-full flex-col gap-6 print:gap-3">
						<div className="flex flex-wrap items-start justify-between gap-5">
							<div className="flex min-w-0 flex-1 basis-48 flex-col gap-1 pt-1">
								<h1 className="font-medium text-foreground text-heading-32 print:font-signature">
									Byron Wade
								</h1>
								<MetaLine className="text-body text-copy-16">
									<span>Master Plumber</span>
									<span>Creator of Leaks & Logic</span>
									<span>Author</span>
								</MetaLine>
							</div>
							<div className="relative size-14 shrink-0 overflow-hidden rounded-full ring-1 ring-border sm:size-16">
								<img
									alt="Byron Wade"
									className="size-full object-cover"
									decoding="async"
									fetchPriority="high"
									height={64}
									src="/avatar.avif"
									width={64}
								/>
							</div>
						</div>

						<div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-copy-14 text-muted-foreground">
							<CopyEmailButton
								icons={{
									email: <Mail className="size-4" aria-hidden="true" />,
									copied: <Check className="size-4 text-brand" aria-hidden="true" />,
								}}
							/>
							<span className="flex items-center gap-2">
								<MapPin className="size-4" aria-hidden="true" />
								Jasper, GA
							</span>
						</div>
					</div>
				</header>

				<section className="w-full">
					<div className="flex flex-col gap-4">
						<p className="text-pretty text-copy-16 text-foreground leading-relaxed">
							Master plumber licensed in Georgia and California. I do day-to-day residential service
							plumbing and estimating across North Georgia, host{" "}
							<a
								className="link-underline"
								href={leaksAndLogic.channelUrl}
								rel="noopener noreferrer"
								target="_blank"
							>
								Leaks &amp; Logic
								<span className="sr-only"> (opens in a new tab)</span>
							</a>{" "}
							on YouTube, and I am writing Plumbing Code Playbook and The Trust Sale.
						</p>
						<div className="flex flex-wrap items-center gap-3 pt-2 print:hidden">
							<Button
								size="lg"
								render={
									<Link href="/contact">
										Start a conversation
										<ArrowRight className="size-4" aria-hidden="true" />
									</Link>
								}
							/>
							<DownloadResumeButton icon={<Download className="size-4" aria-hidden="true" />} />
						</div>
					</div>
				</section>

				<section className="w-full">
					<h2 className="mb-4 font-heading font-medium text-foreground text-heading-20 tracking-tight print:mb-2">
						Leaks &amp; Logic
					</h2>
					<p className="text-body text-copy-14 leading-relaxed">
						YouTube channel on real plumbing failures and code logic from the field.{" "}
						<a
							className="link-underline"
							href={leaksAndLogic.channelUrl}
							rel="noopener noreferrer"
							target="_blank"
						>
							{leaksAndLogic.handle}
							<span className="sr-only"> (opens in a new tab)</span>
						</a>
						. Watch the catalog on this site at{" "}
						<Link className="link-underline" href="/videos">
							/videos
						</Link>
						.
					</p>
				</section>

				<section className="w-full">
					<h2 className="mb-4 font-heading font-medium text-foreground text-heading-20 tracking-tight print:mb-2">
						Books
					</h2>
					<p className="text-body text-copy-14 leading-relaxed">
						<Link className="link-underline" href="/books/plumbing-code-playbook">
							Plumbing Code Playbook
						</Link>
						, an illustrated plumbing and code field guide, and{" "}
						<Link className="link-underline" href="/books/the-trust-sale">
							The Trust Sale
						</Link>
						, on honest selling in the trades. Both are coming soon. No prices, ISBNs, or release
						dates yet.
					</p>
				</section>

				<section className="w-full">
					<h2 className="mb-6 font-heading font-medium text-foreground text-heading-20 tracking-tight print:mb-3">
						Experience
					</h2>
					<div className="flex flex-col gap-8 print:gap-3">
						{workExperience.map((job) => (
							<article
								key={`${job.company}-${job.role}`}
								className="relative flex flex-col gap-x-10 gap-y-1 pl-6 not-last:before:pointer-events-none not-last:before:absolute not-last:before:top-[0.1875rem] not-last:before:-bottom-[2.1875rem] not-last:before:left-[calc(0.3125rem-0.5px)] not-last:before:border-(--space-rim) not-last:before:border-l not-last:before:border-dashed sm:flex-row sm:pl-0 sm:not-last:before:top-[0.4375rem] sm:not-last:before:-bottom-[2.4375rem] sm:not-last:before:left-[calc(8.25rem-0.5px)] print:break-inside-avoid print:pl-0 print:before:hidden"
							>
								<span
									aria-hidden="true"
									className={cn(
										"absolute top-[0.1875rem] left-0 size-2.5 rounded-full border sm:top-[0.4375rem] sm:left-[7.9375rem] print:hidden",
										job.current ? "border-brand bg-brand" : "border-(--space-rim) bg-background"
									)}
								/>
								<p className="text-copy-12 text-muted-foreground tabular-nums sm:w-28 sm:shrink-0 sm:pt-1">
									<Period value={job.period} />
								</p>
								<div className="flex min-w-0 flex-1 flex-col print:gap-0.5">
									<h3 className="flex flex-wrap items-center gap-2 font-medium text-copy-16 text-foreground">
										{job.role}
										{job.current && <StatusPill tone="success">Current</StatusPill>}
									</h3>
									<p className="flex min-h-11 flex-wrap items-center gap-x-1.5 text-copy-14 text-muted-foreground print:min-h-0">
										{job.companyUrl ? (
											<a
												href={job.companyUrl}
												target="_blank"
												rel="noopener noreferrer"
												className="link-underline inline-flex min-h-11 items-center gap-1 font-medium print:min-h-0"
											>
												{job.company}
												<ArrowUpRight className="size-3 print:hidden" aria-hidden="true" />
												<span className="sr-only"> (opens in a new tab)</span>
												<span className="hidden font-normal print:inline" data-print-host>
													{` (${new URL(job.companyUrl).host})`}
												</span>
											</a>
										) : (
											job.company
										)}
										<span aria-hidden="true">·</span>
										{job.location}
									</p>
									<p className="text-body text-copy-14 leading-relaxed">
										{(() => {
											if (!(job.highlight && job.description.includes(job.highlight))) {
												return job.description;
											}
											const idx = job.description.indexOf(job.highlight);
											return (
												<>
													{job.description.slice(0, idx)}
													<span className="font-medium text-foreground">{job.highlight}</span>
													{job.description.slice(idx + job.highlight.length)}
												</>
											);
										})()}
									</p>
								</div>
							</article>
						))}
					</div>
				</section>

				<section className="w-full">
					<h2 className="mb-4 font-heading font-medium text-foreground text-heading-20 tracking-tight print:mb-2">
						Skills
					</h2>
					<MetaLine as="ul" className="text-body text-copy-14">
						{skills.map((skill) => (
							<span key={skill}>{skill}</span>
						))}
					</MetaLine>
				</section>

				<section className="w-full">
					<h2 className="mb-4 font-heading font-medium text-foreground text-heading-20 tracking-tight print:mb-2">
						Licenses and certifications
					</h2>
					<IndexList>
						{certifications.map((cert) => (
							<IndexRow key={`${cert.name}-${cert.year}`}>
								<div className="flex items-baseline justify-between gap-4 py-2 print:py-0.5">
									<span className="text-copy-14 text-foreground">{cert.name}</span>
									<span className="shrink-0 text-copy-12 text-muted-foreground tabular-nums">
										{cert.year}
										{cert.pending && " · in progress"}
									</span>
								</div>
							</IndexRow>
						))}
					</IndexList>
				</section>

				<section className="w-full print:hidden">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex flex-col gap-1">
							<h2 className="font-heading font-medium text-heading-20 tracking-tight">
								Episode questions, books, or a plumbing inquiry
							</h2>
							<p className="text-body text-copy-14">
								Sponsorships, speaking, book notifications, and field questions all go through the
								same form.
							</p>
						</div>
						<Button
							size="lg"
							render={
								<Link href="/contact">
									Start a conversation
									<ArrowRight className="size-4" aria-hidden="true" />
								</Link>
							}
						/>
					</div>
				</section>
			</SiteShell>
		</>
	);
}
