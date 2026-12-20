import { PostRow } from "@/components/blog/post-row";
import { TopicNav } from "@/components/blog/topic-nav";
import { IndexList } from "@/components/common";
import { JsonLd } from "@/components/common/json-ld";
import { PageHeader } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Link } from "@/components/ui/link";
import { getBlogPosts, getBlogTopics } from "@/lib/blog";
import { safeFormatDate } from "@/lib/markdown-utils";
import {
	generateBreadcrumbStructuredData,
	generateOGImageUrl,
	generateMetadata as generateSEOMetadata,
	generateWebSiteStructuredData,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export async function generateMetadata() {
	const ogImage = generateOGImageUrl({
		title: "Field Notes",
		description:
			"Real plumbing stories, day-to-day field diagnostics, trade honesty, and Leaks & Logic episode breakdowns.",
		type: "blog",
	});

	return generateSEOMetadata({
		title: "Field Notes",
		description:
			"Real plumbing stories, day-to-day field diagnostics, trade honesty, and Leaks & Logic episode breakdowns.",
		keywords: [
			"Field Notes",
			"Plumbing",
			"Leaks & Logic",
			"Plumbing diagnostics",
			"Plumbing code",
			"Byron Wade",
		],
		image: ogImage,
		type: "website",
		canonical: `${siteUrl}/blog`,
	});
}

async function BlogList() {
	const posts = await getBlogPosts();

	if (posts.length === 0) {
		return (
			<p className="text-body text-copy-16 leading-relaxed">
				Nothing is published yet. Until then,{" "}
				<Link className="link-underline" href="/videos" prefetch={false}>
					watch the videos
				</Link>
				.
			</p>
		);
	}

	const byYear = new Map<string, typeof posts>();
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

export default async function BlogPage() {
	const topics = await getBlogTopics();
	const websiteStructuredData = generateWebSiteStructuredData();
	const breadcrumbStructuredData = generateBreadcrumbStructuredData([
		{ name: "Home", url: siteUrl },
		{ name: "Field Notes", url: `${siteUrl}/blog` },
	]);

	return (
		<>
			<JsonLd data={websiteStructuredData} />
			<JsonLd data={breadcrumbStructuredData} />

			<SiteShell profile="showcase">
				<PageHeader
					lede="Real plumbing stories, day-to-day field diagnostics, trade honesty, and Leaks & Logic episode breakdowns."
					title="Field Notes"
				/>
				<TopicNav topics={topics} />
				<BlogList />
			</SiteShell>
		</>
	);
}
