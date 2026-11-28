// Test-only "world": repo rows + the stored DB state proven by the live family sitemaps (2026-11-27), and a
// PostgREST-like fake fetch over it. Shared by the link-graph and SEO-invariant suites.
import { parseFlyDriveCandidates } from "@/lib/seo/flyDrive";
import { GUIDES } from "@/lib/routes/paths";
import { repoRows, TRANSLATED, type RepoRow } from "./repoRows";
import guideFixture from "./fixtures/indexable-guides.json";
import live from "./fixtures/live-family-pages.json";

export const NON_ROAD_EVIDENCE = new Set(["jomfruland-national-park", "ramsey-island", "orkney-islands", "vallisaari", "oro", "st-kilda", "navagio-beach", "berlengas",
  "isle-of-wight-national-landscape", "scandola-nature-reserve", "outer-hebrides", "gotska-sandon-national-park", "surtsey", "isle-of-mull"]);

/** Only fields missing from the repo are filled; repo facts win. Taglines: live place pages all carry one. */
function withLiveEvidence(base: RepoRow[]): RepoRow[] {
  const by = new Map(base.map((r) => [r.slug, { ...r }]));
  for (const slug of live["fly-and-drive"]) {
    const c = parseFlyDriveCandidates(slug).find((x) => by.has(x.destinationSlug));
    const r = c && by.get(c.destinationSlug);
    if (!r || r.nearest_airport_code) continue;
    const city = slug.slice(0, slug.length - c!.destinationSlug.length - 5).replace(/-/g, " ");
    Object.assign(r, { nearest_airport_code: c!.iata.toUpperCase(), nearest_airport_name: `Airport (${city})`, drive_minutes: r.drive_minutes ?? 60 });
  }
  for (const slug of live["rv-camping"]) { const r = by.get(slug); if (r) r.camping_score = Math.max(r.camping_score ?? 0, 8); }
  for (const slug of live["no-reservation"]) {
    const r = by.get(slug);
    if (!r) continue;
    if (r.permit_level !== "high" && r.permit_level !== "moderate") r.permit_level = "moderate";
    r.permit_note ||= `Stored reviewed reservation note for ${r.name} (test fixture).`;
  }
  for (const r of by.values()) r.tagline ||= `Stored tagline for ${r.name} (test fixture).`;
  return [...by.values()];
}

export const WORLD_ROWS: RepoRow[] = withLiveEvidence(repoRows()).map((r) => (NON_ROAD_EVIDENCE.has(r.slug) ? { ...r, access_type: "ferry" } : r));
export const GUIDE_PATHS = (guideFixture as { paths: string[] }).paths;
export const GUIDES_BY_SLUG = new Map<string, { path: string; pageType: string }[]>();
for (const p of GUIDE_PATHS) {
  const parts = p.split("/"), g = GUIDES.find((x) => x.segment === parts[5])!;
  GUIDES_BY_SLUG.set(parts[4], [...(GUIDES_BY_SLUG.get(parts[4]) ?? []), { path: `/${parts[4]}-${g.legacySuffix}`, pageType: g.pageType }]);
}

export function fakeFetch(input: string): Response {
  const url = new URL(input);
  const q = decodeURIComponent(url.pathname + url.search);
  const offset = Number(url.searchParams.get("offset") ?? 0), limit = Number(url.searchParams.get("limit") ?? 1000);
  let data: unknown[] = [];
  if (q.includes("/destinations?")) data = WORLD_ROWS.map((r) => ({ ...r, updated_at: "2026-11-01T00:00:00Z", gallery: null }));
  else if (q.includes("/content_translations?")) {
    const loc = q.match(/locale=eq\.(de|fr)/)?.[1] as "de" | "fr";
    data = (TRANSLATED[loc] ?? []).map((s) => ({ entity_id: s, updated_at: "2026-11-02T00:00:00Z" }));
  } else if (q.includes("/seo_landing_pages?")) {
    const suffix = q.match(/path=like\.\*-([a-z-]+)/)?.[1];
    data = [...GUIDES_BY_SLUG.values()].flat().filter((g) => g.path.endsWith(`-${suffix}`)).map((g) => ({ path: g.path, updated_at: "2026-10-01T00:00:00Z", cover_image: null, destinations: { hero_image: null } }));
  }
  return new Response(JSON.stringify(data.slice(offset, offset + limit)), { status: 200 });
}
