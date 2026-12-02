import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { loadPublishedRows } from "@/lib/data/publishedRows.server";
import { hubEntriesFromRows, type HubEntry } from "@/lib/seo/hubEntries";

export type { HubEntry, HubFamily } from "@/lib/seo/hubEntries";

/** Every published destination eligible for a guide family, using the same rules as the guide pages and sitemaps. */
export const getHubEntries = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ family: z.enum(["fly-and-drive", "no-reservation", "rv-camping"]) }).parse(d))
  .handler(async ({ data }): Promise<HubEntry[]> => hubEntriesFromRows(data.family, await loadPublishedRows()));
