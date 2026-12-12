// Whole-site SEO invariants, built from repo data for every page family and locale: head (title, description,
// robots, canonical, hreflang), JSON-LD and sitemap membership. Set SEO_INVARIANTS_OUT=<file> to write the
// per-family violation counts (used for the before/after table in scripts/audits/seo-structure-3/report.md).
import { createElement } from "react";
import { writeFileSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/" } }),
  Link: ({ to, children }: { to: string; children: unknown }) => createElement("a", { href: String(to) }, children as never),
}));

import { Route as PlaceEn } from "@/routes/destinations.$slug.$region.$place.index";
import { Route as PlaceDe } from "@/routes/de.destinations.$slug.$region.$place.index";
import { Route as PlaceFr } from "@/routes/fr.destinations.$slug.$region.$place.index";
import { Route as FlyEn } from "@/routes/fly-and-drive.$slug";
import { Route as FlyDe } from "@/routes/de.fly-and-drive.$slug";
import { Route as RvEn } from "@/routes/rv-camping.$slug";
import { Route as RvDe } from "@/routes/de.rv-camping.$slug";
import { Route as NrEn } from "@/routes/no-reservation.$slug";
import { Route as NrDe } from "@/routes/de.no-reservation.$slug";
import { Route as CorEn } from "@/routes/corridors.$slug";
import { Route as CorDe } from "@/routes/de.corridors.$slug";
import { Route as LoopEn } from "@/routes/road-trips.$slug";
import { Route as LoopDe } from "@/routes/de.road-trips.$slug";
import { Route as AirportEn } from "@/routes/airport-to-park";
import { Route as AirportDe } from "@/routes/de.airport-to-park";
import { buildAirportParkRows } from "@/lib/data/airportPark";
import airportParkRaw from "@/data/airport-park.json";
import { CHILDREN, buildChildSitemap } from "@/lib/seo/sitemap.server";
import { placeMetaDescription } from "@/lib/seo/placeMeta.server";
import { areaBestTimeFamily, flyDriveFamily, noReservationFamily, rvCampingFamily } from "@/lib/seo/families";
import { buildAreaView } from "@/lib/climate/areaBestTimeInput";
import { areaBestTimeHead } from "@/lib/seo/areaBestTimeSeo";
import bestTimeAreas from "@/data/best-time-areas.json";
import { flyDriveFaqs } from "@/lib/seo/flyDrive";
import { guideDestFromRow, LOOPS, loopFaqs, noReservationFaqs, rvFaqs, type LoopStop } from "@/lib/seo/guides";
import { CORRIDORS } from "@/lib/seo/corridors";
import { knownFactsOnly, knownHeadline } from "@/lib/seo/unknownFacts";
import { genuineSeason, STORED_UNKNOWN_FACT } from "@/lib/seo/season";
import { translateDest } from "@/lib/i18n/translateDest";
import { regionName } from "@/lib/seo/breadcrumbs";
import { destinationPath } from "@/lib/routes/paths";
import type { DestinationView } from "@/lib/data/destinations.functions";
import type { DestinationTranslation } from "@/lib/data/translations.functions";
import { TRANSLATED, type RepoRow } from "./repoRows";
import { WORLD_ROWS, fakeFetch } from "./fixtureWorld";
import { resolveUrl, setResolverRows } from "./resolveUrl";

const SITE = "https://wildparkroutes.com";
type Head = { meta?: Record<string, unknown>[]; links?: Record<string, unknown>[]; scripts?: Record<string, unknown>[] };
type Page = { family: string; locale: string; url: string; head: Head };

