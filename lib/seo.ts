import type { Metadata } from "next";
import { bookPageUrl, type UpcomingBook } from "@/lib/books";
import { getContactForStructuredData } from "@/lib/contact";
import { leaksAndLogic, publicProfiles, siteUrl, xHandle } from "@/lib/site";
import {
	displayVideoTitle,
	videoFormatLabel,
	videoPageUrl,
	type YoutubePlaylist,
	type YoutubeVideo,
	youtubeEmbedUrl,
	youtubeThumbnailUrl,
	youtubeWatchUrl,
} from "@/lib/youtube";

const DATE_ONLY = /^(\d{4}-\d{2}-\d{2})$/;

/**
 * Google requires VideoObject.uploadDate as a full ISO-8601 datetime with a
 * timezone. Public-feed Shorts sometimes arrive as a calendar day only.
 */
function toIsoDateTime(value: string): string {
	const trimmed = value.trim();
	const dateOnly = DATE_ONLY.exec(trimmed);
	return dateOnly ? `${dateOnly[1]}T12:00:00Z` : trimmed;
}

const siteName = "Byron Wade";
const profileLinks = publicProfiles.map((profile) => profile.href);
export const defaultDescription =
	"Byron Wade is a Georgia and California licensed master plumber. On Leaks & Logic he explains real plumbing failures and code logic, and he is writing Plumbing Code Playbook and The Trust Sale.";
export const defaultKeywords = [
	"Byron Wade",
	"Leaks & Logic",
	"Master Plumber",
	"Plumbing YouTube",
	"Plumbing Code Playbook",
	"The Trust Sale",
	"Residential plumbing",
	"Plumbing codes",
	"IPC",
	"UPC",
];
const defaultAuthor = "Byron Wade";

interface SEOConfig {
	alternateLanguages?: Record<string, string>;
	author?: string;
	canonical?: string;
	description?: string;
	image?: string;
	keywords?: string[];
	modifiedTime?: string;
	nofollow?: boolean;
	noindex?: boolean;
	publishedTime?: string;
	structuredData?: Record<string, unknown>;
	tags?: string[];
	title: string;
	type?: "website" | "article" | "project" | "video.other";
}

/**
 * Generate comprehensive metadata for any page
 */
export function generateMetadata(config: SEOConfig): Metadata {
	const {
		title,
		description = defaultDescription,
		keywords = [],
		image,
		type = "website",
		author = defaultAuthor,
		publishedTime,
		modifiedTime,
		tags = [],
		canonical,
		noindex = false,
		nofollow = false,
		alternateLanguages = {},
	} = config;

	const pageTitle = type === "video.other" ? displayVideoTitle(title) : title;
	const fullTitle = pageTitle.includes("|") ? pageTitle : `${pageTitle} | ${siteName}`;
	const cardType: OGImageType =
		type === "article" ? "article" : type === "project" ? "project" : "website";
	const ogImage =
		image ||
		generateOGImageUrl({ title: pageTitle, description, type: cardType, date: publishedTime });
	const pageUrl = canonical || siteUrl;

	// Combine default keywords with page-specific ones
	const allKeywords = [...new Set([...defaultKeywords, ...keywords])];

	const metadata: Metadata = {
		metadataBase: new URL(siteUrl),
		// The root layout already appends " | Byron Wade". An absolute title keeps that from happening twice.
		title: { absolute: fullTitle },
		description,
		keywords: allKeywords,
		authors: [{ name: author, url: siteUrl }],
		creator: author,
		publisher: author,
		applicationName: siteName,
		referrer: "origin-when-cross-origin",
		category: "education",
		formatDetection: {
			email: false,
			address: false,
			telephone: false,
		},
		robots: {
			index: !noindex,
			follow: !nofollow,
			nocache: false,
			googleBot: {
				index: !noindex,
				follow: !nofollow,
				noimageindex: false,
				"max-video-preview": -1,
				"max-image-preview": "large",
				"max-snippet": -1,
			},
		},
		alternates: {
			canonical: pageUrl,
			languages: {
				"en-US": pageUrl,
				en: pageUrl,
				...alternateLanguages,
			},
			types: {
				"application/rss+xml": `${siteUrl}/feed.xml`,
				"text/plain": [{ title: "LLMs.txt", url: `${siteUrl}/llms.txt` }],
			},
		},
		openGraph: {
			type: type === "article" ? "article" : type === "video.other" ? "video.other" : "website",
			locale: "en_US",
			alternateLocale: ["en_GB", "en_CA"],
			siteName,
			title: fullTitle,
			description,
			url: pageUrl,
			images: [
				{
					url: ogImage,
					width: 1200,
					height: 630,
					alt: `${pageTitle} - ${siteName}`,
					type: "image/png",
				},
			],
			...(type === "article" && publishedTime
				? {
						publishedTime,
						modifiedTime: modifiedTime || publishedTime,
						authors: [author],
						tags: tags.length > 0 ? tags : undefined,
					}
				: {}),
		},
		twitter: {
			card: "summary_large_image",
			site: `@${xHandle}`,
			creator: `@${xHandle}`,
			title: fullTitle,
			description,
			images: [ogImage],
		},
		other: {
			"article:author": author,
			...(tags.length > 0
				? {
						"article:tag": tags.join(", "),
					}
				: {}),
		},
	};

	return metadata;
}

