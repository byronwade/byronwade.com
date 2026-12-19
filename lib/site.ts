/**
 * Canonical origin for this site, and the single source of truth for it.
 *
 * Every canonical URL, feed link, sitemap entry, robots.txt sitemap line, and OG
 * image URL derives from this value. Import it instead of reading
 * `NEXT_PUBLIC_BASE_URL` directly, so the production fallback is defined in
 * exactly one place.
 *
 * Production serves www: https://byronwade.com answers with a permanent redirect
 * to https://www.byronwade.com, so an apex address would name a redirect.
 */
export const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://www.byronwade.com";

/** Byron's public X account. Cards, share links, and the footer all use this. */
export const xHandle = "byron_c_wade";
const xUrl = "https://x.com/byron_c_wade";

/** Byron's YouTube channel. Person `sameAs`, the footer, and the home section share this. */
export const youtubeChannelUrl = "https://www.youtube.com/@LeaksAndLogic";

/**
 * Leaks & Logic on YouTube: the channel, the pinned long-form episode, and the
 * plumbing series. URLs and identifiers live here so JSON-LD, the homepage
 * embed, and the footer cannot drift. There is no Facebook presence to link.
 */
export const leaksAndLogic = {
	name: "Leaks & Logic",
	handle: "@LeaksAndLogic",
	channelUrl: youtubeChannelUrl,
	channelId: "UCF9VyM1_XVkYiZ0eK-QRd5Q",
	logoPath: "/leaks-and-logic.avif",
	featuredVideo: {
		id: "UlqhvQU4y0o",
		label: "Second Leak (PEX)",
		title: "Why Hot-Water PEX Leaks Keep Coming Back | A Master Plumber's Investigation",
		description: "The first leak is a repair. The second leak changes the conversation.",
		uploadDate: "2026-12-13T20:38:13.000Z",
		watchUrl: "https://www.youtube.com/watch?v=UlqhvQU4y0o",
		thumbnailPath: "/images/leaks-and-logic/second-leak-pex.avif",
	},
	playlist: {
		id: "PLKemtKJnHNoQ",
		title: "How Plumbing Works",
		url: "https://www.youtube.com/playlist?list=PLKemtKJnHNoQ",
	},
} as const;

/**
 * Profiles verified to belong to this Byron Wade.
 * LinkedIn is omitted on purpose. The vanity path that matches this domain
 * belongs to a different person, a healthcare recruiter in Pittsburgh.
 * Add a profile only after Byron confirms the URL.
 */
export const publicProfiles = [
	{ name: "GitHub", href: "https://github.com/byronwade" },
	{ name: "X", href: xUrl },
	{ name: "YouTube", href: youtubeChannelUrl },
] as const;