function view(r: RepoRow): DestinationView {
  const g = guideDestFromRow(r);
  return {
    metaDescription: placeMetaDescription(r.slug),
    id: r.slug, slug: r.slug, name: r.name, region: regionName(r.region_slug), state: r.region_slug, countryCode: r.country_code ?? "us",
    tagline: r.tagline ?? "", heroImage: r.hero_image ?? "", gallery: [], photoCredit: null, bestSeason: genuineSeason(r.best_season), tripDurationDays: null,
    recommendedDuration: null, airportCode: g.airportCode, airportName: g.airportName, driveMinutes: g.driveMinutes, driveMiles: r.drive_miles,
    airportLat: null, airportLng: null, lat: r.lat, lng: r.lng, accessType: r.access_type ?? "road", permitLevel: g.permitLevel,
    permitNote: knownFactsOnly(r.permit_note), hasStoredPermitNote: !!r.permit_note?.trim(), permitHeadline: knownHeadline(r.permit_headline), permitSourceUrl: null,
    campingScore: r.camping_score, scenicScore: null, avgDailyBudget: null, travelPlan: null, similar: [], stays: [], rentals: [], activities: [], gear: [], services: [],
    route: null, climate: null, dayRoutePoints: null, cardPhotos: null, destinationType: r.destination_type,
  } as unknown as DestinationView;
}
const stop = (r: RepoRow): LoopStop => ({ slug: r.slug, name: r.name, lat: r.lat ?? 0, lng: r.lng ?? 0, heroImage: r.hero_image ?? "", tripDurationDays: "2 days", bestSeason: genuineSeason(r.best_season), region: regionName(r.region_slug), permitLevel: r.permit_level, permitHeadline: null, airportCode: r.nearest_airport_code, airportName: r.nearest_airport_name });