export const ogImageTypes = ["website", "article", "project", "blog"] as const;
export type OGImageType = (typeof ogImageTypes)[number];

/**
 * Generate the share card URL that app/api/og renders.
 */
export function generateOGImageUrl(params: {
	title: string;
	description?: string;
	type?: OGImageType;
	date?: string;
}): string {
	const { title, description, type = "website", date } = params;
	const queryParams = new URLSearchParams({
		title,
		...(description ? { description } : {}),
		type,
		...(date ? { date } : {}),
	});
	return `${siteUrl}/api/og?${queryParams.toString()}`;
}

/**
 * Generate breadcrumb structured data
 */
export function generateBreadcrumbStructuredData(
	items: { name: string; url: string }[]
): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: items.map((item, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: item.name,
			item: item.url,
		})),
	};
}

/**
 * Generate BlogPosting structured data
 */
export function generateArticleStructuredData(params: {
	title: string;
	description: string;
	author: string;
	publishedTime: string;
	modifiedTime?: string;
	image?: string;
	url: string;
	tags?: string[];
	youtubeId?: string;
}): Record<string, unknown> {
	const { title, description, publishedTime, modifiedTime, image, url, tags, youtubeId } = params;
	return {
		"@context": "https://schema.org",
		"@type": "BlogPosting",
		headline: title,
		description,
		author: {
			"@id": `${siteUrl}/#person`,
		},
		publisher: {
			"@type": "Organization",
			name: siteName,
			url: siteUrl,
			logo: {
				"@type": "ImageObject",
				url: `${siteUrl}/logo.avif`,
			},
		},
		datePublished: publishedTime,
		dateModified: modifiedTime || publishedTime,
		mainEntityOfPage: {
			"@type": "WebPage",
			"@id": url,
		},
		...(image
			? {
					image: {
						"@type": "ImageObject",
						url: image,
						width: 1200,
						height: 630,
					},
				}
			: {}),
		...(tags && tags.length > 0
			? {
					keywords: tags.join(", "),
					about: tags.map((tag) => ({ "@type": "Thing", name: tag })),
				}
			: {}),
		...(youtubeId
			? {
					video: {
						"@type": "VideoObject",
						url: videoPageUrl(youtubeId),
					},
				}
			: {}),
	};
}

/**
 * Generate WebSite structured data
 */
export function generateWebSiteStructuredData(): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "WebSite",
		name: siteName,
		url: siteUrl,
		description: defaultDescription,
		publisher: {
			"@type": "Person",
			name: defaultAuthor,
			url: siteUrl,
		},
		potentialAction: {
			"@type": "SearchAction",
			target: {
				"@type": "EntryPoint",
				urlTemplate: `${siteUrl}/search?q={search_term_string}`,
			},
			"query-input": "required name=search_term_string",
		},
	};
}

