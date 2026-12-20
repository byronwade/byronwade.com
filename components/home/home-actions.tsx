"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useRevealedEmail } from "@/hooks/use-revealed-email";
import { youtubeSubscribeUrl } from "@/lib/youtube";

const InlineContact = dynamic(
	() => import("@/components/home/inline-contact").then((module) => module.InlineContact),
	{ loading: () => <p role="status">Opening contact form…</p> }
);

export function HomeActions({ arrow }: { arrow: ReactNode }) {
	const [contactState, setContactState] = useState<"idle" | "open" | "closed">("idle");
	const contactOpen = contactState === "open";
	const email = useRevealedEmail();
	const triggerRef = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (contactState === "closed") {
			triggerRef.current?.focus();
		}
	}, [contactState]);

	return (
		<>
			{contactState !== "idle" && (
				<InlineContact email={email} onClose={() => setContactState("closed")} open={contactOpen} />
			)}

			{!contactOpen && (
				<div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:gap-x-6">
					<Button
						ref={triggerRef}
						className="gap-2"
						onClick={() => setContactState("open")}
						size="lg"
						type="button"
					>
						Start a conversation
						{arrow}
					</Button>
					<a
						className="link-action"
						href={youtubeSubscribeUrl()}
						rel="noopener noreferrer"
						target="_blank"
					>
						Subscribe on YouTube
						<span className="sr-only"> (opens in a new tab)</span>
					</a>
					<Link prefetch={false} className="link-action" href="/videos">
						Watch the videos
					</Link>
					<noscript>
						<Link prefetch={false} className="link-action" href="/contact">
							Contact Byron
						</Link>
					</noscript>
				</div>
			)}
		</>
	);
}