const rows = WORLD_ROWS;
const bySlug = new Map(rows.map((r) => [r.slug, r]));
const pages: Page[] = [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const head = (route: any, loaderData: unknown, params: Record<string, string> = {}): Head => route.options.head({ loaderData, params });
const add = (family: string, locale: string, url: string, h: Head) => pages.push({ family, locale, url, head: h });
const locales = (slug: string) => (["de", "fr"] as const).filter((l) => TRANSLATED[l].includes(slug));
const sitemap = new Set<string>();

beforeAll(async () => {
  setResolverRows(rows);
  // Place pages: every place (en); de/fr for the stored translation sample (real translated fields).
  for (const r of rows) add("place", "en", `${SITE}${destinationPath(r.slug)}`, head(PlaceEn, { dest: view(r), landingLinks: [], locales: locales(r.slug) }));
  const sample = JSON.parse(readFileSync("scripts/audits/translations-2026-11/sample.json", "utf8")).rows as { locale: "de" | "fr"; slug: string; fields: DestinationTranslation }[];
  // German fields stored for the translated Italian places (offline display translations, dach/german-page-cache).
  const deSeen = new Set(sample.filter((t) => t.locale === "de").map((t) => t.slug));
  for (const slug of TRANSLATED.de) {
    if (deSeen.has(slug)) continue;
    try { sample.push({ locale: "de", slug, fields: JSON.parse(readFileSync(`scripts/content-pipeline/dach/german-page-cache/${slug}.json`, "utf8")) }); } catch { /* not cached */ }
  }
  for (const t of sample) {
    const r = bySlug.get(t.slug);
    if (!r || !TRANSLATED[t.locale].includes(t.slug)) continue;
    const dest = translateDest(view(r), t.fields);
    add("place", t.locale, `${SITE}${destinationPath(r.slug, t.locale)}`, head(t.locale === "de" ? PlaceDe : PlaceFr, { dest, tr: t.fields, landingLinks: [], locales: locales(r.slug) }));
  }
  // Guide families (en + de) for every eligible place.
  for (const r of rows) {
    const d = view(r), g = guideDestFromRow(r);
    const fly = flyDriveFamily({ ...g, driveMiles: r.drive_miles });
    if (fly.exists) {
      const data = { dest: d, faqs: flyDriveFaqs(d), url: `${SITE}${fly.path}`, siblings: [], landingLinks: [], driveMinutes: d.driveMinutes };
      add("fly-and-drive", "en", `${SITE}${fly.path}`, head(FlyEn, data));
      add("fly-and-drive", "de", `${SITE}/de${fly.path}`, head(FlyDe, data));
    }
    const rv = rvCampingFamily(g);
    if (rv.exists) {
      const data = { dest: d, faqs: rvFaqs(d), url: `${SITE}${rv.path}`, landingLinks: [] };
      add("rv-camping", "en", `${SITE}${rv.path}`, head(RvEn, data));
      add("rv-camping", "de", `${SITE}/de${rv.path}`, head(RvDe, data));
    }
    const nr = noReservationFamily(g);
    if (nr.exists) {
      const data = { dest: d, faqs: noReservationFaqs(d), url: `${SITE}${nr.path}`, robots: nr.robots, landingLinks: [], alts: [] };
      add("no-reservation", "en", `${SITE}${nr.path}`, head(NrEn, data));
      add("no-reservation", "de", `${SITE}/de${nr.path}`, head(NrDe, data));
    }
  }
  for (const c of CORRIDORS) {
    const stops = c.stops.map((s) => bySlug.get(s)).filter((x): x is RepoRow => !!x).map(stop);
    const data = { corridor: c, stops, url: `${SITE}/corridors/${c.slug}` };
    add("corridors", "en", data.url, head(CorEn, data));
    add("corridors", "de", `${SITE}/de/corridors/${c.slug}`, head(CorDe, data));
  }
  for (const l of LOOPS) {
    const stops = l.stops.map((s) => bySlug.get(s)).filter((x): x is RepoRow => !!x).map(stop);
    const data = { loop: l, stops, faqs: loopFaqs(l, stops), url: `${SITE}/road-trips/${l.slug}` };
    add("road-trips", "en", data.url, head(LoopEn, data));
    add("road-trips", "de", `${SITE}/de/road-trips/${l.slug}`, head(LoopDe, data));
  }
  // Country/region climate-average pages (en/de/fr), assembled like the server function.
  const climate = JSON.parse(readFileSync("src/data/climate.json", "utf8"));
  const geo = JSON.parse(readFileSync("src/data/destination-geo.json", "utf8"));
  const dests = rows.map((r) => ({ slug: r.slug, name: r.name, scenicScore: null, heroImage: r.hero_image ?? "" }));
  const areas = [...bestTimeAreas.countries.map((c) => [c, null] as const), ...bestTimeAreas.regions.map((g) => [g.split("/")[0], g.split("/")[1]] as const)];
  for (const [country, region] of areas) for (const l of ["en", "de", "fr"] as const) {
    const f = areaBestTimeFamily({ country, region }, l);
    if (!f.exists) continue;
    const view = buildAreaView(geo, climate, country, region, l, {}, dests)!;
    add("best-time", l, `${SITE}${f.path}`, areaBestTimeHead(view, l));
  }
  // airport-guide-1: the static /airport-to-park hub, EN + DE (one page pair, same row set).
  {
    const names: Record<string, string> = {};
    for (const r of rows) names[r.slug] = r.name;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const apRows = buildAirportParkRows(names, airportParkRaw as any);
    add("airport-to-park", "en", `${SITE}/airport-to-park`, head(AirportEn, { rows: apRows }));
    add("airport-to-park", "de", `${SITE}/de/airport-to-park`, head(AirportDe, { rows: apRows }));
  }
  vi.stubEnv("SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", vi.fn(async (u: string) => fakeFetch(u)));
  for (const child of CHILDREN) for (const m of (await (await buildChildSitemap(child))!.text()).matchAll(/<loc>([^<]+)<\/loc>/g)) sitemap.add(m[1]);
}, 180_000);

// ---- rules --------------------------------------------------------------------------------------------
const LEAK = /minialife|No verified|not established|Check official|\bundefined\b|\bnull\b|\bNaN\b/;
type V = { family: string; locale: string; url: string; rule: string; detail: string };
const violations: V[] = [];
const v = (p: Page, rule: string, detail = "") => violations.push({ family: p.family, locale: p.locale, url: p.url, rule, detail: detail.slice(0, 140) });
const metaOf = (h: Head, k: string) => (h.meta ?? []).find((m) => m.name === k || m.property === k)?.content as string | undefined;
const titleOf = (h: Head) => (h.meta ?? []).find((m) => typeof m.title === "string")?.title as string | undefined;
const ldOf = (h: Head): unknown[] => [
  ...(h.scripts ?? []).filter((s) => s.type === "application/ld+json").map((s) => { try { return JSON.parse(String(s.children)); } catch { return { __invalid: true }; } }),
  ...(h.meta ?? []).filter((m) => "script:ld+json" in m).map((m) => m["script:ld+json"]),
];
const strings = (x: unknown): string[] => typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === "object" ? Object.values(x).flatMap(strings) : [];
const nodes = (x: unknown): Record<string, unknown>[] => !x || typeof x !== "object" ? [] : Array.isArray(x) ? x.flatMap(nodes) : [x as Record<string, unknown>, ...Object.values(x).flatMap(nodes)];
const TYPES = new Set(["TouristDestination", "TouristTrip", "WebPage", "BreadcrumbList", "ListItem", "FAQPage", "Question", "Answer", "Article", "ItemList", "Airport", "Organization", "Place", "GeoCoordinates", "ImageObject", "Person", "WebSite", "TouristAttraction", "Thing", "City", "PostalAddress", "Country", "State", "AdministrativeArea"]);

function check() {
  violations.length = 0;
  const byFam = new Map<string, Map<string, Page[]>>();
  for (const p of pages) {
    const h = p.head, title = titleOf(h) ?? "", desc = metaOf(h, "description") ?? "", robots = metaOf(h, "robots") ?? "";
    const k = `${p.family}:${p.locale}`;
    if (!byFam.has(k)) byFam.set(k, new Map());
    const m = byFam.get(k)!; m.set(title, [...(m.get(title) ?? []), p]);
    if (!title) v(p, "title missing");
    else if (title.length > 60) v(p, "title > 60 chars", title);
    if (desc.length < 70 || desc.length > 160) v(p, "description not 70–160 chars", `${desc.length}: ${desc}`);
    const canonical = (h.links ?? []).find((l) => l.rel === "canonical")?.href as string | undefined;
    if (canonical !== p.url) v(p, "canonical is not the page URL", String(canonical));
    else if (resolveUrl(canonical).status !== 200) v(p, "canonical does not resolve to 200", canonical);
    const alts = (h.links ?? []).filter((l) => l.rel === "alternate");
    if (alts.length) {
      if (!alts.some((a) => a.hrefLang === "x-default")) v(p, "hreflang without x-default");
      if (!alts.some((a) => a.href === p.url)) v(p, "hreflang cluster does not include the page itself");
      for (const a of alts) if (resolveUrl(String(a.href)).status !== 200) v(p, "hreflang target does not resolve to 200", String(a.href));
    }
    const noindex = /noindex/.test(robots);
    if (noindex && sitemap.has(p.url)) v(p, "noindex page listed in the sitemap");
    for (const s of [title, desc]) if (LEAK.test(s) || STORED_UNKNOWN_FACT.test(s)) v(p, "leaked phrase in title/description", s);
    for (const ld of ldOf(h)) {
      if ((ld as { __invalid?: boolean }).__invalid) { v(p, "invalid JSON-LD"); continue; }
      for (const s of strings(ld)) if (LEAK.test(s) || STORED_UNKNOWN_FACT.test(s)) v(p, "leaked phrase in JSON-LD", s);
      for (const n of nodes(ld)) {
        const t = n["@type"];
        for (const tt of Array.isArray(t) ? t : t ? [t] : []) if (!TYPES.has(String(tt))) v(p, "unexpected JSON-LD type", String(tt));
        if (n["@type"] === "BreadcrumbList") for (const li of (n.itemListElement as Record<string, unknown>[] | undefined) ?? []) {
          const item = typeof li.item === "string" ? li.item : (li.item as { "@id"?: string } | undefined)?.["@id"];
          if (item && resolveUrl(item).status !== 200) v(p, "breadcrumb item does not resolve to 200", item);
        }
        if (n["@type"] === "FAQPage" && !((n.mainEntity as unknown[] | undefined)?.length)) v(p, "empty FAQPage");
      }
    }
  }
  for (const [k, m] of byFam) for (const [t, ps] of m) if (t && ps.length > 1) for (const p of ps) v(p, "duplicate title within family", `${k} ×${ps.length}: ${t}`);
  // Localized pages must not reuse the English title or description of the same page.
  const enBy = new Map(pages.filter((p) => p.locale === "en").map((p) => [`${p.family}:${p.url.replace(SITE, "")}`, p]));
  for (const p of pages.filter((x) => x.locale !== "en")) {
    const e = enBy.get(`${p.family}:${p.url.replace(SITE, "").replace(/^\/(de|fr)/, "")}`);
    if (!e) continue;
    if (titleOf(e.head) === titleOf(p.head)) v(p, "title identical to the English page", titleOf(p.head) ?? "");
    if (metaOf(e.head, "description") === metaOf(p.head, "description")) v(p, "description identical to the English page", metaOf(p.head, "description") ?? "");
  }
  // Reciprocal hreflang among the pages built here.
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  for (const p of pages) for (const a of (p.head.links ?? []).filter((l) => l.rel === "alternate" && l.hrefLang !== "x-default")) {
    const other = byUrl.get(String(a.href));
    if (other && !(other.head.links ?? []).some((l) => l.rel === "alternate" && l.href === p.url)) v(p, "hreflang not reciprocal", String(a.href));
  }
  // Sitemap URLs must be indexable pages.
  for (const u of sitemap) { const r = resolveUrl(u); if (r.status !== 200 || r.indexable === false) violations.push({ family: "sitemap", locale: "", url: u, rule: "sitemap URL not 200 + indexable", detail: `${r.status}` }); }
  return violations;
}

afterAll(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("SEO invariants (all page families, en/de/fr, repo data)", () => {
  it("covers every family with enough pages", () => {
    const n = (f: string, l: string) => pages.filter((p) => p.family === f && p.locale === l).length;
    expect(n("place", "en")).toBe(rows.length);
    for (const f of ["fly-and-drive", "no-reservation"]) { expect(n(f, "en")).toBeGreaterThanOrEqual(300); expect(n(f, "de")).toBeGreaterThanOrEqual(300); }
    expect(n("rv-camping", "en")).toBeGreaterThanOrEqual(300);
    expect(n("place", "de")).toBeGreaterThanOrEqual(200); // every translated place with stored German fields in the repo
    expect(n("place", "fr")).toBeGreaterThanOrEqual(10); // French fields are stored only for the sample in the repo
    expect(n("corridors", "en")).toBe(CORRIDORS.length);
    expect(n("road-trips", "en")).toBe(LOOPS.length);
    expect(n("best-time", "en")).toBe(bestTimeAreas.countries.length + bestTimeAreas.regions.length);
    expect(n("best-time", "de")).toBeGreaterThan(70);
    expect(n("best-time", "fr")).toBeGreaterThan(70);
    expect(n("airport-to-park", "en")).toBe(1);
    expect(n("airport-to-park", "de")).toBe(1);
  });
  it("has zero violations", () => {
    const out = check();
    const counts: Record<string, Record<string, number>> = {};
    for (const x of out) { const k = `${x.family}${x.locale ? `:${x.locale}` : ""}`; counts[k] ??= {}; counts[k][x.rule] = (counts[k][x.rule] ?? 0) + 1; }
    const pagesPer: Record<string, number> = {};
    for (const p of pages) pagesPer[`${p.family}:${p.locale}`] = (pagesPer[`${p.family}:${p.locale}`] ?? 0) + 1;
    if (process.env.SEO_INVARIANTS_OUT) writeFileSync(process.env.SEO_INVARIANTS_OUT, JSON.stringify({ pages: pagesPer, sitemapUrls: sitemap.size, counts, examples: out.slice(0, 60) }, null, 1));
    expect(counts).toEqual({});
  }, 180_000);
});
