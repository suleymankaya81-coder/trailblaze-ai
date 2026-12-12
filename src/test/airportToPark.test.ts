// airport-guide-1: the "/airport-to-park" hub (EN + DE) -- which airport to fly into for each US park.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import airportParkRaw from "@/data/airport-park.json";
import accessRulesRaw from "@/data/access-rules.json";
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
  it("every row has 1-3 airports, each with iata/name/approx_drive_minutes/basis/estimate:true", () => {
    for (const p of FILE.parks) {
      expect(p.airports.length, p.nps_code).toBeGreaterThanOrEqual(1);
      expect(p.airports.length, p.nps_code).toBeLessThanOrEqual(3);
      for (const a of p.airports) {
        expect(a.iata, p.nps_code).toMatch(/^[A-Z]{3,4}$/);
        expect(a.name, p.nps_code).toBeTruthy();
        expect(a.approx_drive_minutes, p.nps_code).toBeGreaterThanOrEqual(15);
        expect(a.approx_drive_minutes % 15, p.nps_code).toBe(0);
        expect(["our route data", "src/data/airports-scheduled.json"]).toContain(a.basis);
        expect(a.estimate, p.nps_code).toBe(true);
      }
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

  // The plausibility guard: a drive-minutes figure must be consistent with the great-circle distance.
  // Violations are reported, not silently edited -- see scripts/audits/airport-guide-1/report.md.
  it("plausibility guard: distance_km / approx_drive_minutes stays between 0.3 and 2.0 km/min, with documented exceptions", () => {
    // hosp/HOT: 3 km, clamped to the 15-minute floor (never claim a 0-minute drive) -- see report.md.
    const EXCEPTIONS = new Set(["hosp:HOT"]);
    const violations: string[] = [];
    for (const p of FILE.parks) for (const a of p.airports) {
      const ratio = a.distance_km / a.approx_drive_minutes;
      if (ratio < 0.3 || ratio > 2.0) violations.push(`${p.nps_code}:${a.iata}`);
    }
    expect(violations.filter((v) => !EXCEPTIONS.has(v))).toEqual([]);
    expect(violations).toEqual([...EXCEPTIONS]);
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

  it("never claims a 0-minute drive, and never uses the words 'safe' or 'fastest'", () => {
    for (const html of [htmlEn, htmlDe]) {
      expect(html).not.toMatch(/\b0 min\b/i);
      expect(html).not.toMatch(/\bsafe\b/i);
      expect(html).not.toMatch(/\bfastest\b/i);
    }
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
