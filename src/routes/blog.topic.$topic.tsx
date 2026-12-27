import { createFileRoute } from "@tanstack/react-router";
import { PostRow } from "@/components/blog/post-row";
import { TopicNav } from "@/components/blog/topic-nav";
import { IndexList } from "@/components/common";
import { JsonLd } from "@/components/common/json-ld";
import { RepeatedMeta } from "@/components/common/page-meta";
import { PageHeader } from "@/components/layout/page";
import { SiteShell } from "@/components/layout/site-shell";
import { Link } from "@/components/ui/link";
import type { BlogTopic } from "@/lib/blog";
import { topicPostCountLabel, topicSlug } from "@/lib/blog-topic";
import { ArrowLeft } from "@/lib/icons";
import {
	generateBreadcrumbStructuredData,
	generateMetadata,
	generateOGImageUrl,
	routeHead,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getTopicPage } from "@/server/blog";

function topicHead(topic: BlogTopic) {
	const description = `Byron Wade's field notes tagged ${topic.label}: ${topicPostCountLabel(topic.posts.length)} from plumbing work and Leaks & Logic.`;
	return generateMetadata({
		title: `${topic.label} · Field Notes`,
		description,
		keywords: ["Field Notes", "Plumbing", topic.label, "Byron Wade"],
		image: generateOGImageUrl({ title: topic.label, description, type: "blog" }),
		type: "website",
		canonical: `${siteUrl}/blog/topic/${topic.slug}`,
	});
}

export const Route = createFileRoute("/blog/topic/$topic")({
	loader: ({ params }) => getTopicPage({ data: params.topic }),
	head: ({ loaderData }) => (loaderData ? routeHead(topicHead(loaderData.topic)) : {}),
	component: TopicPage,
});

/**
 * One topic's posts: the writing index narrowed, not a new layout. The same
 * header, topic links and PostRow chronology as /blog, so moving between them
 * changes the list and nothing else.
 */
function TopicPage() {
	const { topic, topics } = Route.useLoaderData();
	const url = `${siteUrl}/blog/topic/${topic.slug}`;

	return (
		<>
			<RepeatedMeta tags={topicHead(topic).repeated} />
			<JsonLd
				data={generateBreadcrumbStructuredData([
					{ name: "Home", url: siteUrl },
					{ name: "Field Notes", url: `${siteUrl}/blog` },
					{ name: topic.label, url },
				])}
			/>
			<SiteShell profile="showcase">
				<PageHeader
					lede={`${topicPostCountLabel(topic.posts.length)} tagged ${topic.label}, newest first.`}
					title={topic.label}
				/>
				<TopicNav current={topic.slug} topics={topics} />
				<IndexList as="ol">
					{/* Every post here carries this topic, so its badge would repeat on each
					    row; the rows name only the other tags. */}
					{topic.posts.map((post) => (
						<PostRow
							headingAs="h2"
							key={post.slug}
							post={{ ...post, tags: post.tags?.filter((tag) => topicSlug(tag) !== topic.slug) }}
							tagLimit={4}
						/>
					))}
				</IndexList>
				<Link className="link-action w-fit" href="/blog">
					<ArrowLeft aria-hidden="true" className="size-4" />
					Back to field notes
				</Link>
			</SiteShell>
		</>
	);
}
