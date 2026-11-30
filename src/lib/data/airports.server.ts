// Server-only: scheduled-service flags from OurAirports (src/data/airports-scheduled.json, built by
// scripts/airports/build_scheduled_airports.py). Pages receive only their own computed result, never the table.
import table from "@/data/airports-scheduled.json";

type Row = [string, string, number, number, number];
const ROWS = (table as unknown as { airports: Row[] }).airports;
const BY_CODE = new Map(ROWS.map((r) => [r[0], r]));
export const AIRPORTS_RETRIEVED = (table as { retrieved: string }).retrieved;

/** true/false when OurAirports knows the code, null when it does not (never guessed). */
export function hasScheduledService(code: string | null | undefined): boolean | null {
  if (!code) return null;
  const r = BY_CODE.get(code.toUpperCase());
  return r ? r[4] === 1 : null;
}

const km = (a: [number, number], b: [number, number]) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

export type ScheduledAlternative = { code: string; name: string; km: number };
export type ArrivalService = { code: string; scheduled: boolean | null; alternatives: ScheduledAlternative[]; retrieved: string };

/**
 * The stored nearest airport stays as it is; only when it has no scheduled service, the nearest two airports that
 * do (within 400 km of the place, straight-line distance — there is no stored drive time for them).
 */
export function arrivalService(code: string | null | undefined, lat: number | null | undefined, lng: number | null | undefined): ArrivalService | null {
  if (!code) return null;
  const scheduled = hasScheduledService(code);
  if (scheduled !== false || lat == null || lng == null) return { code, scheduled, alternatives: [], retrieved: AIRPORTS_RETRIEVED };
  const alternatives = ROWS.filter((r) => r[4] === 1 && r[0] !== code.toUpperCase())
    .map((r) => ({ code: r[0], name: r[1], km: Math.round(km([lat, lng], [r[2], r[3]])) }))
    .filter((a) => a.km <= 400)
    .sort((a, b) => a.km - b.km || a.code.localeCompare(b.code))
    .slice(0, 2);
  return { code, scheduled, alternatives, retrieved: AIRPORTS_RETRIEVED };
}
