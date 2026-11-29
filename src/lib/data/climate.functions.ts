import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import climate from "@/data/climate.json";
import { bestTimeModel, type BestTimeModel, type ClimateMeta, type ClimatePlace } from "@/lib/climate/bestTime";
import { placeClimate, type PlaceClimate } from "@/lib/climate/placeClimate";
import geoData from "@/data/destination-geo.json";
import { supabase } from "@/integrations/supabase/client";
import { areaChildSlugs, buildAreaView, type AreaBestTimeView } from "@/lib/climate/areaBestTimeInput";
import { areaBestTimeFamily } from "@/lib/seo/families";
import { toCurrentOrigin } from "@/lib/seo/originUrl";

const GEO = geoData as Record<string, string>;

// Server-only access to the NASA POWER climate table (src/data/climate.json, built by scripts/climate/build_climate.py).
// getBestTimeClimate (best-time guides) is GATED: no route calls it; such pages stay indexable=false until approved.
// climateForPlace feeds the visible "Climate averages" section on place pages (no new URLs).
const DATA = climate as unknown as { meta: ClimateMeta; places: Record<string, ClimatePlace> };

/** The current place's climate rows only (server-side; the table itself never reaches the browser). */
export function climateForPlace(slug: string): PlaceClimate | null {
  return placeClimate(slug, DATA.places[slug], DATA.meta);
}

export const getBestTimeClimate = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().regex(/^[a-z0-9-]{2,100}$/), name: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<BestTimeModel | null> => {
    const p = DATA.places[data.slug];
    return p ? bestTimeModel(data.name, p, DATA.meta) : null;
  });

// ---- Country/region "Best time to visit … : climate averages" pages (live family, see families.ts) ----
export type { AreaBestTimeView, AreaMonthRow } from "@/lib/climate/areaBestTimeInput";

/** Server-side assembly from climate.json (never shipped to the browser) + stored names, scenic scores and photos. */
export const getAreaBestTime = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ country: z.string().regex(/^[a-z]{2}$/), region: z.string().regex(/^[a-z0-9-]{2,100}$/).nullable(), locale: z.enum(["en", "de", "fr"]) }).parse(d))
  .handler(async ({ data }): Promise<AreaBestTimeView | null> => {
    if (!areaBestTimeFamily({ country: data.country, region: data.region }, data.locale).exists) return null;
    const { data: regionRows } = await supabase.from("regions").select("slug, name").eq("country_code", data.country).eq("status", "published");
    const names = Object.fromEntries((regionRows ?? []).map((r) => [r.slug, r.name]));
    const slugs = areaChildSlugs(GEO, DATA, data.country, data.region);
    const { data: dests } = await supabase.from("destinations").select("slug, name, scenic_score, hero_image").in("slug", slugs).eq("status", "published");
    return buildAreaView(GEO, DATA, data.country, data.region, data.locale, names,
      (dests ?? []).map((d) => ({ slug: d.slug, name: d.name, scenicScore: d.scenic_score, heroImage: toCurrentOrigin(d.hero_image) ?? "" })));
  });
