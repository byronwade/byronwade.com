"use client";

import { track } from "@vercel/analytics";

type AnalyticsEvent =
	| { name: "blog_post_view"; properties: { postSlug: string; postTitle: string } }
	| { name: "resume_download"; properties: { format?: string } };

/**
 * Track a custom analytics event
 * @param event - The event to track with name and properties
 */
function trackEvent(event: AnalyticsEvent): void {
	if (typeof window === "undefined") {
		return;
	}

	try {
		track(event.name, event.properties);
	} catch (error) {
		// Silently fail in case of errors (e.g., ad blockers)
		if (process.env.NODE_ENV === "development") {
			console.error("Analytics tracking error:", error);
		}
	}
}

export const analytics = {
	blogPostView: (slug: string, title: string) => {
		trackEvent({ name: "blog_post_view", properties: { postSlug: slug, postTitle: title } });
	},

	/**
	 * Track when a user downloads the resume
	 */
	resumeDownload: (format = "pdf") => {
		trackEvent({ name: "resume_download", properties: { format } });
	},
};