/**
 * Generate Organization structured data
 */
export function generateOrganizationStructuredData(): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "Organization",
		name: siteName,
		url: siteUrl,
		logo: `${siteUrl}/logo.avif`,
		sameAs: [...profileLinks],
		contactPoint: {
			"@type": "ContactPoint",
			contactType: "Professional",
			email: getContactForStructuredData().email,
			areaServed: "US",
			availableLanguage: "English",
		},
	};
}

/**
 * Generate Person structured data (enhanced)
 */
export function generatePersonStructuredData(): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "Person",
		"@id": `${siteUrl}/#person`,
		name: defaultAuthor,
		url: siteUrl,
		image: `${siteUrl}/avatar.avif`,
		sameAs: [...profileLinks],
		jobTitle: "Master Plumber, Plumbing Educator & Author",
		worksFor: {
			"@type": "Organization",
			name: "Grassroots Plumbing",
		},
		hasCredential: [
			{
				"@type": "EducationalOccupationalCredential",
				credentialCategory: "license",
				name: "Georgia Master Plumber",
				recognizedBy: { "@type": "GovernmentOrganization", name: "State of Georgia" },
			},
			{
				"@type": "EducationalOccupationalCredential",
				credentialCategory: "license",
				name: "California C-36 Plumbing Contractor",
				recognizedBy: { "@type": "GovernmentOrganization", name: "State of California" },
			},
		],
		knowsAbout: [
			"Residential plumbing diagnostics",
			"Plumbing codes (IPC/UPC)",
			"PEX piping",
			"Water pressure & PRVs",
			"Drains & P-traps",
			"Venting",
			"Frozen pipes",
			"Water heaters",
			"Polybutylene",
			"Sewer gas",
			"Septic systems",
			"Plumbing education",
		],
		description: defaultDescription,
		address: {
			"@type": "PostalAddress",
			addressLocality: "Jasper",
			addressRegion: "GA",
			addressCountry: "US",
		},
		email: getContactForStructuredData().email,
		hasOccupation: {
			"@type": "Occupation",
			name: "Master plumber",
			occupationLocation: {
				"@type": "City",
				name: "Jasper, GA",
			},
			skills:
				"Residential plumbing diagnostics, plumbing codes, PEX, water pressure, drains, venting, water heaters, septic systems",
		},
	};
}

export function generateLeaksAndLogicSeriesStructuredData(): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "CreativeWorkSeries",
		"@id": `${siteUrl}/#leaks-and-logic-series`,
		name: leaksAndLogic.name,
		url: `${siteUrl}/videos`,
		description:
			"Leaks & Logic is Byron Wade’s YouTube channel on real plumbing failures, residential diagnostics, and plumbing code explained from the field.",
		author: { "@id": `${siteUrl}/#person` },
		publisher: { "@id": `${siteUrl}/#leaks-and-logic` },
		sameAs: [leaksAndLogic.channelUrl],
	};
}

export function generateLeaksAndLogicOrganizationStructuredData(): Record<string, unknown> {
	const { name, channelUrl, channelId } = leaksAndLogic;
	return {
		"@context": "https://schema.org",
		"@type": "Organization",
		"@id": `${siteUrl}/#leaks-and-logic`,
		name,
		url: channelUrl,
		logo: `${siteUrl}${leaksAndLogic.logoPath}`,
		founder: { "@id": `${siteUrl}/#person` },
		sameAs: [channelUrl, new URL(`/channel/${channelId}`, "https://www.youtube.com/").href],
	};
}

function personRef(): Record<string, unknown> {
	return {
		"@type": "Person",
		"@id": `${siteUrl}/#person`,
		name: defaultAuthor,
		url: siteUrl,
	};
}

