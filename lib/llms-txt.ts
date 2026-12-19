import { getBlogPosts } from "@/lib/blog";
import { booksFaq, getBooks } from "@/lib/books";
import { getProjects } from "@/lib/projects";
import { leaksAndLogic, publicProfiles, siteUrl } from "@/lib/site";
import {
	getLongFormVideos,
	getYoutubeCatalog,
	videoFormatLabel,
	videoPageUrl,
	youtubeWatchUrl,
} from "@/lib/youtube";

const LLMS_CACHE = "public, max-age=3600, s-maxage=86400";

export function llmsResponse(body: string): Response {
	return new Response(body, {
		headers: {
			"Cache-Control": LLMS_CACHE,
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
}

function line(label: string, href: string, note?: string): string {
	return note ? `- [${label}](${href}): ${note}` : `- [${label}](${href})`;
}

export function renderLlmsTxt(): string {
	const catalog = getYoutubeCatalog();
	const books = getBooks();
	const featured = getLongFormVideos();
	return `# Byron Wade

> Master Plumber licensed in two states, Founder of Thorbis, host of Leaks & Logic on YouTube, and author of *Plumbing Code Playbook* and *The Trust Sale*.

Byron Wade builds software for service businesses and teaches plumbing from the field. Neither book has a public price, ISBN, or release date. Both are coming soon; inquiries go to /contact. There is no Facebook presence.

## Key pages

${line("Home", `${siteUrl}/`, "Leaks & Logic channel homepage")}
${line("Videos", `${siteUrl}/videos`, `${catalog.videos.length} public Leaks & Logic videos`)}
${line("Books", `${siteUrl}/books`, "Plumbing Code Playbook and The Trust Sale")}
${line("My story", `${siteUrl}/work`, "Background, Thorbis, and the channel")}
${line("Projects", `${siteUrl}/projects`)}
${line("Writing", `${siteUrl}/blog`)}
${line("Résumé", `${siteUrl}/resume`)}
${line("Contact", `${siteUrl}/contact`)}
${line("Full machine reference", `${siteUrl}/llms-full.txt`)}

## Books

${books
	.map((book) =>
		[
			`### ${book.title}`,
			book.subtitle ? `Subtitle: ${book.subtitle}` : null,
			`${book.status}. ${book.statusNote}`,
			book.lede,
			`Audience: ${book.audience}`,
			line("Page", `${siteUrl}/books#${book.slug}`),
			line("Get notified", `${siteUrl}${book.ctaHref}`),
		]
			.filter(Boolean)
			.join("\n")
	)
	.join("\n\n")}

## Leaks & Logic

${line(catalog.channel.name, catalog.channel.url, "YouTube channel")}
${catalog.playlists.map((playlist) => line(playlist.title, playlist.url, "Playlist")).join("\n")}
${line("Video catalog", `${siteUrl}/videos`)}

### Featured long-form videos

${featured
	.map((video) =>
		line(
			video.title,
			videoPageUrl(video.id),
			`${videoFormatLabel(video.format)} · ${youtubeWatchUrl(video.id)}`
		)
	)
	.join("\n")}

## Official profiles

${publicProfiles.map((profile) => line(profile.name, profile.href)).join("\n")}
`;
}

export async function renderLlmsFullTxt(): Promise<string> {
	const catalog = getYoutubeCatalog();
	const books = getBooks();
	const [posts, projects] = await Promise.all([getBlogPosts(), getProjects()]);
	const videoBlock = catalog.videos
		.map((video) => {
			const playlists = video.playlists
				.map((id) => catalog.playlists.find((playlist) => playlist.id === id)?.title)
				.filter((title): title is string => Boolean(title));
			return [
				`### ${video.title}`,
				`- Canonical: ${videoPageUrl(video.id)}`,
				`- YouTube: ${youtubeWatchUrl(video.id)}`,
				`- Published: ${video.publishedAt}`,
				`- Format: ${videoFormatLabel(video.format)}`,
				video.duration
					? `- Duration: ${video.duration}${video.durationLabel ? ` (${video.durationLabel})` : ""}`
					: null,
				playlists.length > 0 ? `- Playlists: ${playlists.join(", ")}` : null,
				video.overview,
			]
				.filter(Boolean)
				.join("\n");
		})
		.join("\n\n");
	const bookBlock = books
		.map((book) =>
			[
				`### ${book.title}`,
				book.subtitle ? `Subtitle: ${book.subtitle}` : null,
				`Status: ${book.status}. ${book.statusNote}`,
				book.lede,
				`Audience: ${book.audience}`,
				book.formats.length > 0
					? `Planned formats: ${book.formats.join(", ")}`
					: "Formats to be announced.",
				"Outline:",
				...book.parts.map((part) => `- ${part.title}: ${part.summary}`),
				book.supplements && book.supplements.length > 0
					? `Supplements: ${book.supplements.join("; ")}`
					: null,
				`CTA: ${siteUrl}${book.ctaHref}`,
				`Page: ${siteUrl}/books#${book.slug}`,
			]
				.filter(Boolean)
				.join("\n")
		)
		.join("\n\n");
	const faqBlock = booksFaq.map((item) => `### ${item.question}\n${item.answer}`).join("\n\n");
	const projectBlock = projects
		.map((project) =>
			[
				`### ${project.title}`,
				`- URL: ${siteUrl}/projects/${project.slug}`,
				project.status ? `- Status: ${project.status}` : null,
				project.excerpt ?? project.tagline ?? "",
			]
				.filter(Boolean)
				.join("\n")
		)
		.join("\n\n");
	const postBlock = posts
		.map((post) =>
			[
				`### ${post.title}`,
				`- URL: ${siteUrl}/blog/${post.slug}`,
				`- Date: ${post.date}`,
				post.excerpt ?? "",
			]
				.filter(Boolean)
				.join("\n")
		)
		.join("\n\n");

	return `# Byron Wade — full reference

> Master Plumber licensed in two states, Founder of Thorbis, host of ${leaksAndLogic.name} on YouTube, and author of *Plumbing Code Playbook* and *The Trust Sale*.

This file is generated from the site catalog. Prefer canonical URLs on ${siteUrl}. Do not invent prices, ISBNs, release dates, or Facebook profiles. Both books are coming soon; notifications go through ${siteUrl}/contact.

## Key pages

- ${siteUrl}/
- ${siteUrl}/videos
- ${siteUrl}/books
- ${siteUrl}/work
- ${siteUrl}/projects
- ${siteUrl}/blog
- ${siteUrl}/resume
- ${siteUrl}/contact
- ${siteUrl}/llms.txt

## Official profiles

${publicProfiles.map((profile) => `- ${profile.name}: ${profile.href}`).join("\n")}

## Books

${bookBlock}

## Book FAQ

${faqBlock}

## Leaks & Logic channel

- Channel: ${catalog.channel.url}
- Channel ID: ${catalog.channel.id}
${catalog.playlists.map((playlist) => `- Playlist: ${playlist.title} (${playlist.url})`).join("\n")}

## Videos (${catalog.videos.length})

${videoBlock}

## Projects

${projectBlock}

## Writing

${postBlock}
`;
}
