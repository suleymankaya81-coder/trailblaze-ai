/**
 * airport-guide-3: "which airport to fly into for each US national park" -- src/data/airport-park.json
 * (built once by scripts/airport-park/build_airport_park.py, mostly from a one-off Supabase export of
 * public.destinations committed as destinations-drive-export-2026-12-13.csv; source "site_database".
 * A handful of slugs instead use this task's own typical-drive-time estimate, source
 * "editorial_estimate_2026-12-13"; see scripts/audits/airport-guide-1/report.md for which and why).
 * Four place-page-only rows use "nps_directions_2026-12-16": official airport, miles, endpoint and source;
 * when NPS states no time, minutes is null and no estimate band is produced.
 * destinations has no column recording how a DB drive_minutes value was produced, so a "site_database"
 * row is site data of unknown provenance, not a verified fact -- every table row still carries the
 * "estimate" label and the page's footnote on typical drive times.
 * The display band (-15%/+25%, rounded to the nearest 30 minutes, never below 30) and the long-haul
 * "more than N hours" phrasing are computed here, from the single stored `minutes` value, so the formula
 * lives in one place. This module is browser-safe: types, the band formula and the pure row builder; the
 * raw file is read only by airportPark.server.ts.
 */
import { FEATURED_PARKS } from "@/lib/seo/nationalParkPlanner";

export type DriveSource = "site_database" | "editorial_estimate_2026-12-13" | "nps_directions_2026-12-16";

export type AirportParkFileRow = {
  slug: string;
  airport: {
    iata: string;
    name: string;
    /** Null when the official NPS page gives road miles but no drive time; never substitute an estimate. */
    minutes: number | null;
    source: DriveSource;
    /** Plausibility-guard data only; official page-only rows display distance_miles instead. */
    distance_km: number | null;
    distance_miles?: number | null;
    source_url?: string | null;
    retrieved_on?: string | null;
  };
  /** For page-only rows, the exact NPS endpoint (visitor center, park or named highway exit). */
  note?: string | null;
};

export type AirportParkTableFileRow = AirportParkFileRow & { airport: AirportParkFileRow["airport"] & { minutes: number } };
export type ExcludedRow = { slug: string; reason: string };
export type NeedsReviewRow = { slug: string; reason: string };

export type AirportParkFile = {
  generated: string;
  method: string;
  parks: AirportParkTableFileRow[];
  excluded: ExcludedRow[];
  needs_review: NeedsReviewRow[];
  /** Place-page-only rows, currently the four NPS-verified corrections of 2026-12-16. They never render in
   *  /airport-to-park (which reads `parks` alone); a null minutes value renders official miles, not a band. */
  page_only?: AirportParkFileRow[];
};

export type AirportStop = {
  iata: string;
  name: string;
  minutes: number;
  source: DriveSource;
  driveBandMinutes: [number, number];
  longHaul: boolean;
};

export type AirportParkPlace = { slug: string; name: string | null; fallbackLabel: string };

export type AirportParkRow = {
  slug: string;
  place: AirportParkPlace;
  airport: AirportStop;
  note: string | null;
  /** True when this park is one of the curated FEATURED_PARKS (national-park-trip-planner), same name rule resolveFeatured() uses. */
  plannerLinkable: boolean;
};

const LOW_PCT = 0.15;
const HIGH_PCT = 0.25;
const BAND_STEP_MIN = 30;
/** Past this many minutes, the page shows an open-ended "more than N hours" phrase instead of a tight band. */
const LONG_HAUL_MINUTES = 300;

function roundStep(minutes: number, step: number = BAND_STEP_MIN): number {
  return Math.max(step, Math.round(minutes / step) * step);
}

/** The -15%/+25%/30-minute-rounding band around a single real or editorial minutes value. */
export function driveBand(minutes: number): { driveBandMinutes: [number, number]; longHaul: boolean } {
  const low = roundStep(minutes * (1 - LOW_PCT));
  let high = roundStep(minutes * (1 + HIGH_PCT));
  if (high <= low) high += BAND_STEP_MIN;
  return { driveBandMinutes: [low, high], longHaul: minutes > LONG_HAUL_MINUTES };
}

/** minutes is always a multiple of 30 (see driveBand() above): "1½", "2", "½" ... */
function hourLabel(minutes: number): string {
  const whole = Math.floor(minutes / 60);
  const half = minutes % 60 === 30;
  if (whole === 0) return "½";
  return half ? `${whole}½` : `${String(whole)}`;
}

/**
 * pilot-wave-1: the same band-to-text formatting AirportParkTable.tsx uses, reused by the destination
 * page's generated FAQ so the two surfaces never disagree on how a drive estimate reads. French added
 * for pilot-wave-1-fix (AirportParkTable itself has no /fr route, so it keeps passing only "en"/"de").
 */
export function formatDriveBand(a: { driveBandMinutes: [number, number]; longHaul: boolean }, locale: "en" | "de" | "fr" = "en"): string {
  const [low, high] = a.driveBandMinutes;
  const unit = locale === "de" ? "Std." : "h";
  if (a.longHaul) {
    const hours = Math.max(1, Math.floor(low / 60));
    if (locale === "de") return `mehr als ${hours} Stunden`;
    if (locale === "fr") return `plus de ${hours} heures`;
    return `more than ${hours} hours`;
  }
  return `${hourLabel(low)}–${hourLabel(high)} ${unit}`;
}

/** "kings-canyon-national-park" -> "Kings Canyon National Park" (only shown when a slug has no published page). */
export function fallbackLabel(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Same name rule resolveFeatured() uses (nationalParkPlanner.ts): exact stored name, or "<name> National Park". */
function isPlannerFeatured(name: string): boolean {
  return FEATURED_PARKS.some((f) => f.country === "us" && (name === f.name || name === `${f.name} National Park`));
}

/**
 * `names`: slug -> published destination name, for every slug that currently has a published page (so an
 * unpublished park's name is never linked, only shown as plain text). `file`: the raw airport-park.json.
 * One row per slug (kings-canyon-national-park and sequoia-national-park stay two separate rows, each with
 * its own airport/minutes -- they are not merged).
 */
export function buildAirportParkRows(names: Record<string, string>, file: AirportParkFile): AirportParkRow[] {
  const rows = file.parks.map((p) => {
    const place: AirportParkPlace = { slug: p.slug, name: names[p.slug] ?? null, fallbackLabel: fallbackLabel(p.slug) };
    const displayName = place.name ?? place.fallbackLabel;
    return {
      slug: p.slug,
      place,
      airport: { iata: p.airport.iata, name: p.airport.name, minutes: p.airport.minutes, source: p.airport.source, ...driveBand(p.airport.minutes) },
      note: p.note ?? null,
      plannerLinkable: isPlannerFeatured(displayName),
    };
  });
  rows.sort((a, b) => (a.place.name ?? a.place.fallbackLabel).localeCompare(b.place.name ?? b.place.fallbackLabel));
  return rows;
}