function playlistSeries(playlist: YoutubePlaylist): Record<string, unknown> {
	return {
		"@type": "CreativeWorkSeries",
		name: playlist.title,
		url: playlist.url,
	};
}

/**
 * Featured Leaks & Logic episode when called with no argument (homepage, videos).
 * Catalog pages pass a `YoutubeVideo` so JSON-LD stays in lockstep with
 * `content/youtube/videos.json`.
 */
export function generateVideoObjectStructuredData(
	video?: YoutubeVideo,
	playlists: YoutubePlaylist[] = []
): Record<string, unknown> {
	if (!video) {
		const { featuredVideo, name, channelUrl, channelId, playlist } = leaksAndLogic;
		return {
			"@context": "https://schema.org",
			"@type": "VideoObject",
			name: featuredVideo.title,
			alternateName: featuredVideo.label,
			description: featuredVideo.description,
			thumbnailUrl: youtubeThumbnailUrl(featuredVideo.id),
			uploadDate: toIsoDateTime(featuredVideo.uploadDate),
			contentUrl: featuredVideo.watchUrl,
			embedUrl: new URL(`/embed/${featuredVideo.id}`, "https://www.youtube-nocookie.com/").href,
			url: featuredVideo.watchUrl,
			publisher: {
				"@type": "Person",
				name: defaultAuthor,
				url: siteUrl,
				sameAs: [channelUrl, new URL(`/channel/${channelId}`, "https://www.youtube.com/").href],
			},
			isPartOf: {
				"@type": "CreativeWorkSeries",
				name: playlist.title,
				url: playlist.url,
			},
			about: name,
		};
	}
	const watch = youtubeWatchUrl(video.id);
	const embed = youtubeEmbedUrl(video.id);
	const page = videoPageUrl(video.id);
	const series = playlists.filter((playlist) => video.playlists.includes(playlist.id));
	const [firstPlaylist] = series;
	return {
		"@context": "https://schema.org",
		"@type": "VideoObject",
		name: video.title,
		description: video.overview,
		thumbnailUrl: youtubeThumbnailUrl(video.id),
		uploadDate: toIsoDateTime(video.publishedAt),
		contentUrl: watch,
		embedUrl: embed,
		url: page,
		...(video.duration ? { duration: video.duration } : {}),
		publisher: personRef(),
		...(firstPlaylist
			? {
					isPartOf:
						series.length === 1 ? playlistSeries(firstPlaylist) : series.map(playlistSeries),
				}
			: {}),
		about: leaksAndLogic.name,
		genre: videoFormatLabel(video.format),
	};
}

export function generateBookStructuredData(book: UpcomingBook): Record<string, unknown> {
	const url = bookPageUrl(book.slug);
	return {
		"@context": "https://schema.org",
		"@type": "Book",
		"@id": url,
		name: book.title,
		...(book.subtitle ? { alternativeHeadline: book.subtitle } : {}),
		description: book.lede,
		inLanguage: "en",
		author: personRef(),
		creativeWorkStatus: "Forthcoming",
		url,
		...(book.formats.length > 0 ? { bookFormat: book.formats } : {}),
	};
}

export function generateFaqPageStructuredData(
	items: readonly { question: string; answer: string }[]
): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: items.map((item) => ({
			"@type": "Question",
			name: item.question,
			acceptedAnswer: {
				"@type": "Answer",
				text: item.answer,
			},
		})),
	};
}

export function generateCollectionPageStructuredData(params: {
	name: string;
	description: string;
	url: string;
	items: Record<string, unknown>[];
}): Record<string, unknown> {
	const { name, description, url, items } = params;
	return {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "CollectionPage",
				"@id": url,
				name,
				description,
				url,
				isPartOf: { "@id": siteUrl },
				about: { "@id": `${siteUrl}/#person` },
			},
			{
				"@type": "ItemList",
				itemListElement: items.map((item, index) => ({
					"@type": "ListItem",
					position: index + 1,
					item,
				})),
			},
		],
	};
}
