import { createServerFn } from "@tanstack/react-start";
import { buildSearchIndex } from "@/lib/search-index";

/** The header palette's compact index; the root route loads it once per visit. */
export const getSiteIndex = createServerFn({ method: "GET" }).handler(() => buildSearchIndex());
