import { createServerFn } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";
import { toCurrentOrigin } from "@/lib/seo/originUrl";

export type NationalParkEntry = { slug: string; name: string; country: string };

const PAGE = 1000;

// Every published place stored as a national park, for the trip-planner page.
// Paged so a growing catalog is never silently cut off at the row limit.
export const getNationalParkIndex = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ parks: NationalParkEntry[]; cover: string | null }> => {
    const parks: NationalParkEntry[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("destinations")
        .select("slug, name, country_code")
        .eq("status", "published")
        .eq("destination_type", "national_park")
        .order("name", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) {
        console.error("[getNationalParkIndex] query failed", error);
        throw new Error("National park list is unavailable");
      }
      for (const r of data ?? []) parks.push({ slug: r.slug, name: r.name, country: (r.country_code ?? "us").toLowerCase() });
      if ((data?.length ?? 0) < PAGE) break;
    }
    const { data: hero } = await supabase.from("destinations").select("hero_image").eq("status", "published").eq("slug", "yellowstone").maybeSingle();
    return { parks, cover: toCurrentOrigin(hero?.hero_image ?? null) ?? null };
  },
);
