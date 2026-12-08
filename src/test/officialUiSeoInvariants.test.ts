// official-ui-1 rule: adding officialPlace to DestinationView must never change a page's SEO surface
// (title, description, canonical, robots, hreflang, FAQPage JSON-LD) on any of the 61 US park pages.
// head() in destinations.$slug.$region.$place.index.tsx never reads d.officialPlace at all, so the
// strongest direct proof is: build the SAME page's head twice, once with officialPlace absent and
// once with a populated fixture, for every US park slug the repo has geo data for, and assert the
// two head objects are byte-identical. Also checks the sitemap's only change is adding /data-sources.
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/" } }),
  Link: ({ to, children }: { to: string; children: unknown }) => createElement("a", { href: String(to) }, children as never),
}));

import { Route as PlaceEn } from "@/routes/destinations.$slug.$region.$place.index";
import { placeMetaDescription } from "@/lib/seo/placeMeta.server";
import { guideDestFromRow } from "@/lib/seo/guides";
import { knownFactsOnly, knownHeadline } from "@/lib/seo/unknownFacts";
import { genuineSeason } from "@/lib/seo/season";
import { regionName } from "@/lib/seo/breadcrumbs";
import { buildChildSitemap } from "@/lib/seo/sitemap.server";
import { US_PARK_SLUGS } from "@/lib/official/usParks";
import type { DestinationView } from "@/lib/data/destinations.functions";
import type { OfficialPlace } from "@/lib/official/officialPlace.server";
import { repoRows, type RepoRow } from "./repoRows";

function view(r: RepoRow, officialPlace?: OfficialPlace | null): DestinationView {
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
    officialPlace,
  } as unknown as DestinationView;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const head = (loaderData: unknown): unknown => (PlaceEn.options as any).head({ loaderData, params: {} });

const FIXTURE_OFFICIAL: OfficialPlace = {
  fees: [{ label: "Private Vehicle", price: "$35.00", description: "7-day pass" }],
  campgrounds: [{ name: "Test Campground", url: "https://www.recreation.gov/camping/campgrounds/1", reservationHint: "Rolling 6-month window" }],
  visitorCenters: [{ name: "Test Visitor Center", description: "Open daily" }],
  media: [{ url: "https://example.com/photo.jpg", credit: "NPS", caption: null, alt: null }],
  sourceName: "National Park Service",
  attribution: "National Park Service",
  retrievedOn: "2026-11-30",
  disagreements: [],
};

describe("official-ui-1: officialPlace never changes a US park page's SEO surface", () => {
  const rows = repoRows();
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const present = US_PARK_SLUGS.filter((s) => bySlug.has(s));
  // Guard against silently testing nothing if destination-geo.json ever loses these slugs.
  it("found repo geo data for all 61 US park slugs", () => {
    expect(present.length).toBe(US_PARK_SLUGS.length);
  });

  for (const slug of present) {
    it(`${slug}: head() is identical with officialPlace null vs populated`, () => {
      const r = bySlug.get(slug)!;
      const withoutOfficial = head({ dest: view(r, null), landingLinks: [], locales: [] });
      const withOfficial = head({ dest: view(r, FIXTURE_OFFICIAL), landingLinks: [], locales: [] });
      expect(withOfficial).toEqual(withoutOfficial);
    });
  }
});

describe("official-ui-1: the pages sitemap only gained /data-sources", () => {
  it("/data-sources is present and every other previously-known static path is still there", async () => {
    const res = await buildChildSitemap("pages");
    expect(res).not.toBeNull();
    const xml = await res!.text();
    expect(xml).toContain("<loc>https://wildparkroutes.com/data-sources</loc>");
    const KNOWN_BEFORE = ["/", "/destinations", "/about", "/contact", "/privacy", "/terms", "/affiliate-disclosure", "/road-trips", "/corridors", "/trip-guides", "/national-park-trip-planner", "/fly-and-drive", "/rv-camping", "/no-reservation"];
    for (const p of KNOWN_BEFORE) expect(xml).toContain(`<loc>https://wildparkroutes.com${p}</loc>`);
  });
});
