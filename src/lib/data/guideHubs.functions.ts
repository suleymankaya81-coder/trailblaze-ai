import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { flyDriveSlug } from "@/lib/seo/flyDrive";
import { guideDestFromRow, isRvEligible, noReservationIndexing, type GuideDest } from "@/lib/seo/guides";
import { toCurrentOrigin } from "@/lib/seo/originUrl";

export type HubFamily = "fly-and-drive" | "no-reservation" | "rv-camping";
export type HubEntry = { indexable: boolean; slug: string; name: string; state: string; heroImage: string; airportCode: string | null; driveMinutes: number | null; countryCode: string };

/** Every published destination eligible for a guide family, using the same rules as the guide pages and sitemaps. */
export const getHubEntries = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ family: z.enum(["fly-and-drive", "no-reservation", "rv-camping"]) }).parse(d))
  .handler(async ({ data }): Promise<HubEntry[]> => {
    const rows: any[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: page, error } = await supabase
        .from("destinations")
        .select("slug,name,state,country_code,hero_image,nearest_airport_code,nearest_airport_name,drive_minutes,drive_miles,permit_level,permit_note,permit_headline,camping_score,best_season")
        .eq("status", "published")
        .order("name")
        .range(from, from + 999);
      if (error) throw new Error("Could not load guides");
      rows.push(...(page ?? []));
      if (!page || page.length < 1000) break;
    }
    const out: HubEntry[] = [];
    for (const d of rows) {
      const g: GuideDest = guideDestFromRow(d);
      let slug: string | null = d.slug;
      let indexable = true;
      if (data.family === "fly-and-drive") slug = flyDriveSlug({ ...g, driveMiles: d.drive_miles });
      else if (data.family === "no-reservation") {
        const ix = noReservationIndexing(g);
        if (!ix.exists) slug = null;
        indexable = ix.indexable;
      }
      else if (data.family === "rv-camping" && !isRvEligible(g)) slug = null;
      if (slug) out.push({ indexable, slug, name: d.name, state: d.state ?? "", heroImage: toCurrentOrigin(d.hero_image) ?? "", airportCode: d.nearest_airport_code, driveMinutes: d.drive_minutes, countryCode: d.country_code ?? "us" });
    }
    return out;
  });
