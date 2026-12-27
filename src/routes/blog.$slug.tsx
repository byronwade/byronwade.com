import { createFileRoute } from "@tanstack/react-router";
import { PostPager, ReadingProgress, RelatedPosts, SocialShare } from "@/components/blog";
import { TopicNav } from "@/components/blog/topic-nav";
import { Markdown, PageToc, PageTocInline, TagList } from "@/components/common";
import { JsonLd } from "@/components/common/json-ld";
import { MetaLine } from "@/components/common/meta-line";
import { RepeatedMeta } from "@/components/common/page-meta";
import { ledeClass, pageTitleClass } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Link } from "@/components/ui/link";
import { FullEpisodeCard } from "@/components/videos/full-episode-card";
import type { BlogPostSummary } from "@/lib/blog";
import { ArrowLeft } from "@/lib/icons";
import { bindQuantities, safeFormatDate } from "@/lib/markdown-utils";
import {
	generateArticleStructuredData,
	generateBreadcrumbStructuredData,
	generateMetadata,
	generateOGImageUrl,
	routeHead,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getBlogPostPage } from "@/server/blog";

function postUrl(post: BlogPostSummary) {
	return `${siteUrl}/blog/${post.slug}`;
}

function postImage(post: BlogPostSummary) {
	return generateOGImageUrl({
		title: post.title,
		description: post.excerpt || "",
		type: "article",
		date: post.date,
	});
}

function postHead(post: BlogPostSummary) {
	return generateMetadata({
		title: post.title,
		description:
			post.excerpt || `Read ${post.title} by Byron Wade, a field note from plumbing work.`,
		keywords: ["Field Notes", "Plumbing", "Byron Wade", "Leaks & Logic", ...(post.tags ?? [])],
		image: postImage(post),
		type: "article",
		author: "Byron Wade",
		publishedTime: post.date,
		modifiedTime: post.updated ?? post.date,
		tags: post.tags ?? [],
		canonical: postUrl(post),
	});
}

export const Route = createFileRoute("/blog/$slug")({
	loader: ({ params }) => getBlogPostPage({ data: params.slug }),
	head: ({ loaderData }) => (loaderData ? routeHead(postHead(loaderData.post)) : {}),
	component: BlogPostPage,
});

function BlogPostPage() {
	const { post, html, toc, episode, newer, older, topics, related } = Route.useLoaderData();
	const url = postUrl(post);

	const articleStructuredData = generateArticleStructuredData({
		title: post.title,
		description: post.excerpt || "",
		author: "Byron Wade",
		publishedTime: post.date,
		modifiedTime: post.updated ?? post.date,
		image: postImage(post),
		url,
		tags: post.tags,
		youtubeId: post.youtubeId,
	});

	const breadcrumbStructuredData = generateBreadcrumbStructuredData([
		{ name: "Home", url: siteUrl },
		{ name: "Field Notes", url: `${siteUrl}/blog` },
		{ name: post.title, url },
	]);

	return (
		<>
			<RepeatedMeta tags={postHead(post).repeated} />
			<ReadingProgress />
			<SiteShell profile="evidence">
				<JsonLd data={articleStructuredData} />
				<JsonLd data={breadcrumbStructuredData} />

				{/* SiteShell owns the rhythm between these blocks (DESIGN.md §7.4).
				    The identity block matches the case study's: the facts line, then
				    the title and lede. Sharing sits at the foot, after reading. */}
				<header className="flex w-full flex-col gap-4">
					<MetaLine className="tabular-nums">
						{post.date && <time dateTime={post.date}>{safeFormatDate(post.date)}</time>}
						{post.updated && post.updated !== post.date && (
							<time dateTime={post.updated}>Updated {safeFormatDate(post.updated)}</time>
						)}
						<span>{post.readingTime} min read</span>
					</MetaLine>
					<h1 className={pageTitleClass}>{post.title}</h1>
					{post.excerpt && <p className={ledeClass}>{bindQuantities(post.excerpt)}</p>}
					{post.tags && post.tags.length > 0 && <TagList className="pt-1" tags={post.tags} />}
				</header>

				{/* A Field Note written from an episode points at it before the prose, as the
				    same thumbnail row a Short uses for its full episode. Screen only. */}
				{episode ? (
					<section
						aria-label="Watch the episode"
						className="flex w-full flex-col gap-2 print:hidden"
						data-post-episode
					>
						<p className="text-copy-13 text-muted-foreground">Watch the episode</p>
						<FullEpisodeCard video={episode} />
					</section>
				) : null}

				{/* The prose on the measure, its outline docked in the right gutter on
				    wide screens, as on a case study, so long posts can be navigated
				    without moving the text's edge; narrower screens get it folded above. */}
				<div className="relative w-full">
					<PageTocInline items={toc} />
					<article className="w-full">
						<Markdown html={html} />
					</article>
					<PageToc items={toc} />
				</div>

				{/* The post ends here on paper: sharing and the ways on to other posts are
				    screen controls. `contents` keeps each one a region of the page on screen. */}
				<div className="contents print:hidden">
					{/* Sharing is what a reader does on finishing the prose, so it closes the
					    article rather than waiting below three lists of other posts. */}
					<div className="flex w-full flex-col gap-3">
						<p className="text-copy-13 text-muted-foreground">Share this post</p>
						<SocialShare description={post.excerpt} title={post.title} url={url} />
					</div>

					{/* Where to read next on the same subject, right after the prose and its share row. */}
					<TopicNav heading="More on these topics" topics={topics} />

					<PostPager newer={newer} older={older} />

					<RelatedPosts posts={related} />

					<Link className="link-action w-fit" href="/blog">
						<ArrowLeft aria-hidden="true" className="size-4" />
						Back to field notes
					</Link>
				</div>
			</SiteShell>
		</>
	);
}
