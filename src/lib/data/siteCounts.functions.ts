import { createServerFn } from "@tanstack/react-start";

import { loadPublishedRows } from "@/lib/data/publishedRows.server";
import { siteCountsFromRows, type SiteCounts } from "@/lib/seo/siteCounts";

/** Every count shown on /trip-guides (and anywhere else), from the same rows and decisions as the hubs. */
export const getSiteCounts = createServerFn({ method: "GET" }).handler(async (): Promise<SiteCounts> => siteCountsFromRows(await loadPublishedRows()));
