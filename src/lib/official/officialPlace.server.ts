/**
 * Server-only loader for the DB-backed official_* tables (NPS ingestion, see npsIngest.server.ts).
 * This is a SEPARATE, newer system from src/lib/data/parkFacts.server.ts (the reviewed, hand-sourced
 * src/data/park-facts/<slug>.json pilot for 10 parks). Per src/lib/official/AGENTS.md and this
 * task's own rule 3: where park-facts already has a dated fact for a concept, it wins for display;
 * official_facts only fills gaps the local file leaves empty. When both exist for the same concept
 * (currently only possible for fees) and disagree, that is reported (see `disagreements`) rather
 * than silently preferring one -- the page still shows only the park-facts value, never both.
 *
 * Reads: official_facts (fees/campgrounds/visitor centers), official_media_public (view --
 * copyright-cleared photos only), official_sources (attribution/name). Never official_alerts* --
 * alerts are a client-side concern, see OfficialAlerts.tsx.
 */
import { supabase } from "@/integrations/supabase/client";
import type { ParkFactsView } from "@/lib/data/parkFacts";

export type OfficialFeeEntry = { label: string; price: string; description: string | null };
export type OfficialCampground = { name: string; url: string | null; reservationHint: string | null };
export type OfficialVisitorCenter = { name: string; description: string | null; url?: string | null };
/** Lowest and highest standard "Nightly Fee" among the park's campgrounds, exactly as the NPS lists them. */
export type OfficialNightlyRange = { min: number; max: number; retrievedOn: string };
export type OfficialMediaItem = { url: string; credit: string | null; caption: string | null; alt: string | null };

export type OfficialPlace = {
  /** null when park-facts already has fees for this place, or when there is no fee data at all. */
  fees: OfficialFeeEntry[] | null;
  /** [] when park-facts already lists campgrounds for this place, or when there are none. Max 6. */
  campgrounds: OfficialCampground[];
  /** Max 3. park-facts has no campground-equivalent concept for visitor centers, so this never defers to it. */
  visitorCenters: OfficialVisitorCenter[];
  /** Copyright-cleared extra photos (official_media_public); park-facts has no photo concept either. */
  media: OfficialMediaItem[];
  /** Independent of park-facts (which stores no campground prices); null when no campground lists a nightly fee. */
  campgroundNightly?: OfficialNightlyRange | null;
  sourceName: string;
  attribution: string;
  /** Oldest retrieved_on among the facts actually shown (same "oldest wins" convention as parkFacts.toView). */
  retrievedOn: string;
  /** Human-readable notes for scripts/audits/official-ui-1/report.md; never rendered on the page. */
  disagreements: string[];
};

const MAX_CAMPGROUNDS = 6;
const MAX_VISITOR_CENTERS = 3;

