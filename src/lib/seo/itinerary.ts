// Itinerary guide eligibility (owner decision 2026-11-28): a place qualifies only when its stored plan has at
// least 2 days of real content after boilerplate filtering. GATED: eligible pages are still indexable=false and
// out of sitemaps until the owner approves samples; no route renders an itinerary guide from this yet.
import { knownFactsOnly } from "./unknownFacts";

export const ITINERARY_MIN_REAL_DAYS = 2;
/** A stop detail must keep at least this many words after the unknown-fact filter to count as real content. */
export const MIN_REAL_DETAIL_WORDS = 8;

export type PlanDayLike = { title?: string; stops?: { name?: string; detail?: string }[] };

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Stops of one day that carry real (non-boilerplate) sourced detail. */
export function realStops(day: PlanDayLike): { name: string; detail: string }[] {
  return (day.stops ?? []).flatMap((s) => {
    const detail = knownFactsOnly(s.detail ?? "");
    return s.name && detail && words(detail) >= MIN_REAL_DETAIL_WORDS ? [{ name: s.name, detail }] : [];
  });
}

/** Days with at least one real stop that no earlier counted day already covered (repeats do not add a day). */
export function realDayCount(days: PlanDayLike[] | null | undefined): number {
  const seen = new Set<string>();
  let n = 0;
  for (const d of days ?? []) {
    const fresh = realStops(d).filter((s) => !seen.has(s.name.toLowerCase()));
    if (!fresh.length) continue;
    fresh.forEach((s) => seen.add(s.name.toLowerCase()));
    n++;
  }
  return n;
}

export type ItineraryIndexing = { eligible: boolean; realDays: number; indexable: false; inSitemap: false; reason: string };

export function itineraryIndexing(days: PlanDayLike[] | null | undefined): ItineraryIndexing {
  const realDays = realDayCount(days);
  const eligible = realDays >= ITINERARY_MIN_REAL_DAYS;
  return { eligible, realDays, indexable: false, inSitemap: false, reason: eligible ? "gated: awaiting owner approval of samples" : `only ${realDays} real day(s)` };
}
