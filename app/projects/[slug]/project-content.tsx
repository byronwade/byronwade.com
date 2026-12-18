import {
	Markdown,
	MetaLine,
	PageToc,
	PageTocInline,
	ProjectViewTracker,
} from "@/components/common";
import { indexRowAccentClass, indexRowLinkClass } from "@/components/common/index-list";
import { JsonLd } from "@/components/common/json-ld";
import { ledeClass, pageTitleClass, sectionHeadingClass } from "@/components/layout/page";
import { measureClass, SiteShell } from "@/components/layout/site-shell";
import { FullWidthProjectPreview } from "@/components/project";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { ArrowRight, ArrowUpRight, Github } from "@/lib/icons";
import { extractToc } from "@/lib/markdown";
import { bindQuantities, safeFormatDate, safeISODate, stripLeadingH1 } from "@/lib/markdown-utils";
import type { Project, ProjectType } from "@/lib/projects";
import {
	generateBreadcrumbStructuredData,
	generateOGImageUrl,
	generateProjectStructuredData,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const URL_SCHEME = /^https?:\/\//;

// Hoisted so each is compiled once rather than on every call.
const WWW_PREFIX = /^www\./;
const GITHUB_URL = /https?:\/\/github\.com\/[^\s)<>"']+/i;
const TRAILING_PUNCTUATION = /[.,]+$/;

interface ProjectContentProps {
	/** The next write-up in the /projects order, so a case study never dead-ends. */
	next: Project | null;
	project: Project;
}

const typeLabels: Record<ProjectType, string> = {
	client: "Client",
	product: "Product",
	concept: "Concept",
	hobby: "Hobby",
};

function extractDomain(url?: string): string {
	if (!url) {
		return "";
	}
	try {
		return new URL(url).hostname.replace(WWW_PREFIX, "");
	} catch {
		return url;
	}
}

/** Find the first GitHub repository link in the body, if any. */
function extractSourceUrl(content: string): string | null {
	const match = content.match(GITHUB_URL);
	if (!match) {
		return null;
	}
	return match[0].replace(TRAILING_PUNCTUATION, "");
}

/** The argument (problem, outcome) and the numbers: the executive read's evidence. */
function ProjectProof({ project }: { project: Project }) {
	return (
		<>
			{/* Problem and outcome are the argument of an Evidence page (§3.2):
			    a plain definition list, separated from the lede by space. */}
			{(project.problem || project.outcome) && (
				<dl className="flex flex-col gap-4 pt-2 sm:flex-row sm:gap-10">
					{project.problem && (
						<div className="flex flex-1 flex-col gap-1">
							<dt className="text-copy-12 text-muted-foreground">Problem</dt>
							<dd className="text-body text-copy-14 leading-relaxed">{project.problem}</dd>
						</div>
					)}
					{project.outcome && (
						<div className="flex flex-1 flex-col gap-1">
							<dt className="text-copy-12 text-muted-foreground">Outcome</dt>
							<dd className="text-body text-copy-14 leading-relaxed">{project.outcome}</dd>
						</div>
					)}
				</dl>
			)}

			{project.metrics && project.metrics.length > 0 && (
				<dl className="flex flex-wrap gap-x-10 gap-y-3 pt-2 tabular-nums">
					{project.metrics.map((metric) => (
						<div key={`${project.slug}-${metric.label}`} className="flex flex-col gap-0.5">
							<dt className="text-copy-12 text-muted-foreground">{metric.label}</dt>
							<dd className="order-first font-medium text-foreground text-heading-20">
								{metric.value}
							</dd>
						</div>
					))}
				</dl>
			)}
		</>
	);
}
/** Paper has no buttons, so a printed case study says where they go (as the résumé does). */
function PrintedLinks({
	domain,
	site,
	source,
}: {
	domain: string;
	site?: string;
	source?: string | null;
}) {
	const parts = [
		site ? `Site: ${domain || site}` : null,
		source ? `Source: ${source.replace(URL_SCHEME, "")}` : null,
	].filter(Boolean);
	if (parts.length === 0) {
		return null;
	}
	return (
		<p className="hidden text-copy-13 text-muted-foreground print:block" data-print-links>
			{parts.join(" · ")}
		</p>
	);
}

export function ProjectContent({ next, project }: ProjectContentProps) {
	const domain = extractDomain(project.url);
	const projectType = project.type;
	const projectTypeLabel = projectType ? typeLabels[projectType] : "Project";
	const formattedDate = safeFormatDate(project.date);
	const isoDate = safeISODate(project.date);
	const body = stripLeadingH1(project.content);
	const toc = extractToc(body);
	const sourceUrl = extractSourceUrl(project.content);
	const hasContent = Boolean(body?.trim());

	const url = `${siteUrl}/projects/${project.slug}`;
	const ogImage = generateOGImageUrl({
		title: project.title,
		description: project.excerpt || "",
		type: "project",
		date: project.date,
	});

	const projectStructuredData = generateProjectStructuredData({
		title: project.title,
		description: project.excerpt || "",
		url: project.url,
		image: ogImage,
		datePublished: project.date,
		category: project.category,
	});

	const breadcrumbStructuredData = generateBreadcrumbStructuredData([
		{ name: "Home", url: siteUrl },
		{ name: "Projects", url: `${siteUrl}/projects` },
		{ name: project.title, url },
	]);

	return (
		<>
			<ProjectViewTracker slug={project.slug} title={project.title} />

			<JsonLd data={projectStructuredData} />
			<JsonLd data={breadcrumbStructuredData} />

			{/* Only the live artifact spans the wide shell; the story keeps the
			    header's 42rem measure so title, prose and chrome share one edge. */}
			<SiteShell profile="evidence" width="wide">
				{/* Executive read: identity, claim, the argument, the numbers, the way in. */}
				<header className={cn(measureClass, "flex flex-col gap-4")}>
					<MetaLine>
						<span>{projectTypeLabel}</span>
						{project.category && project.category !== projectTypeLabel && (
							<span>{project.category}</span>
						)}
						{formattedDate && <time dateTime={isoDate}>{formattedDate}</time>}
					</MetaLine>

					<h1 className={pageTitleClass}>{project.title}</h1>

					{project.excerpt && <p className={ledeClass}>{bindQuantities(project.excerpt)}</p>}

					<ProjectProof project={project} />

					{(project.url || sourceUrl) && (
						<div className="flex flex-wrap items-center gap-3 pt-2 print:hidden">
							{project.url && (
								<Button
									render={
										<a href={project.url} target="_blank" rel="noopener noreferrer">
											Visit site
											<ArrowUpRight aria-hidden="true" />
											<span className="sr-only"> (opens in a new tab)</span>
										</a>
									}
								/>
							)}
							{sourceUrl && (
								<Button
									variant="secondary"
									render={
										<a href={sourceUrl} target="_blank" rel="noopener noreferrer">
											<Github aria-hidden="true" />
											Source
											<span className="sr-only"> (opens in a new tab)</span>
										</a>
									}
								/>
							)}
						</div>
					)}
					<PrintedLinks domain={domain} site={project.url} source={sourceUrl} />
				</header>

				{/* The live artifact, beside the story (§7.1). */}
				{project.url && domain && (
					<FullWidthProjectPreview
						captionClassName={measureClass}
						href={project.url}
						title={project.title}
						url={domain}
					/>
				)}

				{/* Audit read: the write-up on the measure, its outline docked in the
					    right gutter on wide screens so it never moves the text's edge;
				    narrower screens get it folded above. */}
				<div className={cn(measureClass, "relative")}>
					<PageTocInline items={toc} />
					<article className="min-w-0">
						{hasContent ? (
							<Markdown content={body} />
						) : (
							<p className="text-body text-copy-16 leading-relaxed">
								The write-up for this project isn’t published yet.
								{project.url || sourceUrl
									? " The live site and source above are the record for now."
									: " Ask me about it through the contact page."}
							</p>
						)}
					</article>

					<PageToc items={toc} />
				</div>

				<nav
					aria-labelledby="project-next"
					className={cn(measureClass, "flex w-full flex-col gap-4 print:hidden")}
				>
					<h2 className={sectionHeadingClass} id="project-next">
						Continue
					</h2>
					<div className="grid w-full gap-1 sm:grid-cols-2 sm:gap-6">
						{next ? (
							<Link className={indexRowLinkClass} href={`/projects/${next.slug}`} prefetch={false}>
								<span className="inline-flex items-center gap-1.5 text-copy-13 text-muted-foreground">
									Next project
									<span className="sr-only">:</span>
									<ArrowRight aria-hidden="true" className="size-4" />
								</span>
								<span
									className={cn(
										"text-pretty font-medium text-foreground text-heading-16",
										indexRowAccentClass
									)}
								>
									{next.title.split(":")[0]}
								</span>
							</Link>
						) : (
							<Link className={indexRowLinkClass} href="/projects">
								<span className="text-copy-13 text-muted-foreground">All projects</span>
								<span
									className={cn(
										"text-pretty font-medium text-foreground text-heading-16",
										indexRowAccentClass
									)}
								>
									Back to projects
								</span>
							</Link>
						)}
						{/* The contact action reads the same everywhere: "Start a conversation"
						    with a 16px ArrowRight (DESIGN.md, Contact action). */}
						<Link className={cn(indexRowLinkClass, "sm:items-end sm:text-right")} href="/contact">
							<span className="text-copy-13 text-muted-foreground">Want something like this?</span>
							<span
								className={cn(
									"inline-flex items-center gap-1.5 font-medium text-foreground text-heading-16",
									indexRowAccentClass
								)}
								data-contact-action
							>
								Start a conversation
								<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
							</span>
						</Link>
					</div>
				</nav>
			</SiteShell>
		</>
	);
}
