/**
 * Server-only: every published destination row with the columns the hubs, the national-park planner and the
 * site-wide counts need. One paged query (no silent 1000-row cut-off), cached for a few minutes per server process,
 * so every surface counts from the same rows (planner-1 A2).
 */
import { supabase } from "@/integrations/supabase/client";
import type { HubRow } from "@/lib/seo/hubEntries";

export type PublishedRow = HubRow & { destination_type: string | null };

export const PUBLISHED_COLUMNS =
  "slug,name,state,country_code,hero_image,nearest_airport_code,nearest_airport_name,drive_minutes,drive_miles,permit_level,permit_note,permit_headline,camping_score,best_season,access_type,destination_type";
const PAGE = 1000;
const TTL_MS = 5 * 60_000;
let cache: { at: number; rows: PublishedRow[] } | null = null;

export async function loadPublishedRows(): Promise<PublishedRow[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  const rows: PublishedRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("destinations")
      .select(PUBLISHED_COLUMNS)
      .eq("status", "published")
      .order("name")
      .range(from, from + PAGE - 1);
    if (error) {
      console.error("[loadPublishedRows] query failed", error);
      throw new Error("Destination list is unavailable");
    }
    rows.push(...((data ?? []) as unknown as PublishedRow[]));
    if (!data || data.length < PAGE) break;
  }
  cache = { at: Date.now(), rows };
  return rows;
}
