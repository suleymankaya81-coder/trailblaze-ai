// Repo-data link graph: every URL the code emits (sitemaps, hubs + A–Z lists, PlanDeeper, nearby places,
// breadcrumbs, JSON-LD) in en/de/fr must resolve to a 200 final canonical URL; sitemap URLs must also be
// indexable. The Search Console 404 URLs (2026-11-24 crawl) must not be emitted anywhere.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
  Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
    createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
}));

import { CHILDREN, buildChildSitemap } from "@/lib/seo/sitemap.server";
import { hubEntriesFromRows, type HubFamily } from "@/lib/seo/hubEntries";
import { GuideHub } from "@/components/guides/GuideHub";
import { PlanDeeper } from "@/components/guides/PlanDeeper";
import { NearbyPlaces } from "@/components/destination/NearbyPlaces";
import { guideDestFromRow, destGuideJsonLd } from "@/lib/seo/guides";
import { flyDriveFamily } from "@/lib/seo/families";
import { flyDriveJsonLd } from "@/lib/seo/flyDrive";
import { destinationCrumbs, placeGuideCrumbs } from "@/lib/seo/breadcrumbs";
import { GUIDES, destinationPath } from "@/lib/routes/paths";
import { nearbyPlaces } from "@/lib/data/nearby";
import { GEO, TRANSLATED, type RepoRow } from "./repoRows";
import { WORLD_ROWS, fakeFetch } from "./fixtureWorld";
import { isAsset, resolveUrl, setResolverRows } from "./resolveUrl";
import guideFixture from "./fixtures/indexable-guides.json";

// The 404s Search Console reported (crawled 2026-11-24): the fixtures given in the request. The live 404 shows the
// stored access for these places is non-road, so the rows below carry that stored state.
export const GSC_404 = [
  "/fly-and-drive/sandefjord-trf-jomfruland-national-park", "/fly-and-drive/cardiff-cwl-ramsey-island", "/fly-and-drive/kirkwall-koi-orkney-islands",
  "/fly-and-drive/helsinki-hel-vallisaari", "/fly-and-drive/turku-tku-oro", "/fly-and-drive/benbecula-beb-st-kilda", "/fly-and-drive/zakynthos-zth-navagio-beach",
  "/fly-and-drive/lisbon-lis-berlengas", "/fly-and-drive/southampton-sou-isle-of-wight-national-landscape", "/fly-and-drive/calvi-cly-scandola-nature-reserve",
  "/fly-and-drive/stornoway-syy-outer-hebrides", "/fly-and-drive/visby-vby-gotska-sandon-national-park", "/fly-and-drive/r-ros-rrs-femundsmarka-national-park",
  "/fly-and-drive/reykjavik-rkv-surtsey", "/rv-camping/isle-of-mull",
];


const SITE = "https://wildparkroutes.com";
const rows: RepoRow[] = WORLD_ROWS;
const guidePaths = (guideFixture as { paths: string[] }).paths;
const guidesBySlug = new Map<string, { path: string; pageType: string }[]>();
for (const p of guidePaths) {
  const parts = p.split("/"), seg = parts[5], g = GUIDES.find((x) => x.segment === seg)!;
  guidesBySlug.set(parts[4], [...(guidesBySlug.get(parts[4]) ?? []), { path: `/${parts[4]}-${g.legacySuffix}`, pageType: g.pageType }]);
}

const emitted = new Map<string, Set<string>>(); // url -> emitters
const emit = (url: string, from: string) => {
  if (!url) return;
  const u = url.startsWith(SITE) ? url.slice(SITE.length) || "/" : url;
  if (!u.startsWith("/") || u.startsWith("//") || isAsset(u)) return;
  (emitted.get(u) ?? emitted.set(u, new Set()).get(u)!).add(from);
};
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const sitemapUrls = new Set<string>();

