import { IndexList } from "@/components/common/index-list";
import { sectionHeadingClass } from "@/components/layout/page";
import type { BlogPostSummary } from "@/lib/blog";
import { PostRow } from "./post-row";

/** Related posts, chosen by `relatedPosts` in lib/blog.ts: shared tags first, then recency. */
export function RelatedPosts({ posts }: { posts: BlogPostSummary[] }) {
	if (posts.length === 0) {
		return null;
	}

	return (
		<section aria-labelledby="related-posts" className="flex w-full flex-col gap-4">
			<h2 className={sectionHeadingClass} id="related-posts">
				Related posts
			</h2>
			{/* The same row as the writing index: shared tags first, then recency. */}
			<IndexList>
				{posts.map((post) => (
					<PostRow key={post.slug} post={post} />
				))}
			</IndexList>
		</section>
	);
}
