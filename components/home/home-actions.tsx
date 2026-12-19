"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useRevealedEmail } from "@/hooks/use-revealed-email";

const InlineContact = dynamic(
	() => import("@/components/home/inline-contact").then((module) => module.InlineContact),
	{ loading: () => <p role="status">Opening contact form…</p> }
);

// Existing contact flow retained within the Thorbis Showcase opening. The arrow is
// rendered by the server parent so its glyph definition stays out of home's JavaScript.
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
					<Link prefetch={false} className="link-action" href="/projects">
						View projects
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
