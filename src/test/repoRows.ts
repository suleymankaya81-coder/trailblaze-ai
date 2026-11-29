// Test-only: stored destination facts reconstructed from repository files (no database, no network).
// Fields the repo does not hold (most US airport/permit data) stay null, so those families are simply absent.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { HubRow } from "@/lib/seo/hubEntries";

const ROOT = process.cwd();
const CP = join(ROOT, "scripts/content-pipeline");
const read = (p: string) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; } };

export const GEO: Record<string, string> = read(join(ROOT, "src/data/destination-geo.json"));
const ROUTES: Record<string, [number, number][]> = read(join(ROOT, "src/data/routes.json"));
const ROUTE_END: Record<string, [number, number]> = Object.fromEntries(Object.entries(ROUTES).map(([s, pts]) => [s, pts[pts.length - 1]]));
const REVIEWED_ACCESS: Record<string, string> = read(join(ROOT, "src/data/destination-access.json"));

/** Catalog access words → stored access_type (boats/islands are reached by ferry). */
const ACCESS_MAP: Record<string, string> = { boat: "ferry", island: "ferry", boat_or_island: "ferry", ferry: "ferry", "fly-in": "fly-in", fly_in: "fly-in" };

export type RepoRow = HubRow & { region_slug: string; destination_type: string | null; tagline: string | null; lat: number | null; lng: number | null };

let cached: RepoRow[] | null = null;
export function repoRows(): RepoRow[] {
  if (cached) return cached;
  const names: Record<string, string> = {}, access: Record<string, string> = {};
  const walkCatalogs = (dir: string) => { for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) { if (!/cache|completion|batches|source-packets|multiday|evidence|combined-content/.test(f.name)) walkCatalogs(p); }
    else if (/(^|-)catalog\.json$/.test(f.name)) for (const r of read(p) ?? []) if (r?.slug) { names[r.slug] ??= r.name; if (r.access) access[r.slug] ??= r.access; }
  } };
  walkCatalogs(CP);
  const facts: Record<string, Partial<RepoRow>> = {};
  const dirs = readdirSync(CP).map((d) => join(CP, d, "completion")).filter((d) => existsSync(d)).concat([join(CP, "fr-pt-gr-completion"), join(CP, "combined-content")]);
  for (const d of dirs) for (const f of readdirSync(d)) {
    if (!f.endsWith(".json")) continue;
    const j = read(join(d, f));
    if (!j || typeof j !== "object") continue;
    const slug: string = j.slug ?? f.slice(0, -5);
    if (!GEO[slug] || facts[slug]?.nearest_airport_code) continue;
    const b = j.bundle ?? {}, s = { ...(j.payload ?? {}), ...(b.summary ?? {}) }, t = b.travel ?? {};
    facts[slug] = {
      ...facts[slug],
      nearest_airport_code: j.airport?.code ?? s.nearest_airport_code ?? facts[slug]?.nearest_airport_code ?? null,
      nearest_airport_name: j.airport?.name ?? s.nearest_airport_name ?? facts[slug]?.nearest_airport_name ?? null,
      drive_minutes: j.route?.minutes ?? s.drive_minutes ?? facts[slug]?.drive_minutes ?? null,
      drive_miles: j.route?.miles ?? s.drive_miles ?? facts[slug]?.drive_miles ?? null,
      permit_level: s.permit_level ?? facts[slug]?.permit_level ?? null,
      permit_note: t.reservation ?? facts[slug]?.permit_note ?? null,
      permit_headline: t.headline ?? facts[slug]?.permit_headline ?? null,
      camping_score: s.camping_score ?? facts[slug]?.camping_score ?? null,
      best_season: s.best_season ?? facts[slug]?.best_season ?? null,
      tagline: s.tagline ?? facts[slug]?.tagline ?? null,
      access_type: s.access_type ?? facts[slug]?.access_type ?? null,
    };
  }
  cached = Object.entries(GEO).map(([slug, g]) => {
    const [cc, region] = g.split("/");
    const f = facts[slug] ?? {};
    return {
      slug, name: names[slug] ?? slug, state: region, region_slug: region, country_code: cc, hero_image: `https://wildparkroutes.com/images/${slug}.jpg`,
      destination_type: null,
      nearest_airport_code: f.nearest_airport_code ?? null, nearest_airport_name: f.nearest_airport_name ?? null,
      drive_minutes: f.drive_minutes ?? null, drive_miles: f.drive_miles ?? null,
      permit_level: (f.permit_level as RepoRow["permit_level"]) ?? null, permit_note: f.permit_note ?? null, permit_headline: f.permit_headline ?? null,
      camping_score: f.camping_score ?? null, best_season: f.best_season ?? null, tagline: f.tagline ?? null,
      lat: ROUTE_END[slug]?.[1] ?? null, lng: ROUTE_END[slug]?.[0] ?? null,
      // Reviewed list first, then the stored column (bundles/exports), then the catalog access word.
      access_type: REVIEWED_ACCESS[slug] ?? f.access_type ?? ACCESS_MAP[access[slug] ?? ""] ?? "road",
    };
  });
  return cached;
}

/** Indexable guide paths from the saved live sitemaps are not in the repo; US guides come from a stored list. */
const COVERAGE: Record<"de" | "fr", { only?: string[]; except?: string[] }> = read(join(ROOT, "src/data/translated-places.json"));
const expandCoverage = (c: { only?: string[]; except?: string[] }) => c.only ?? Object.keys(GEO).filter((s) => !(c.except ?? []).includes(s));
export const TRANSLATED: { de: string[]; fr: string[] } = { de: expandCoverage(COVERAGE.de), fr: expandCoverage(COVERAGE.fr) };
