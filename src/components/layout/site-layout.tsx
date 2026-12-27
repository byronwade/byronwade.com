// Thorbis Design port: site/site-header + site-shell.stylex @ 46b6654.
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { MoreHorizontal } from "@/lib/icons";
import type { SearchEntry } from "@/lib/search-types";
import { AppBreadcrumb } from "./app-breadcrumb";
import Footer from "./footer";

/** Header, wide-screen breadcrumb, the page's `main`, and the footer, around every route. */
export function SiteLayout({ children, entries }: { children: ReactNode; entries: SearchEntry[] }) {
	const pathLabels = Object.fromEntries(entries.map((entry) => [entry.href, entry.label]));
	return (
		<div className="relative flex min-h-screen flex-col">
			<SiteHeader entries={entries} />
			<div className="mx-auto hidden w-[88%] max-w-[71.25rem] xl:block print:hidden">
				<AppBreadcrumb
					labels={pathLabels}
					overflowIcon={<MoreHorizontal aria-hidden="true" className="size-4" />}
				/>
			</div>

			<main id="main-content" className="min-w-0 flex-1">
				{children}
			</main>
			<Footer />
		</div>
	);
}
