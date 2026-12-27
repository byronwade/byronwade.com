import { createRouter, parseSearchWith, stringifySearchWith } from "@tanstack/react-router";
import { NotFound } from "@/components/common/not-found";
import { RouteError } from "@/components/common/route-error";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	return createRouter({
		routeTree,
		scrollRestoration: true,
		defaultNotFoundComponent: NotFound,
		defaultErrorComponent: RouteError,
		// Content ships with the deployment, so loaded data never goes stale in a visit.
		defaultStaleTime: Number.POSITIVE_INFINITY,
		// Search values stay the strings in the address (`?q=123` is the text "123").
		parseSearch: parseSearchWith((value) => value),
		stringifySearch: stringifySearchWith((value) =>
			typeof value === "string" ? value : JSON.stringify(value)
		),
	});
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
