import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import climate from "@/data/climate.json";
import { bestTimeModel, type BestTimeModel, type ClimateMeta, type ClimatePlace } from "@/lib/climate/bestTime";

// Server-only access to the NASA POWER climate table (src/data/climate.json, built by scripts/climate/build_climate.py).
// GATED: no route calls this yet; any page built on it must stay indexable=false and out of sitemaps until approved.
const DATA = climate as unknown as { meta: ClimateMeta; places: Record<string, ClimatePlace> };

export const getBestTimeClimate = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().regex(/^[a-z0-9-]{2,100}$/), name: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<BestTimeModel | null> => {
    const p = DATA.places[data.slug];
    return p ? bestTimeModel(data.name, p, DATA.meta) : null;
  });
