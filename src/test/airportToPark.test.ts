// airport-guide-1 / airport-guide-1-fix / airport-guide-3: the "/airport-to-park" hub (EN + DE) -- which
// airport to fly into for each US park, now built from real site data (destinations-drive-export) plus a
// small editorial override table, instead of a computed great-circle estimate.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import airportParkRaw from "@/data/airport-park.json";
import accessRulesRaw from "@/data/access-rules.json";
import { buildAirportParkRows, driveBand, fallbackLabel, type AirportParkFile } from "@/lib/data/airportPark";
import { slugsFor, type AccessRulesFile } from "@/lib/data/accessRules";
import { US_PARK_SLUGS } from "@/lib/official/usParks";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/airport-to-park" } }),
  Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
    createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
}));

import { AirportParkTable } from "@/components/guides/AirportParkTable";
import { Route as EnRoute } from "@/routes/airport-to-park";
import { Route as DeRoute } from "@/routes/de.airport-to-park";

const FILE = airportParkRaw as unknown as AirportParkFile;
const ACCESS = accessRulesRaw as unknown as AccessRulesFile;
const ALL_SLUGS = new Set(ACCESS.parks.flatMap((p) => slugsFor(p)));
// A humanized "Title Case" name per slug -- published rows store a real display name (e.g. "Yellowstone"),
// not the raw slug, and FEATURED_PARKS matching (plannerLinkable) depends on that real name.
const PUBLISHED_ALL: Record<string, string> = Object.fromEntries([...ALL_SLUGS].map((s) => [s, fallbackLabel(s)]));

const SOURCES = new Set(["site_database", "editorial_estimate_2026-12-13", "nps_directions_2026-12-16"]);

