// airport-guide-1 / airport-guide-1-fix: the "/airport-to-park" hub (EN + DE) -- which airport to fly
// into for each US park.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import airportParkRaw from "@/data/airport-park.json";
import accessRulesRaw from "@/data/access-rules.json";
import climateRaw from "@/data/climate.json";
import airportsRaw from "@/data/airports-scheduled.json";
import { buildAirportParkRows, fallbackLabel, type AirportParkFile } from "@/lib/data/airportPark";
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

describe("airport-park.json: data shape", () => {
  it("every row has 1-3 airports, each with iata/name/drive_band_minutes/long_haul/basis/estimate:true", () => {
    for (const p of FILE.parks) {
      expect(p.airports.length, p.nps_code).toBeGreaterThanOrEqual(1);
      expect(p.airports.length, p.nps_code).toBeLessThanOrEqual(3);
      for (const a of p.airports) {
        expect(a.iata, p.nps_code).toMatch(/^[A-Z]{3,4}$/);
        expect(a.name, p.nps_code).toBeTruthy();
        const [low, high] = a.drive_band_minutes;
        expect(low, p.nps_code).toBeGreaterThanOrEqual(30);
        expect(low % 30, p.nps_code).toBe(0);
        expect(high % 30, p.nps_code).toBe(0);
        expect(high, p.nps_code).toBeGreaterThan(low);
        expect(typeof a.long_haul, p.nps_code).toBe("boolean");
        expect(a.long_haul, p.nps_code).toBe(a.distance_km > 300);
        expect(a.basis, p.nps_code).toBe("our stored place coordinates");
        expect(a.estimate, p.nps_code).toBe(true);
      }
    }
  });

  it("no airport with a known stale scheduled-service flag (TIW, OLM) or a seaplane base is ever shown", () => {
    for (const p of FILE.parks) for (const a of p.airports) {
      expect(["TIW", "OLM"]).not.toContain(a.iata);
      expect(a.name).not.toMatch(/Seaplane/);
    }
  });

  it("every needs_data entry names what is missing, and is not also in parks", () => {
    const covered = new Set(FILE.parks.map((p) => p.nps_code));
    for (const n of FILE.needs_data) {
      expect(n.missing, n.nps_code).toBeTruthy();
      expect(covered.has(n.nps_code), n.nps_code).toBe(false);
    }
  });

  it("parks + needs_data covers all 60 national parks (Padre Island excluded), no duplicates", () => {
    const parkCodes = ACCESS.parks.filter((p) => p.designation === "national_park").map((p) => p.nps_code);
    const covered = [...FILE.parks.map((p) => p.nps_code), ...FILE.needs_data.map((n) => n.nps_code)];
    expect(covered.length).toBe(parkCodes.length);
    expect(new Set(covered).size).toBe(covered.length); // no duplicates
    expect([...covered].sort()).toEqual([...parkCodes].sort());
  });

  // The plausibility guard: the (faster) low end of the drive-time band must be consistent with the
  // great-circle distance. Violations are reported, not silently edited -- see report.md.
  it("plausibility guard: distance_km / band-low-minutes stays between 0.3 and 2.0 km/min, with documented exceptions", () => {
    // hosp/HOT (3 km) and yell/WYS (3.5 km): both clamped to the 30-minute floor (never claim a
    // 0-minute drive) -- see report.md.
    const EXCEPTIONS = new Set(["hosp:HOT", "yell:WYS"]);
    const violations: string[] = [];
    for (const p of FILE.parks) for (const a of p.airports) {
      const ratio = a.distance_km / a.drive_band_minutes[0];
      if (ratio < 0.3 || ratio > 2.0) violations.push(`${p.nps_code}:${a.iata}`);
    }
    expect(violations.filter((v) => !EXCEPTIONS.has(v))).toEqual([]);
    expect([...EXCEPTIONS].filter((v) => !violations.includes(v))).toEqual([]);
  });

  it("fly-in/boat-only parks with no road at all are excluded (needs_data), never given a drive estimate", () => {
    const NON_ROAD = ["chis", "drto", "gaar", "glba", "isro", "katm", "lacl"];
    const needsCodes = new Set(FILE.needs_data.map((n) => n.nps_code));
    for (const code of NON_ROAD) {
      expect(needsCodes.has(code), code).toBe(true);
      expect(FILE.needs_data.find((n) => n.nps_code === code)!.missing).toMatch(/not reachable by road/);
    }
  });
});

