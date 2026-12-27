import { createFileRoute } from "@tanstack/react-router";
import { PostRow } from "@/components/blog/post-row";
import { TopicNav } from "@/components/blog/topic-nav";
import { IndexList } from "@/components/common";
import { JsonLd } from "@/components/common/json-ld";
import { RepeatedMeta } from "@/components/common/page-meta";
import { PageHeader } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Link } from "@/components/ui/link";
import type { BlogPostSummary } from "@/lib/blog";
import { safeFormatDate } from "@/lib/markdown-utils";
import {
	generateBreadcrumbStructuredData,
	generateMetadata,
	generateOGImageUrl,
	generateWebSiteStructuredData,
	routeHead,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getBlogIndex } from "@/server/blog";

const description =
	"Real plumbing stories, day-to-day field diagnostics, trade honesty, and Leaks & Logic episode breakdowns.";

const page = generateMetadata({
	title: "Field Notes",
	description,
	keywords: [
		"Field Notes",
		"Plumbing",
		"Leaks & Logic",
		"Plumbing diagnostics",
		"Plumbing code",
		"Byron Wade",
	],
	image: generateOGImageUrl({ title: "Field Notes", description, type: "blog" }),
	type: "website",
	canonical: `${siteUrl}/blog`,
});

const websiteStructuredData = generateWebSiteStructuredData();
const breadcrumbStructuredData = generateBreadcrumbStructuredData([
	{ name: "Home", url: siteUrl },
	{ name: "Field Notes", url: `${siteUrl}/blog` },
]);

export const Route = createFileRoute("/blog/")({
	loader: () => getBlogIndex(),
	head: () => routeHead(page),
	component: BlogPage,
});

function BlogList({ posts }: { posts: BlogPostSummary[] }) {
	if (posts.length === 0) {
		return (
			<p className="text-body text-copy-16 leading-relaxed">
				Nothing is published yet. Until then,{" "}
				<Link className="link-underline" href="/videos">
					watch the videos
				</Link>
				.
			</p>
		);
	}

	const byYear = new Map<string, BlogPostSummary[]>();
	for (const post of posts) {
		const year = safeFormatDate(post.date, "yyyy") || "Undated";
		const bucket = byYear.get(year);
		if (bucket) {
			bucket.push(post);
		} else {
			byYear.set(year, [post]);
		}
	}

	return (
		<div className="flex flex-col gap-10">
			{[...byYear.entries()].map(([year, yearPosts]) => (
				<section aria-labelledby={`year-${year}`} className="flex flex-col gap-2" key={year}>
					<h2 className="text-copy-12 text-muted-foreground tabular-nums" id={`year-${year}`}>
						{year}
					</h2>
					<IndexList as="ol">
						{yearPosts.map((post) => (
							<PostRow dateFormat="MMM d" key={post.slug} post={post} tagLimit={4} />
						))}
					</IndexList>
				</section>
			))}
		</div>
	);
}

function BlogPage() {
	const { posts, topics } = Route.useLoaderData();

	return (
		<>
			<RepeatedMeta tags={page.repeated} />
			<JsonLd data={websiteStructuredData} />
			<JsonLd data={breadcrumbStructuredData} />

			<SiteShell profile="showcase">
				<PageHeader lede={description} title="Field Notes" />
				<TopicNav topics={topics} />
				<BlogList posts={posts} />
			</SiteShell>
		</>
	);
}
