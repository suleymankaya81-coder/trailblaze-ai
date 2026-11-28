import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { hubEntriesFromRows, type HubEntry, type HubRow } from "@/lib/seo/hubEntries";

export type { HubEntry, HubFamily } from "@/lib/seo/hubEntries";

/** Every published destination eligible for a guide family, using the same rules as the guide pages and sitemaps. */
export const getHubEntries = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ family: z.enum(["fly-and-drive", "no-reservation", "rv-camping"]) }).parse(d))
  .handler(async ({ data }): Promise<HubEntry[]> => {
    const rows: HubRow[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: page, error } = await supabase
        .from("destinations")
        .select("slug,name,state,country_code,hero_image,nearest_airport_code,nearest_airport_name,drive_minutes,drive_miles,permit_level,permit_note,permit_headline,camping_score,best_season,access_type")
        .eq("status", "published")
        .order("name")
        .range(from, from + 999);
      if (error) throw new Error("Could not load guides");
      rows.push(...((page ?? []) as HubRow[]));
      if (!page || page.length < 1000) break;
    }
    return hubEntriesFromRows(data.family, rows);
  });