describe("airport-park.json: data shape", () => {
  it("every park row has slug/airport {iata, name, minutes, source}, minutes a positive integer", () => {
    for (const p of FILE.parks) {
      expect(p.slug, p.slug).toBeTruthy();
      expect(p.airport.iata, p.slug).toMatch(/^[A-Z]{3,4}$/);
      expect(p.airport.name, p.slug).toBeTruthy();
      expect(p.airport.minutes, p.slug).toBeGreaterThan(0);
      expect(Number.isInteger(p.airport.minutes), p.slug).toBe(true);
      expect(SOURCES.has(p.airport.source), p.slug).toBe(true);
    }
  });

  it("excluded/needs_review entries each name a reason, and are not also in parks", () => {
    const covered = new Set(FILE.parks.map((p) => p.slug));
    for (const n of [...FILE.excluded, ...FILE.needs_review]) {
      expect(n.reason, n.slug).toBeTruthy();
      expect(covered.has(n.slug), n.slug).toBe(false);
    }
  });

  it("parks + excluded + needs_review + national page_only rows cover all 60 slugs, with no duplicates", () => {
    const slugs60 = ACCESS.parks.filter((p) => p.designation === "national_park").flatMap((p) => slugsFor(p));
    const national = new Set(slugs60);
    const pageOnly = (FILE.page_only ?? []).map((p) => p.slug).filter((slug) => national.has(slug));
    const covered = [...FILE.parks.map((p) => p.slug), ...FILE.excluded.map((n) => n.slug), ...FILE.needs_review.map((n) => n.slug), ...pageOnly];
    expect(covered.length).toBe(slugs60.length);
    expect(new Set(covered).size).toBe(covered.length);
    expect([...covered].sort()).toEqual([...slugs60].sort());
  });

  it("Kings Canyon and Sequoia are two separate rows with their own airport/minutes, not merged", () => {
    const kc = FILE.parks.find((p) => p.slug === "kings-canyon-national-park");
    const seq = FILE.parks.find((p) => p.slug === "sequoia-national-park");
    expect(kc).toBeTruthy();
    expect(seq).toBeTruthy();
    expect(kc!.slug).not.toBe(seq!.slug);
  });

  it("the table keeps 51 time-based rows; three corrected NPS distance-only rows stay page-only", () => {
    expect(FILE.parks.length).toBe(51);
    expect(FILE.excluded.length).toBe(6);
    expect(FILE.needs_review.length).toBe(0);
    expect((FILE.page_only ?? []).filter((p) => p.airport.minutes == null)).toHaveLength(3);
  });

  it("fly-in/boat-only parks with no road at all are excluded, never given a drive estimate", () => {
    const NON_ROAD = ["channel-islands-national-park", "dry-tortugas-national-park", "gates-of-the-arctic-national-park", "katmai-national-park", "lake-clark-national-park", "isle-royale-national-park"];
    const excludedSlugs = new Set(FILE.excluded.map((n) => n.slug));
    for (const slug of NON_ROAD) expect(excludedSlugs.has(slug), slug).toBe(true);
  });

  it("the 3 formerly flagged slugs now have NPS page-only rows, not table or review rows", () => {
    const corrected = ["wrangell-st-elias-national-park", "great-basin-national-park", "petrified-forest-national-park"];
    const pageOnly = new Set((FILE.page_only ?? []).map((p) => p.slug));
    const needsReview = new Set(FILE.needs_review.map((n) => n.slug));
    const table = new Set(FILE.parks.map((p) => p.slug));
    for (const slug of corrected) {
      expect(pageOnly.has(slug), slug).toBe(true);
      expect(needsReview.has(slug), slug).toBe(false);
      expect(table.has(slug), slug).toBe(false);
    }
  });

  it("canyonlands-national-park carries the 'Needles district' note (its stored coordinate points there)", () => {
    const row = FILE.parks.find((p) => p.slug === "canyonlands-national-park")!;
    expect(row.note).toBe("Needles district");
  });

  // The plausibility guard: distance_km / minutes must be a believable driving speed. Violations are
  // reported, not silently edited. distance_km is the DB's own road distance for site_database rows, or a
  // straight-line approximation (park coordinate -> override airport) for editorial_estimate rows -- see
  // build_airport_park.py.
  it("plausibility guard: distance_km / minutes stays between 0.3 and 2.0 km/min", () => {
    const violations: string[] = [];
    for (const p of FILE.parks) {
      const { minutes, distance_km } = p.airport;
      if (distance_km == null) continue;
      const ratio = distance_km / minutes;
      if (ratio < 0.3 || ratio > 2.0) violations.push(`${p.slug}:${p.airport.iata}`);
    }
    expect(violations).toEqual([]);
  });
});

// airport-guide-3: calibration against 9 real-world park/airport drive times, using the site's own stored
// minutes directly (not a computed distance-based estimate any more). A miss here is a limitation of the
// display band's own -15%/+25%/30-minute-rounding formula on a short real drive (not a data problem), and
// is documented rather than hand-tuned away; a new, undocumented miss still fails the test.
describe("calibration: band midpoint vs. real-world drive times for well-known park/airport pairs", () => {
  const BY_SLUG = new Map(FILE.parks.map((p) => [p.slug, p]));

  // [IATA, park slug, real-world typical drive minutes] -- approximate calibration points, not published facts.
  const FIXTURES: [string, string, number][] = [
    ["BZN", "yellowstone", 110],
    ["JAC", "grand-teton", 25],
    ["FCA", "glacier", 40],
    ["FAT", "yosemite", 135],
    ["SEA", "mount-rainier", 135],
    ["SEA", "olympic", 150],
    ["FLG", "grand-canyon", 90],
    ["DEN", "rocky-mountain", 100],
    ["BHB", "acadia", 20],
  ];

  // Documented misses: a real drive under ~30 minutes gets swallowed by the band's 30-minute rounding
  // floor regardless of how accurate the underlying minutes value is. Listed in report.md. A fixture
  // moving off this list (newly passing or newly failing) should be looked at, not silently re-exceptioned.
  const DOCUMENTED_MISSES = new Set(["JAC:grand-teton", "BHB:acadia"]);

  it("every fixture's row uses the expected airport, and its band midpoint is within +/-35% of the real drive time (or is a documented miss)", () => {
    const misses: string[] = [];
    for (const [iata, slug, realMinutes] of FIXTURES) {
      const row = BY_SLUG.get(slug);
      expect(row, slug).toBeTruthy();
      expect(row!.airport.iata, slug).toBe(iata);
      const { driveBandMinutes } = driveBand(row!.airport.minutes);
      const mid = (driveBandMinutes[0] + driveBandMinutes[1]) / 2;
      const err = Math.abs(mid - realMinutes) / realMinutes;
      if (err > 0.35) misses.push(`${iata}:${slug}`);
    }
    expect(misses.filter((m) => !DOCUMENTED_MISSES.has(m))).toEqual([]);
    expect([...DOCUMENTED_MISSES].filter((m) => !misses.includes(m))).toEqual([]);
  });
});

