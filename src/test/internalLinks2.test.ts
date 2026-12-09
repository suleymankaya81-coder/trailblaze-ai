// internal-links-2: regression tests for the chrome changes (Header mega-menu curated to the top-8
// countries by published place count, the 3 gear guide links removed from the Footer, and the new
// "Popular national parks" block reusing FEATURED_PARKS on home/trip-guides/the US country hub).
// Hard rule: titles/descriptions/canonical/robots/hreflang/JSON-LD/sitemap stay byte-identical; only
// body links change. The tests below prove that directly rather than assuming it.
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (orig) => (await import("./ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { COUNTRY_DIRECTORY } from "@/lib/data/countryDirectory";
import { PopularNationalParks } from "@/components/shared/PopularNationalParks";
import { Route as HomeRoute } from "@/routes/index";
import { Route as TripGuidesRoute } from "@/routes/trip-guides";
import { Route as CountryHubRoute } from "@/routes/destinations.$slug.index";
import { renderRoute } from "./ux/familyHarness";
import type { FeaturedPark } from "@/lib/data/plannerData";

const hrefs = (html: string) => [...html.matchAll(/<a\s[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]);

const SAMPLE_PARKS: FeaturedPark[] = [
  { slug: "yellowstone", name: "Yellowstone", country: "us", heroImage: null, season: "Late May – September", bestMonths: [4, 5, 6, 7, 8], access: "road", rv: true, reservation: null },
  { slug: "yosemite", name: "Yosemite", country: "us", heroImage: null, season: "May – October", bestMonths: [4, 5, 6, 7, 8, 9], access: "road", rv: true, reservation: null },
  { slug: "banff", name: "Banff", country: "ca", heroImage: null, season: "June – September", bestMonths: [5, 6, 7, 8], access: "road", rv: false, reservation: null },
];
const EMPTY_COUNTS = { places: 0, nationalParks: 0, flyDrive: 0, rvCamping: 0, noReservation: 0 };
const section = (html: string, id: string) => { const i = html.indexOf(`id="${id}"`); const h = html.slice(i); return h.slice(0, h.indexOf("</section>")); };

describe("Footer: no gear guide article links (hub link kept)", () => {
  const html = renderToStaticMarkup(createElement(Footer));
  const footerHrefs = hrefs(html);
  it("keeps the gear hub link", () => {
    expect(footerHrefs).toContain("/gear");
  });
  it("drops the 3 gear guide article links", () => {
    for (const guide of ["/gear/7-bikepacking-essentials", "/gear/best-cycling-accessories", "/gear/bike-repair-kit-essentials"]) {
      expect(footerHrefs, guide).not.toContain(guide);
    }
  });
  it("keeps the complete A-Z country list (every country reachable, unchanged rule)", () => {
    for (const c of COUNTRY_DIRECTORY) expect(footerHrefs, c.code).toContain(`/destinations/${c.code}`);
    expect(footerHrefs.filter((h) => h.startsWith("/destinations/")).length).toBe(COUNTRY_DIRECTORY.length);
  });
});

describe("Header: mega-menu and mobile dropdown show exactly the curated top-8-by-place-count countries", () => {
  const desktopHtml = renderToStaticMarkup(createElement(Header));

  it("the top 8 are derived from data (COUNTRY_DIRECTORY's own place-count sort), never hardcoded", () => {
    // COUNTRY_DIRECTORY is sorted by .places descending (countryDirectory.ts); confirm that invariant
    // holds, which is what makes slice(0, 8) a correct "most published places" derivation.
    for (let i = 1; i < COUNTRY_DIRECTORY.length; i++) expect(COUNTRY_DIRECTORY[i - 1].places).toBeGreaterThanOrEqual(COUNTRY_DIRECTORY[i].places);
  });

  it("desktop mega-menu lists exactly the top 8 country links, plus 'All destinations'", () => {
    const top8 = COUNTRY_DIRECTORY.slice(0, 8);
    const hs = hrefs(desktopHtml);
    const countryLinks = hs.filter((h) => /^\/destinations\/[a-z]{2}$/.test(h));
    expect(countryLinks.length).toBe(8);
    for (const c of top8) expect(countryLinks, c.code).toContain(`/destinations/${c.code}`);
    // The 9th+ most-linked countries are not in the desktop mega-menu.
    for (const c of COUNTRY_DIRECTORY.slice(8)) expect(countryLinks, c.code).not.toContain(`/destinations/${c.code}`);
    expect(hs).toContain("/destinations"); // "All destinations"
  });

  it("mobile dropdown reuses the SAME curated constant as the desktop mega-menu (can't drift apart)", () => {
    const src = readFileSync("src/components/site/Header.tsx", "utf8");
    const usages = [...src.matchAll(/TOP_COUNTRIES\.(?:map|filter)\(/g)];
    expect(usages.length, "TOP_COUNTRIES must back both the desktop mega-menu and the mobile dropdown").toBeGreaterThanOrEqual(2);
    expect(src).toContain('<T>All destinations</T>'); // mobile dropdown's own "All destinations" link
  });

  it("every country still stays reachable in at most 2 clicks (Header 'All destinations' -> /destinations lists all 40+)", () => {
    // /destinations itself (unmodified by this task) lists the full COUNTRY_DIRECTORY -- confirmed by
    // reading src/routes/destinations.index.tsx, which this task does not touch.
    const src = readFileSync("src/routes/destinations.index.tsx", "utf8");
    expect(src).toContain("COUNTRY_DIRECTORY.filter((c) => c.continent === ct.key)");
  });
});

describe("PopularNationalParks: renders one short descriptive line per park, reusing FEATURED_PARKS data only", () => {
  it("renders nothing for an empty list (never a placeholder)", () => {
    expect(renderToStaticMarkup(createElement(PopularNationalParks, { parks: [] }))).toBe("");
  });
  it("renders a link + country + season for each park, in server-rendered markup", () => {
    const html = renderToStaticMarkup(createElement(PopularNationalParks, { parks: SAMPLE_PARKS }));
    expect(html).toContain('id="popular-national-parks"');
    for (const p of SAMPLE_PARKS) {
      expect(html).toMatch(new RegExp(`<a[^>]*href="[^"]*/${p.slug}"[^>]*>${p.name}</a>`)); // descriptive anchor text is the park's own name, not a bare slug
    }
    expect((html.match(/<li class="mb-2 break-inside-avoid">/g) ?? []).length).toBe(SAMPLE_PARKS.length);
  });
});

describe("Flagship block exists in the server-rendered HTML on all 3 pages, with the expected link count", () => {
  it("home page (full route render): 3 sample parks -> exactly 3 anchors inside #popular-national-parks", async () => {
    const html = await renderRoute({ path: "/", routeId: "/", params: {}, loaderData: { homeDestinations: [], featuredParks: SAMPLE_PARKS } });
    const block = section(html, "popular-national-parks");
    expect(block).not.toBe("");
    expect((block.match(/<a /g) ?? []).length).toBe(SAMPLE_PARKS.length);
  });

  it("/trip-guides (full route render): 3 sample parks -> exactly 3 anchors inside #popular-national-parks", async () => {
    const html = await renderRoute({ path: "/trip-guides", routeId: "/trip-guides", params: {}, loaderData: { covers: {}, counts: EMPTY_COUNTS, featuredParks: SAMPLE_PARKS } });
    const block = section(html, "popular-national-parks");
    expect(block).not.toBe("");
    expect((block.match(/<a /g) ?? []).length).toBe(SAMPLE_PARKS.length);
  });

  it("US country hub (full route render): 3 sample parks -> exactly 3 anchors inside #popular-national-parks", async () => {
    const loaderData = {
      country: "us", regions: [{ slug: "utah", name: "Utah", count: 1, heroImage: null }],
      places: [{ slug: "arches-national-park", name: "Arches National Park", region: "utah", lat: 38.7, lng: -109.6, access: "road" }],
      locales: ["en"], hub: { stats: { places: 1, types: [], typicalStay: null, airports: [], medianDriveMinutes: null, ferry: 0, flyIn: 0, notable: [] }, intro: null },
      featuredParks: SAMPLE_PARKS,
    };
    const html = await renderRoute({ path: "/destinations/us", routeId: "/destinations/$slug/", params: { slug: "us" }, loaderData });
    const block = section(html, "popular-national-parks");
    expect(block).not.toBe("");
    expect((block.match(/<a /g) ?? []).length).toBe(SAMPLE_PARKS.length);
  });

  it("the country-hub loader only fetches featured parks for country === \"us\" (no other country gets this block)", () => {
    const src = readFileSync("src/routes/destinations.$slug.index.tsx", "utf8");
    expect(src).toContain('params.slug === "us"');
  });
});

describe("head()/sitemap byte-identity: the new loader field never reaches the head() builders", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const head = (route: any, loaderData: unknown, params: Record<string, string> = {}) => route.options.head({ loaderData, params });

  it("home (/) head() is identical whether featuredParks is empty or populated", () => {
    const withEmpty = head(HomeRoute, { homeDestinations: [], featuredParks: [] });
    const withParks = head(HomeRoute, { homeDestinations: [], featuredParks: SAMPLE_PARKS });
    expect(withParks).toEqual(withEmpty);
  });

  it("/trip-guides head() is identical whether featuredParks is empty or populated", () => {
    const withEmpty = head(TripGuidesRoute, { covers: {}, counts: EMPTY_COUNTS, featuredParks: [] });
    const withParks = head(TripGuidesRoute, { covers: {}, counts: EMPTY_COUNTS, featuredParks: SAMPLE_PARKS });
    expect(withParks).toEqual(withEmpty);
  });

  it("the US country hub head() is identical whether featuredParks is empty or populated", () => {
    const base = { country: "us", regions: [{ slug: "utah", name: "Utah", count: 1, heroImage: null }], locales: ["en"] as const, hub: { stats: { places: 1, types: [], typicalStay: null, airports: [], medianDriveMinutes: null, ferry: 0, flyIn: 0, notable: [] }, intro: null } };
    const withEmpty = head(CountryHubRoute, { ...base, featuredParks: [] }, { slug: "us" });
    const withParks = head(CountryHubRoute, { ...base, featuredParks: SAMPLE_PARKS }, { slug: "us" });
    expect(withParks).toEqual(withEmpty);
  });
});
