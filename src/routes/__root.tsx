import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ErrorBoundary, PrintInLightTheme, ReactScan, ThemeProvider } from "@/components/common";
import { JsonLd } from "@/components/common/json-ld";
import { themeScript } from "@/components/common/theme-provider";
import { SiteLayout } from "@/components/layout/site-layout";
import { rootLinks, rootMeta } from "@/lib/root-head";
import {
	generateLeaksAndLogicOrganizationStructuredData,
	generateLeaksAndLogicSeriesStructuredData,
	generateOrganizationStructuredData,
	generatePersonStructuredData,
	generateWebSiteStructuredData,
} from "@/lib/seo";
import { getSiteIndex } from "@/server/site";
import appCss from "@/styles/app.css?url";

const structuredData = [
	{ key: "person", data: generatePersonStructuredData() },
	{ key: "organization", data: generateOrganizationStructuredData() },
	{ key: "leaks-and-logic", data: generateLeaksAndLogicOrganizationStructuredData() },
	{ key: "leaks-and-logic-series", data: generateLeaksAndLogicSeriesStructuredData() },
	{ key: "website", data: generateWebSiteStructuredData() },
];

export const Route = createRootRoute({
	loader: () => getSiteIndex(),
	head: () => ({
		meta: rootMeta,
		links: [...rootLinks, { rel: "stylesheet", href: appCss }],
		scripts: [{ children: themeScript }],
	}),
	shellComponent: RootDocument,
	component: RootComponent,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html className="h-full" dir="ltr" lang="en" suppressHydrationWarning>
			<head>
				<HeadContent />
			</head>
			<body className="min-h-screen bg-background font-sans antialiased">
				<a className="skip-link" href="#main-content">
					Skip to main content
				</a>
				{structuredData.map(({ key, data }) => (
					<JsonLd data={data} key={key} />
				))}
				<ThemeProvider>{children}</ThemeProvider>
				<PrintInLightTheme />
				<ReactScan />
				<Scripts />
			</body>
		</html>
	);
}

function RootComponent() {
	const entries = Route.useLoaderData();
	return (
		<ErrorBoundary>
			<SiteLayout entries={entries}>
				<Outlet />
			</SiteLayout>
		</ErrorBoundary>
	);
}