describe("buildAirportParkRows", () => {
  const rows = buildAirportParkRows(PUBLISHED_ALL, FILE);

  it("one row per park slug in the file, sorted alphabetically by name", () => {
    expect(rows.length).toBe(FILE.parks.length);
    const names = rows.map((r) => r.place.name ?? r.place.fallbackLabel);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("every linked place slug is a real park slug (US_PARK_SLUGS), never invented", () => {
    for (const r of rows) expect((US_PARK_SLUGS as readonly string[]).includes(r.slug), r.slug).toBe(true);
  });

  it("a slug with no published page shows plain text (fallbackLabel), never a link", () => {
    const names = { ...PUBLISHED_ALL };
    delete names["yellowstone"];
    const unpub = buildAirportParkRows(names, FILE);
    const row = unpub.find((r) => r.slug === "yellowstone")!;
    expect(row.place.name).toBeNull();
    expect(row.place.fallbackLabel).toBe("Yellowstone");
  });

  it("a FEATURED_PARKS park (e.g. Yellowstone) is planner-linkable; an arbitrary other park is not", () => {
    const yell = rows.find((r) => r.slug === "yellowstone")!;
    expect(yell.plannerLinkable).toBe(true);
    const nonFeatured = rows.find((r) => !["yellowstone", "yosemite", "zion", "grand-canyon", "glacier", "acadia", "rocky-mountain", "grand-teton", "arches-national-park", "great-smoky-mountains"].includes(r.slug));
    expect(nonFeatured?.plannerLinkable).toBe(false);
  });

  it("canyonlands-national-park's row carries the Needles-district note", () => {
    const row = rows.find((r) => r.slug === "canyonlands-national-park")!;
    expect(row.note).toBe("Needles district");
  });
});

describe("rendering: EN and DE show the same row set, the estimate label, and no forbidden claims", () => {
  const rows = buildAirportParkRows(PUBLISHED_ALL, FILE);
  const htmlEn = renderToStaticMarkup(createElement(AirportParkTable, { rows, locale: "en" }));
  const htmlDe = renderToStaticMarkup(createElement(AirportParkTable, { rows, locale: "de" }));

  it("EN and DE render exactly the same set of park rows (data-airport-park-row)", () => {
    const rowsOf = (html: string) => [...html.matchAll(/data-airport-park-row="([^"]+)"/g)].map((m) => m[1]).sort();
    expect(rowsOf(htmlEn)).toEqual(rows.map((r) => r.slug).sort());
    expect(rowsOf(htmlEn)).toEqual(rowsOf(htmlDe));
  });

  it("every row shows the 'estimate' label (EN) / 'Schätzung' (DE)", () => {
    expect(htmlEn).toContain("estimate");
    expect(htmlDe).toContain("Schätzung");
    const enCount = (htmlEn.match(/\(estimate\)/g) ?? []).length;
    const deCount = (htmlDe.match(/\(Schätzung\)/g) ?? []).length;
    expect(enCount).toBe(rows.length);
    expect(deCount).toBe(rows.length);
  });

  it("the footnote on typical drive times is present (EN and DE)", () => {
    expect(htmlEn).toMatch(/typical drive times/i);
    expect(htmlDe).toMatch(/Fahrzeiten gelten typischerweise/i);
  });

  it("never claims a 0-minute/0-hour drive, and never uses the words 'safe' or 'fastest'", () => {
    for (const html of [htmlEn, htmlDe]) {
      expect(html).not.toMatch(/\b0 min\b/i);
      expect(html).not.toMatch(/\b0 h\b|\b0 Std\b/i);
      expect(html).not.toMatch(/\bsafe\b/i);
      expect(html).not.toMatch(/\bfastest\b/i);
    }
  });

  it("shows a range band, not a single exact number; a long-haul pair shows an open-ended phrase", () => {
    expect(htmlEn).toMatch(/\d+(½)?–\d+(½)?\s*h\b/);
    expect(htmlDe).toMatch(/\d+(½)?–\d+(½)?\s*Std\./);
    const longHaulRow = rows.find((r) => r.airport.longHaul);
    expect(longHaulRow, "expected at least one long-haul row (e.g. big-bend-national-park)").toBeTruthy();
    expect(htmlEn).toMatch(/more than \d+ hours/);
    expect(htmlDe).toMatch(/mehr als \d+ Stunden/);
  });

  it("a planner-linkable row links to /national-park-trip-planner; others show a dash", () => {
    expect(htmlEn).toContain('href="/national-park-trip-planner"');
    expect(htmlEn).toContain("View in the trip planner");
    expect(htmlDe).toContain("Im Reiseplaner ansehen");
  });
});

describe("the EN/DE routes: head() has title/description/canonical/hreflang, no forbidden words", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const enOptions = EnRoute.options as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const deOptions = DeRoute.options as any;
  const rows = buildAirportParkRows(PUBLISHED_ALL, FILE);
  const enHead = enOptions.head({ loaderData: { rows }, params: {} });
  const deHeadResult = deOptions.head({ loaderData: { rows }, params: {} });

  it("EN: title present (<=60 chars), description present (70-160 chars)", () => {
    const title = enHead.meta.find((m: Record<string, unknown>) => typeof m.title === "string").title as string;
    const desc = enHead.meta.find((m: Record<string, unknown>) => m.name === "description").content as string;
    expect(title.length).toBeGreaterThan(0);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(desc.length).toBeGreaterThanOrEqual(70);
    expect(desc.length).toBeLessThanOrEqual(160);
  });

  it("EN: canonical is /airport-to-park; hreflang alternates include en, de and x-default", () => {
    const canonical = enHead.links.find((l: Record<string, unknown>) => l.rel === "canonical").href as string;
    expect(canonical).toMatch(/\/airport-to-park$/);
    const alts = enHead.links.filter((l: Record<string, unknown>) => l.rel === "alternate");
    expect(alts.some((a: Record<string, unknown>) => a.hrefLang === "de")).toBe(true);
    expect(alts.some((a: Record<string, unknown>) => a.hrefLang === "x-default")).toBe(true);
  });

  it("DE: canonical is /de/airport-to-park; title/description are the German phrases, not the English ones", () => {
    const canonical = deHeadResult.links.find((l: Record<string, unknown>) => l.rel === "canonical").href as string;
    expect(canonical).toMatch(/\/de\/airport-to-park$/);
    const title = deHeadResult.meta.find((m: Record<string, unknown>) => typeof m.title === "string").title as string;
    const desc = deHeadResult.meta.find((m: Record<string, unknown>) => m.name === "description").content as string;
    expect(title).not.toBe(enHead.meta.find((m: Record<string, unknown>) => typeof m.title === "string").title);
    expect(desc).not.toBe(enHead.meta.find((m: Record<string, unknown>) => m.name === "description").content);
    expect(title).toContain("Flughafen");
  });

  it("neither language's title/description contains 'safe' or 'fastest'", () => {
    for (const h of [enHead, deHeadResult]) {
      const title = h.meta.find((m: Record<string, unknown>) => typeof m.title === "string").title as string;
      const desc = h.meta.find((m: Record<string, unknown>) => m.name === "description").content as string;
      expect(title).not.toMatch(/\bsafe\b|\bfastest\b/i);
      expect(desc).not.toMatch(/\bsafe\b|\bfastest\b/i);
    }
  });
});
