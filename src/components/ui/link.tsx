// Thorbis Design port: src/components/site/site-shell.stylex.ts link/focusRing @ 46b6654.
// Base UI/TanStack Router adapter; see docs/THORBIS-DESIGN-PORT.md.

import { useRouter } from "@tanstack/react-router";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
	children?: ReactNode;
	className?: string;
	href: string;
	/** React 19 forwards refs as a normal prop; no forwardRef wrapper needed. */
	ref?: Ref<HTMLAnchorElement>;
}

/**
 * Same-origin addresses that are documents rather than app routes: the static
 * channel homepage at `/`, feeds, files and API responses. They keep a full
 * browser navigation.
 */
const FILE_PATH = /\.[a-z0-9]+$/i;
const QUERY_OR_HASH = /[?#]/;

export function isAppPath(href: string): boolean {
	if (!href.startsWith("/") || href.startsWith("//")) {
		return false;
	}
	const pathname = href.split(QUERY_OR_HASH, 1)[0] ?? "";
	return pathname !== "/" && !pathname.startsWith("/api/") && !FILE_PATH.test(pathname);
}

function isPlainPrimaryClick(event: MouseEvent<HTMLAnchorElement>): boolean {
	return (
		event.button === 0 &&
		!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) &&
		(!event.currentTarget.target || event.currentTarget.target === "_self")
	);
}

/**
 * A real `<a href>` that the router takes over for app routes, so pages keep
 * working without JavaScript and modified clicks (new tab, download) keep the
 * browser's own behaviour. There is no prefetching. Unstyled: rows and the
 * navigation dock bring their own focus treatment.
 */
export const AppLink = ({ children, href, onClick, ref, ...props }: LinkProps) => {
	const router = useRouter();
	return (
		<a
			{...props}
			href={href}
			onClick={(event) => {
				onClick?.(event);
				if (event.defaultPrevented || !isAppPath(href) || !isPlainPrimaryClick(event)) {
					return;
				}
				event.preventDefault();
				void router.navigate({ href });
			}}
			ref={ref}
		>
			{children}
		</a>
	);
};

/**
 * `AppLink` with the shared focus ring.
 *
 * Focus only. Size and display belong to the caller's recipe: `link-action`
 * for a standalone 44px target, `link-underline` for a link inside a sentence,
 * or a row/nav class. A default `min-h-6` here outranked `link-action`'s 44px
 * on desktop, and `inline-flex` pulled sentence links off the line.
 */
export const Link = ({ className, ...props }: LinkProps) => (
	<AppLink
		{...props}
		className={cn(
			"rounded-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
			className
		)}
	/>
);
