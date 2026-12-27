import { createFileRoute } from "@tanstack/react-router";
import { RepeatedMeta } from "@/components/common/page-meta";
import { ContactClient } from "@/components/contact/contact-client";
import { isContactTopic } from "@/lib/contact-form";
import { Loader2, Send } from "@/lib/icons";
import { generateMetadata, generateOGImageUrl, routeHead } from "@/lib/seo";
import { leaksAndLogic, siteUrl } from "@/lib/site";

const page = generateMetadata({
	title: "Contact",
	description:
		"Ask Byron Wade a plumbing question, suggest a Leaks & Logic episode, inquire about books, or talk sponsorships and press.",
	keywords: [
		"Contact",
		"Byron Wade",
		"Leaks & Logic",
		"Plumbing question",
		"Plumbing Code Playbook",
		"The Trust Sale",
	],
	image: generateOGImageUrl({
		title: "Contact",
		description: "Get in touch with Byron Wade",
		type: "website",
	}),
	canonical: `${siteUrl}/contact`,
	type: "website",
});

export const Route = createFileRoute("/contact")({
	// Every parameter passes through untouched (campaign tags included); only a known
	// `?topic=` preselects the form, and anything else is ignored rather than an error.
	validateSearch: (search: Record<string, unknown>): { topic?: unknown } => search,
	head: () => routeHead(page),
	component: ContactPage,
});

function ContactPage() {
	const { topic } = Route.useSearch();

	return (
		<>
			<RepeatedMeta tags={page.repeated} />
			<ContactClient
				channelUrl={leaksAndLogic.channelUrl}
				handle={leaksAndLogic.handle}
				icons={{
					send: <Send aria-hidden="true" className="size-4" />,
					sending: <Loader2 aria-hidden="true" className="size-4 animate-spin" />,
				}}
				initialTopic={isContactTopic(topic) ? topic : undefined}
			/>
		</>
	);
}
