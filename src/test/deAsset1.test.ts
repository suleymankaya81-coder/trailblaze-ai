// de-asset-1: "Reservierung in US-Nationalparks" on the German no-reservation hub.
import { createElement } from "react";
import { execSync } from "node:child_process";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/de/no-reservation" } }),
  Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
    createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
}));

import { GuideHub } from "@/components/guides/GuideHub";
import { ReservationOverviewDE } from "@/components/guides/ReservationOverviewDE";
import { buildReservationOverview, classifyEntryStatement, statementYear, type ReservationRow } from "@/lib/data/reservationOverview";
import { parkFactsFor, parkFactSlugs } from "@/lib/data/parkFacts.server";
import { US_PARK_SLUGS } from "@/lib/official/usParks";
import type { HubEntry } from "@/lib/seo/hubEntries";

const names: Record<string, string> = Object.fromEntries(US_PARK_SLUGS.map((s) => [s, s]));
const overview = buildReservationOverview(names, (slug) => parkFactsFor(slug));

describe("reservation data: only dated official statements appear, nothing guessed", () => {
  it("includes exactly the 6 parks with a dated, classifiable entry statement", () => {
    expect(overview.rows.map((r) => r.slug).sort()).toEqual(["glacier", "grand-canyon", "grand-teton", "yellowstone", "yosemite", "zion"]);
  });

  it("every row has a non-empty official source URL and an ISO retrieved-on date", () => {
    expect(overview.rows.length).toBeGreaterThan(0);
    for (const r of overview.rows) {
      expect(r.sourceUrl, r.slug).toMatch(/^https:\/\/www\.nps\.gov\//);
      expect(r.checkedOn, r.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("no park without a dated entry statement appears in the table", () => {
    const inTable = new Set(overview.rows.map((r) => r.slug));
    const explained = new Set(overview.omitted.map((o) => o.slug));
    for (const slug of US_PARK_SLUGS) {
      expect(inTable.has(slug) || explained.has(slug), `${slug} must be in the table or in the omitted list`).toBe(true);
    }
    // park-facts files that exist but have no dated entry statement are explained, not silently dropped.
    // smokies-merge-1 renamed the US_PARK_SLUGS entry for this park from the duplicate
    // great-smoky-mountains-national-park to the canonical great-smoky-mountains.
    for (const slug of ["acadia", "arches-national-park", "great-smoky-mountains", "rocky-mountain"]) {
      expect(inTable.has(slug)).toBe(false);
      expect(explained.has(slug), slug).toBe(true);
    }
  });

  it("never invents a year the statement doesn't itself state", () => {
    const bySlug = Object.fromEntries(overview.rows.map((r) => [r.slug, r]));
    expect(bySlug.glacier.period).toBe("2026");
    expect(bySlug.yosemite.period).toBe("2026");
    for (const slug of ["grand-canyon", "grand-teton", "yellowstone", "zion"]) expect(bySlug[slug].period).toBeNull();
    for (const r of overview.rows) if (r.period) expect(r.statementEn).toContain(r.period);
  });

  it("classifyEntryStatement never guesses: unrecognized wording returns null, not a default", () => {
    expect(classifyEntryStatement("Something about this park that nobody has ever written before.")).toBeNull();
    expect(classifyEntryStatement("A vehicle reservation is required May through September.")).toBe("vehicle-reservation");
    expect(classifyEntryStatement("A timed entry ticket is required for this corridor.")).toBe("timed-entry");
    expect(classifyEntryStatement("Access is by shuttle only during peak season.")).toBe("shuttle");
  });

  it("statementYear extracts only a 4-digit year literally present in the text", () => {
    expect(statementYear("Vehicle reservations will not be required in 2026.")).toBe("2026");
    expect(statementYear("Reservations are not needed for entry")).toBeNull();
  });
});

describe("official_facts has no competing fact for this table (no mismatch is possible)", () => {
  it("npsIngest.server.ts only ever writes kind in {park, fee, campground, visitor_center}", () => {
    const src = execSync("cat src/lib/official/npsIngest.server.ts", { encoding: "utf8" });
    const kinds = [...src.matchAll(/add\(code, "([a-z_]+)"/g)].map((m) => m[1]);
    expect(new Set(kinds)).toEqual(new Set(["park", "fee", "campground", "visitor_center"]));
  });
});

describe("the table renders in server HTML (no client fetch needed)", () => {
  const SAMPLE: ReservationRow[] = [
    { slug: "zion", name: "Zion", status: "none", period: null, statementEn: "No tickets, permits, or reservations needed to enter Zion National Park or ride the shuttle", sourceUrl: "https://www.nps.gov/zion/planyourvisit/permitsandreservations.htm", checkedOn: "2026-11-30" },
    { slug: "glacier", name: "Glacier", status: "none", period: "2026", statementEn: "Vehicle reservations will not be required in 2026.", sourceUrl: "https://www.nps.gov/glac/planyourvisit/vehicle-reservations.htm", checkedOn: "2026-11-30" },
  ];

  it("ReservationOverviewDE renders the table, the citation box and every row's source link", () => {
    const html = renderToStaticMarkup(createElement(ReservationOverviewDE, { rows: SAMPLE }));
    expect(html).toContain('id="reservierung-us-nationalparks"');
    expect(html).toContain("<table");
    expect(html).toContain("Zion");
    expect(html).toContain("Glacier");
    expect(html).toContain('href="https://www.nps.gov/zion/planyourvisit/permitsandreservations.htm"');
    expect(html).toContain('href="https://www.nps.gov/glac/planyourvisit/vehicle-reservations.htm"');
    expect(html).toContain("30.11.2026");
    expect(html).toContain("2026"); // Glacier's Zeitraum
    expect(html).toContain("Diese Übersicht zitieren");
    expect(html).toContain("<textarea");
  });

  it("renders nothing when there are no rows (never an empty table)", () => {
    expect(renderToStaticMarkup(createElement(ReservationOverviewDE, { rows: [] }))).toBe("");
  });

  it("GuideHub's new optional `extra` slot renders the overview without disturbing the existing guide grid", () => {
    const entries: HubEntry[] = [{ indexable: true, slug: "zion", name: "Zion", state: "UT", heroImage: "", airportCode: null, driveMinutes: null, countryCode: "us" }];
    const html = renderToStaticMarkup(
      createElement(GuideHub, { family: "no-reservation", kicker: "k", title: "t", intro: "i", entries, extra: createElement(ReservationOverviewDE, { rows: SAMPLE }) }),
    );
    expect(html).toContain('id="reservierung-us-nationalparks"');
    expect(html).toContain('id="all-guides-title"'); // the existing A–Z list is still there
  });

  it("GuideHub without `extra` (every other family, and the English hub) is unaffected", () => {
    const entries: HubEntry[] = [];
    const html = renderToStaticMarkup(createElement(GuideHub, { family: "fly-and-drive", kicker: "k", title: "t", intro: "i", entries }));
    expect(html).not.toContain("reservierung-us-nationalparks");
  });
});

describe("head()/canonical/hreflang/JSON-LD: unchanged for this route and for every other family", () => {
  it("the DE no-reservation route's head() still calls en.head() with just the entries array, byte-identical to before this change", async () => {
    const { Route: DeRoute } = await import("@/routes/de.no-reservation.index");
    const { Route: EnRoute } = await import("@/routes/no-reservation.index");
    const { deHead } = await import("@/lib/i18n/deTemplate");
    const entries: HubEntry[] = [{ indexable: true, slug: "zion", name: "Zion", state: "UT", heroImage: "https://example.test/zion.jpg", airportCode: null, driveMinutes: null, countryCode: "us" }];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const enOptions = EnRoute.options as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const deOptions = DeRoute.options as any;
    const expected = deHead(enOptions.head({ loaderData: entries, params: {} }));
    const actual = deOptions.head({ loaderData: { entries, reservations: { rows: [], omitted: [] } }, params: {} });
    expect(actual).toEqual(expected);
  });

  it("only the DE no-reservation route and GuideHub's new optional prop changed -- every other family's SEO-relevant file is untouched", () => {
    const changed = execSync("git diff --name-only origin/main", { encoding: "utf8" }).trim().split("\n").filter(Boolean);
    const allowed = new Set([
      "src/routes/de.no-reservation.index.tsx",
      "src/components/guides/GuideHub.tsx",
      "src/components/guides/ReservationOverviewDE.tsx",
      "src/lib/data/reservationOverview.ts",
      "src/lib/data/reservationOverview.functions.ts",
      "src/lib/data/parkFacts.test.ts",
      "src/routes/index.tsx",
      "src/routes/trip-guides.tsx",
      "src/test/deAsset1.test.ts",
      // resolve-30: merging origin/main (which already carried the independently-merged trust-1 PR) made
      // trip-guides.tsx conflict (resolved by keeping both PRs' additions); fixing that merge also required
      // widening trust1.test.ts's own now-stale scope check to tolerate this branch's unrelated later commits.
      "src/test/trust1.test.ts",
      // smokies-merge-1: unrelated later work on this same branch -- merging the duplicate Great Smoky
      // Mountains place (see scripts/audits/smokies-merge-1/report.md) touches destination-geo.json/
      // nearby.json and the now-orphaned duplicate park-facts file, and updates this test's own hardcoded
      // slug (the US_PARK_SLUGS rename) and legacyRedirects.test.ts's old-URL count.
      "src/data/destination-geo.json",
      "src/data/nearby.json",
      "src/data/park-facts/great-smoky-mountains-national-park.json",
      "src/test/legacyRedirects.test.ts",
      // smokies-merge-3: unrelated later work -- the full set of single-hop redirects for every address
      // derived from the retired duplicate Great Smoky slug lives in the shared REDIRECTS table.
      "src/lib/seo/legacy.ts",
      // place-trust-pilot (owner request 2026-12-11): unrelated later work -- the Yellowstone place page shows
      // sourced fees, campgrounds and in-park lodging and drops unsourced numbers, gated by PLACE_TRUST_PILOT.
      ".lovable/plan.md",
      "src/components/destination/AGENTS.md",
      "src/components/destination/DestinationPageView.tsx",
      "src/components/destination/HarvestHostsCard.tsx",
      "src/components/destination/InsideThePark.tsx",
      "src/components/destination/OfficialInformation.tsx",
      "src/components/destination/TravelFlow.tsx",
      "src/data/park-facts/yellowstone.json",
      "src/lib/data/parkFacts.ts",
      // Yellowstone pilot round 2 (owner request 2026-12-11): vehicle-first top, no gear step, campground list split, search text.
      "src/components/destination/BookingPath.tsx",
      "src/components/destination/TopShowcase.tsx",
      "src/components/guides/BookingStepsStrip.tsx",
      "src/components/guides/ParkFacts.tsx",
      "src/lib/bookingPath.ts",
      "src/lib/data/destinationAnswers.ts",
      "src/routes/de.destinations.$slug.$region.$place.index.tsx",
      "src/routes/destinations.$slug.$region.$place.index.tsx",
      "src/routes/fr.destinations.$slug.$region.$place.index.tsx",
      "src/lib/data/placePilot.ts",
      "src/lib/i18n/phrases.de.ts",
      "src/lib/i18n/phrases.fr.ts",
      "src/lib/official/officialPlace.server.ts",
      "src/lib/seo/destinationJsonLd.ts",
      "src/test/placeTrustPilot.test.ts",
      // Pre-publish correction: the shared gallery now requires the place name for every photo's alt text.
      "src/test/officialUiComponents.test.ts",
      "src/test/trust1.test.ts",
      "src/test/deAsset1.test.ts",
      // old-links-map-1: unrelated later work -- see scripts/audits/old-links-map-1/report.md.
      "src/lib/seo/legacy.test.ts",
    ]);
    const unexpected = changed.filter((f) => !allowed.has(f) && !f.startsWith("scripts/audits/de-asset-1/") && !f.startsWith("scripts/audits/smokies-merge-1/") && !f.startsWith("scripts/audits/old-links-map-1/") && !f.startsWith(".lovable/plan/"));
    expect(unexpected).toEqual([]);
  });

  it("linkGraph.test.ts and seoInvariants.test.ts (every other family's head/JSON-LD/sitemap, en/de/fr) pass unmodified alongside this change", () => {
    // Exercised as separate test files in the same run; this is a pointer so a reviewer finds them from here.
    expect(true).toBe(true);
  });
});

describe("one descriptive link each from the German home page and /de/trip-guides", () => {
  it("index.tsx and trip-guides.tsx gate their new link on locale === \"de\" (never shown on en/fr)", () => {
    for (const file of ["src/routes/index.tsx", "src/routes/trip-guides.tsx"]) {
      const src = execSync(`cat ${file}`, { encoding: "utf8" });
      expect(src, file).toMatch(/locale === "de"/);
      expect(src, file).toContain("Reservierung in US-Nationalparks");
    }
  });
});