function str(payload: unknown, key: string): string | null {
  const v = (payload as Record<string, unknown> | null)?.[key];
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

const priceDigits = (s: string) => s.replace(/[^0-9.]/g, "");

/**
 * `localFees`/`hasLocalCampgrounds` come from this place's park-facts (ParkFactsView), if any --
 * passed in rather than re-imported here so this module has no dependency on how park-facts is
 * loaded, and the caller (destinations.functions.ts, which already has both) decides the gap once.
 */
export async function getOfficialPlace(
  slug: string,
  parkFacts: ParkFactsView | null,
): Promise<OfficialPlace | null> {
  const { data: facts, error } = await supabase
    .from("official_facts")
    .select("kind, payload, source_url, retrieved_on, source_id")
    .eq("place_slug", slug);
  if (error || !facts || !facts.length) return null;

  const { data: media } = await supabase
    .from("official_media_public")
    .select("url, credit, caption, alt")
    .eq("place_slug", slug);

  const sourceId = facts[0].source_id;
  const { data: source } = await supabase.from("official_sources").select("name, attribution").eq("id", sourceId).maybeSingle();

  const disagreements: string[] = [];
  const dates: string[] = [];

  let fees: OfficialFeeEntry[] | null = null;
  const feeRows = facts.filter((f) => f.kind === "fee");
  if (parkFacts?.fees) {
    for (const row of feeRows) {
      const title = str(row.payload, "title");
      const price = str(row.payload, "cost");
      const localMatch = parkFacts.fees.entries.find((e) => e.label.value.toLowerCase() === (title ?? "").toLowerCase());
      if (localMatch && price && priceDigits(localMatch.price.value) !== priceDigits(price)) {
        disagreements.push(`${slug}: fee "${title}" -- park-facts says ${localMatch.price.value}, official_facts (NPS) says $${price} (retrieved ${row.retrieved_on})`);
      }
    }
  } else if (feeRows.length) {
    fees = feeRows
      .map((row) => {
        const price = str(row.payload, "cost");
        if (!price) return null;
        dates.push(row.retrieved_on);
        return { label: str(row.payload, "title") ?? "Fee", price: `$${price}`, description: str(row.payload, "description") };
      })
      .filter((f): f is OfficialFeeEntry => !!f);
    if (!fees.length) fees = null;
  }

  const hasLocalCampgrounds = !!parkFacts?.campgrounds.length;
  const campgrounds: OfficialCampground[] = hasLocalCampgrounds
    ? []
    : facts
        .filter((f) => f.kind === "campground")
        .slice(0, MAX_CAMPGROUNDS)
        .map((row) => {
          dates.push(row.retrieved_on);
          return {
            name: str(row.payload, "name") ?? "Campground",
            url: str(row.payload, "reservationUrl") ?? row.source_url,
            reservationHint: str(row.payload, "reservationInfo"),
          };
        })
        .filter((c) => c.name !== "Campground" || c.url || c.reservationHint);

  const visitorCenters: OfficialVisitorCenter[] = facts
    .filter((f) => f.kind === "visitor_center")
    .slice(0, MAX_VISITOR_CENTERS)
    .map((row) => {
      dates.push(row.retrieved_on);
      const url = str(row.payload, "url") ?? row.source_url;
      return { name: str(row.payload, "name") ?? "Visitor center", description: str(row.payload, "description"), url: url ? url.replace(/^http:/, "https:") : null };
    });

  const nightly: number[] = [];
  const nightlyDates: string[] = [];
  for (const row of facts.filter((f) => f.kind === "campground")) {
    const list = (row.payload as { fees?: unknown } | null)?.fees;
    for (const fee of Array.isArray(list) ? list : []) {
      const cost = Number(str(fee, "cost"));
      if (/^nightly fee$/i.test(str(fee, "title") ?? "") && Number.isFinite(cost) && cost > 0) { nightly.push(cost); nightlyDates.push(row.retrieved_on); }
    }
  }
  const campgroundNightly: OfficialNightlyRange | null = nightly.length
    ? { min: Math.min(...nightly), max: Math.max(...nightly), retrievedOn: nightlyDates.sort()[0] ?? "" }
    : null;

  const mediaItems: OfficialMediaItem[] = (media ?? [])
    .filter((m): m is { url: string; credit: string | null; caption: string | null; alt: string | null } => !!m.url)
    .map((m) => ({ url: m.url, credit: m.credit, caption: m.caption, alt: m.alt }));
  if (mediaItems.length) {
    const parkRow = facts.find((f) => f.kind === "park");
    if (parkRow) dates.push(parkRow.retrieved_on);
  }

  // Keep going even with nothing to display when there is a disagreement to report (never dropped silently).
  if (!fees && !campgrounds.length && !visitorCenters.length && !mediaItems.length && !disagreements.length) return null;

  return {
    fees,
    campgrounds,
    visitorCenters,
    media: mediaItems,
    campgroundNightly,
    sourceName: source?.name ?? "National Park Service",
    attribution: source?.attribution ?? "National Park Service",
    retrievedOn: dates.sort()[0] ?? new Date().toISOString().slice(0, 10),
    disagreements,
  };
}
