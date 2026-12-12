/**
 * airport-guide-1: "which airport to fly into for each US national park" -- src/data/airport-park.json
 * (built once by scripts/airport-park/build_airport_park.py from data already in the repo: park location
 * from the place's own stored coordinate, airport location/scheduled-service from the OurAirports
 * scheduled-service table used elsewhere by airports.server.ts; see scripts/audits/airport-guide-1/report.md
 * for the STEP 1 audit of what the repo does and doesn't have).
 * The drive figure is a disclosed estimate band (never a stored real drive time -- the repo has none for
 * US parks), rounded to the nearest 30 minutes, never claiming 0 minutes; a long-haul pair (>300 km
 * great-circle) is flagged so the page shows an open-ended phrase instead of a tight band. This module is
 * browser-safe: types and the pure row builder; the raw file is read only by airportPark.server.ts.
 */
import { FEATURED_PARKS } from "@/lib/seo/nationalParkPlanner";

export type AirportStop = {
  iata: string;
  name: string;
  distanceKm: number;
  driveBandMinutes: [number, number];
  longHaul: boolean;
  basis: string;
  estimate: true;
};

export type AirportParkFileRow = {
  nps_code: string;
  slugs: string[];
  airports: {
    iata: string;
    name: string;
    distance_km: number;
    drive_band_minutes: [number, number];
    long_haul: boolean;
    basis: string;
    estimate: true;
  }[];
};

export type NeedsDataRow = { nps_code: string; slugs: string[]; missing: string };

export type AirportParkFile = { generated: string; method: string; parks: AirportParkFileRow[]; needs_data: NeedsDataRow[] };

export type AirportParkPlace = { slug: string; name: string | null; fallbackLabel: string };

export type AirportParkRow = {
  npsCode: string;
  places: AirportParkPlace[];
  airports: AirportStop[];
  /** True when this park is one of the curated FEATURED_PARKS (national-park-trip-planner), same name rule resolveFeatured() uses. */
  plannerLinkable: boolean;
};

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
 */
export function buildAirportParkRows(names: Record<string, string>, file: AirportParkFile): AirportParkRow[] {
  const rows = file.parks.map((p) => {
    const places: AirportParkPlace[] = p.slugs.map((slug) => ({ slug, name: names[slug] ?? null, fallbackLabel: fallbackLabel(slug) }));
    const primaryName = places[0].name ?? places[0].fallbackLabel;
    return {
      npsCode: p.nps_code,
      places,
      airports: p.airports.map((a) => ({
        iata: a.iata,
        name: a.name,
        distanceKm: a.distance_km,
        driveBandMinutes: a.drive_band_minutes,
        longHaul: a.long_haul,
        basis: a.basis,
        estimate: true as const,
      })),
      plannerLinkable: isPlannerFeatured(primaryName),
    };
  });
  rows.sort((a, b) => (a.places[0].name ?? a.places[0].fallbackLabel).localeCompare(b.places[0].name ?? b.places[0].fallbackLabel));
  return rows;
}