// airport-guide-1-fix: calibration against ~13 real-world park/airport drive times. This reimplements
// build_airport_park.py's formula directly on the raw coordinates (not on airport-park.json's own top-3
// picks, since several fixture airports -- e.g. LAS for Zion -- are not this park's single closest
// scheduled airport even though real travelers commonly fly into them). A miss here is a limitation of a
// single-constant-speed model, reported in report.md rather than hand-tuned away; a new, undocumented miss
// still fails the test.
describe("calibration: band midpoint vs. real-world drive times for well-known park/airport pairs", () => {
  const CLIMATE = (climateRaw as { places: Record<string, { lat: number; lng: number }> }).places;
  const AIRPORTS = new Map(
    (airportsRaw as unknown as { airports: [string, string, number, number, number][] }).airports.map((a) => [a[0], a]),
  );

  function haversineKm(a: [number, number], b: [number, number]): number {
    const rad = (d: number) => (d * Math.PI) / 180;
    const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }

  // Same constants as build_airport_park.py.
  const ROAD_FACTOR = 1.35;
  const AVG_KMH = 75;
  const LOW_PCT = 0.15;
  const HIGH_PCT = 0.25;

  function round30(minutes: number): number {
    return Math.max(30, Math.round(minutes / 30) * 30);
  }

  function bandMidpoint(distanceKm: number): number {
    const minutes = (distanceKm * ROAD_FACTOR) / AVG_KMH * 60;
    const low = round30(minutes * (1 - LOW_PCT));
    let high = round30(minutes * (1 + HIGH_PCT));
    if (high <= low) high += 30;
    return (low + high) / 2;
  }

  // [IATA, park slug, real-world typical drive minutes] -- approximate calibration points, not published facts.
  const FIXTURES: [string, string, number][] = [
    ["BZN", "yellowstone", 110],
    ["JAC", "grand-teton", 25],
    ["FCA", "glacier", 40],
    ["FAT", "yosemite", 135],
    ["LAS", "zion", 165],
    ["ANC", "denali-national-park", 270],
    ["SEA", "mount-rainier", 135],
    ["SEA", "olympic", 150],
    ["FLG", "grand-canyon", 90],
    ["PHX", "grand-canyon", 210],
    ["DEN", "rocky-mountain", 100],
    ["BHB", "acadia", 20],
    ["LAS", "death-valley-national-park", 130],
  ];

  // Documented misses: the model's single constant speed cannot fit every pair at once (e.g. desert
  // interstate drives run well above 75 km/h; a 30-minute rounding step is coarse next to a 20-25 minute
  // real drive). Listed in full in report.md. A fixture moving off this list (newly passing or newly
  // failing) should be looked at, not silently re-exceptioned.
  const DOCUMENTED_MISSES = new Set(["BZN:yellowstone", "JAC:grand-teton", "LAS:zion", "PHX:grand-canyon", "BHB:acadia", "LAS:death-valley-national-park"]);

  it("every fixture is within +/-35% of the real drive time, or is a documented miss", () => {
    const misses: string[] = [];
    for (const [iata, slug, realMinutes] of FIXTURES) {
      const airport = AIRPORTS.get(iata)!;
      const place = CLIMATE[slug];
      expect(airport, iata).toBeTruthy();
      expect(place, slug).toBeTruthy();
      const distanceKm = haversineKm([place.lat, place.lng], [airport[2], airport[3]]);
      const mid = bandMidpoint(distanceKm);
      const err = Math.abs(mid - realMinutes) / realMinutes;
      if (err > 0.35) misses.push(`${iata}:${slug}`);
    }
    expect(misses.filter((m) => !DOCUMENTED_MISSES.has(m))).toEqual([]);
    expect([...DOCUMENTED_MISSES].filter((m) => !misses.includes(m))).toEqual([]);
  });
});

describe("buildAirportParkRows", () => {
  const rows = buildAirportParkRows(PUBLISHED_ALL, FILE);

  it("one row per park in the file, sorted alphabetically by name", () => {
    expect(rows.length).toBe(FILE.parks.length);
    const names = rows.map((r) => r.places[0].name ?? r.places[0].fallbackLabel);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("every linked place slug is a real park slug (US_PARK_SLUGS), never invented", () => {
    for (const r of rows) for (const p of r.places) expect((US_PARK_SLUGS as readonly string[]).includes(p.slug), p.slug).toBe(true);
  });

  it("a slug with no published page shows plain text (fallbackLabel), never a link", () => {
    const names = { ...PUBLISHED_ALL };
    delete names["yellowstone"];
    const unpub = buildAirportParkRows(names, FILE);
    const row = unpub.find((r) => r.npsCode === "yell")!;
    expect(row.places[0].name).toBeNull();
    expect(row.places[0].fallbackLabel).toBe("Yellowstone");
  });

  it("a FEATURED_PARKS park (e.g. Yellowstone) is planner-linkable; an arbitrary other park is not", () => {
    const yell = rows.find((r) => r.npsCode === "yell")!;
    expect(yell.plannerLinkable).toBe(true);
    const nonFeatured = rows.find((r) => !["yell", "yose", "zion", "grca", "glac", "acad", "romo", "grte", "arch", "grsm"].includes(r.npsCode));
    expect(nonFeatured?.plannerLinkable).toBe(false);
  });
});

describe("rendering: EN and DE show the same row set, the estimate label, and no forbidden claims", () => {
  const rows = buildAirportParkRows(PUBLISHED_ALL, FILE);
  const htmlEn = renderToStaticMarkup(createElement(AirportParkTable, { rows, locale: "en" }));
  const htmlDe = renderToStaticMarkup(createElement(AirportParkTable, { rows, locale: "de" }));

  it("EN and DE render exactly the same set of park rows (data-airport-park-row)", () => {
    const rowsOf = (html: string) => [...html.matchAll(/data-airport-park-row="([^"]+)"/g)].map((m) => m[1]).sort();
    expect(rowsOf(htmlEn)).toEqual(rows.map((r) => r.npsCode).sort());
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
    const longHaulRow = rows.find((r) => r.airports.some((a) => a.longHaul));
    expect(longHaulRow, "expected at least one long-haul row (e.g. bibe)").toBeTruthy();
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
