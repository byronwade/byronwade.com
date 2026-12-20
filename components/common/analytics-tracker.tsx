"use client";

import { useEffect } from "react";
import { analytics } from "@/lib/analytics";

interface BlogPostViewTrackerProps {
	slug: string;
	title: string;
}

/**
 * Track blog post view when component mounts
 */
export function BlogPostViewTracker({ slug, title }: BlogPostViewTrackerProps) {
	useEffect(() => {
		analytics.blogPostView(slug, title);
	}, [slug, title]);

	return null;
}
