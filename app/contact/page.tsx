import type { Metadata } from "next";
import { Suspense } from "react";
import { isContactTopic } from "@/lib/contact-form";
import { Loader2, Send } from "@/lib/icons";
import { generateOGImageUrl, generateMetadata as generateSEOMetadata } from "@/lib/seo";
import { leaksAndLogic, siteUrl } from "@/lib/site";
import ContactClient from "./contact-client";

export const metadata: Metadata = generateSEOMetadata({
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

function firstTopic(value: string | string[] | undefined): string | undefined {
	return Array.isArray(value) ? value[0] : value;
}

export default async function ContactPage({
	searchParams,
}: {
	searchParams: Promise<{ topic?: string | string[] }>;
}) {
	const params = await searchParams;
	const requested = firstTopic(params.topic);
	const initialTopic = isContactTopic(requested) ? requested : undefined;

	return (
		<Suspense fallback={null}>
			<ContactClient
				channelUrl={leaksAndLogic.channelUrl}
				handle={leaksAndLogic.handle}
				icons={{
					send: <Send aria-hidden="true" className="size-4" />,
					sending: <Loader2 aria-hidden="true" className="size-4 animate-spin" />,
				}}
				initialTopic={initialTopic}
			/>
		</Suspense>
	);
}