beforeAll(async () => {
  setResolverRows(rows);
  vi.stubEnv("SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", vi.fn(async (u: string) => fakeFetch(u)));
  // 1. Every sitemap child (URLs and hreflang alternates).
  for (const child of CHILDREN) {
    const xml = await (await buildChildSitemap(child))!.text();
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) { emit(m[1], `sitemap:${child}`); sitemapUrls.add(m[1].slice(SITE.length) || "/"); }
    for (const m of xml.matchAll(/hreflang="[^"]+" href="([^"]+)"/g)) emit(m[1], `hreflang:${child}`);
  }
  // 2. Hub cards + A–Z lists (en and de).
  for (const fam of ["fly-and-drive", "no-reservation", "rv-camping"] as HubFamily[]) {
    const entries = hubEntriesFromRows(fam, rows);
    for (const loc of ["/", "/de"]) {
      PATHNAME = loc === "/" ? `/${fam}` : `/de/${fam}`;
      const html = renderToStaticMarkup(createElement(GuideHub, { family: fam, kicker: "k", title: "t", intro: "i", entries }));
      for (const h of hrefs(html)) emit(h, `hub:${fam}:${loc}`);
    }
  }
  // 3. PlanDeeper + nearby places + breadcrumbs + JSON-LD on every place (en) and every translated place (de/fr).
  const translated = { de: new Set(TRANSLATED.de), fr: new Set(TRANSLATED.fr) };
  for (const r of rows) {
    const dest = { ...guideDestFromRow(r), driveMiles: r.drive_miles, heroImage: r.hero_image ?? "", region: r.region_slug } as never;
    const landingLinks = (guidesBySlug.get(r.slug) ?? []).map((g) => ({ path: g.path, pageType: g.pageType }));
    const near = nearbyPlaces(r.slug).map(({ slug, km }) => ({ slug, name: slug, region: GEO[slug]?.split("/")[1] ?? "", heroImage: "", distanceKm: km }));
    for (const loc of ["en", "de", "fr"] as const) {
      if (loc !== "en" && !translated[loc].has(r.slug)) continue;
      PATHNAME = destinationPath(r.slug, loc);
      for (const current of ["destination", "fly-and-drive", "rv-camping", "no-reservation", "landing"] as const) {
        if (loc === "fr" && current !== "destination") continue;
        for (const h of hrefs(renderToStaticMarkup(createElement(PlanDeeper, { dest, landingLinks, current })))) emit(h, `plandeeper:${current}:${loc}`);
      }
      for (const h of hrefs(renderToStaticMarkup(createElement(NearbyPlaces, { name: r.name, places: near as never })))) emit(h, `nearby:${loc}`);
    }
    for (const c of destinationCrumbs({ name: r.name, slug: r.slug })) emit(c.path, "breadcrumb");
    const fly = flyDriveFamily({ ...guideDestFromRow(r), driveMiles: r.drive_miles });
    if (fly.path) {
      for (const c of placeGuideCrumbs({ name: r.name, slug: r.slug }, "Fly & Drive", fly.path)) emit(c.path, "breadcrumb:fly");
      const ld = JSON.stringify(flyDriveJsonLd({ ...guideDestFromRow(r), driveMiles: r.drive_miles, heroImage: "", faqs: [] }, `${SITE}${fly.path}`));
      for (const m of ld.matchAll(/"url":"([^"]+)"/g)) emit(m[1], "jsonld:fly");
    }
    for (const g of landingLinks) {
      const ld = JSON.stringify(destGuideJsonLd({ name: r.name, slug: r.slug, heroImage: "", faqs: [], url: `${SITE}${destinationPath(r.slug)}`, label: "Guide", title: "t" }));
      for (const m of ld.matchAll(/"url":"([^"]+)"/g)) emit(m[1], "jsonld:guide");
      void g;
    }
  }
}, 120_000);
afterAll(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("internal link graph (repo data, en/de/fr)", () => {
  it("emits a large, multi-family URL set", () => {
    if (process.env.LINK_GRAPH_OUT) {
      const byPrefix: Record<string, number> = {};
      for (const u of emitted.keys()) { const k = u.split("/").slice(0, u.startsWith("/de/") || u.startsWith("/fr/") ? 3 : 2).join("/"); byPrefix[k] = (byPrefix[k] ?? 0) + 1; }
      require("node:fs").writeFileSync(process.env.LINK_GRAPH_OUT, JSON.stringify({ urls: emitted.size, sitemapUrls: sitemapUrls.size, byPrefix }, null, 1));
    }
    expect(emitted.size).toBeGreaterThan(5000);
    for (const fam of ["/fly-and-drive/", "/rv-camping/", "/no-reservation/", "/de/destinations/", "/fr/destinations/"]) expect([...emitted.keys()].some((u) => u.startsWith(fam)), fam).toBe(true);
  });
  it("every emitted URL resolves to a 200 final canonical page (no 404, no redirect)", () => {
    const bad = [...emitted].flatMap(([u, from]) => { const r = resolveUrl(u); return r.status === 200 ? [] : [`${r.status} ${u}${r.location ? ` -> ${r.location}` : ""} (${[...from].slice(0, 2).join(", ")})`]; });
    expect(bad.slice(0, 20)).toEqual([]);
  });
  it("sitemap URLs are indexable", () => {
    const bad = [...sitemapUrls].filter((u) => resolveUrl(u).indexable === false);
    expect(bad.slice(0, 20)).toEqual([]);
  });
  it("the Search Console 404 URLs are emitted nowhere and still answer 404 (or one 301 to a real page)", () => {
    for (const u of GSC_404) {
      expect(emitted.has(u), u).toBe(false);
      const r = resolveUrl(u);
      if (r.status === 301) expect(resolveUrl(r.location!).status, u).toBe(200);
      else expect(r.status, u).toBe(404);
    }
  });
});
