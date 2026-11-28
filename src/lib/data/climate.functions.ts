import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import climate from "@/data/climate.json";
import { bestTimeModel, type BestTimeModel, type ClimateMeta, type ClimatePlace } from "@/lib/climate/bestTime";
import { placeClimate, type PlaceClimate } from "@/lib/climate/placeClimate";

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
