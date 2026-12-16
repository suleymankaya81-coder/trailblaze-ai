// pilot-wave-4: the last NPS places on the trust-pilot page rules. Checks the two gate exceptions (a sourced
// camping sentence instead of a campground list; no airport row for boat/fly-in places), the generated search
// text limits in en/de/fr, and that nothing vehicle-related is claimed for boat/fly-in places.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
}));

import geo from "@/data/destination-geo.json";
import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { buildAirportParkRows } from "@/lib/data/airportPark";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { validateParkFacts } from "@/lib/data/parkFacts";
import { isNonRoadDestination } from "@/lib/data/destinationAccess";
import { pilotGateStatus, pilotGateStatusFromFiles } from "@/lib/data/pilotGate";
import { buildPilotFacts, pilotContentFlags } from "@/lib/data/pilotFacts";
import { isTrustPilot, pilotSearchText } from "@/lib/data/placePilot";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { InsideThePark } from "@/components/destination/InsideThePark";
import { OfficialInformation } from "@/components/destination/OfficialInformation";

const ROAD = [
  "biscayne-national-park", "carlsbad-caverns-national-park", "cuyahoga-valley-national-park", "hawaii-volcanoes-national-park",
  "kenai-fjords-national-park", "new-river-gorge-national-park", "north-cascades-national-park", "redwood-national-and-state-parks",
  "saguaro-national-park", "voyageurs-national-park", "white-sands-national-park",
];
const PAGE_ONLY = ["great-basin-national-park", "petrified-forest-national-park", "wrangell-st-elias-national-park", "padre-island-national-seashore"];
const NON_ROAD = [
  "channel-islands-national-park", "dry-tortugas-national-park", "isle-royale-national-park", "gates-of-the-arctic-national-park",
  "katmai-national-park", "lake-clark-national-park", "glacier-bay-national-park",
];
const ALL = [...ROAD, ...PAGE_ONLY, ...NON_ROAD];
// Glacier Bay is reached by plane or boat, but its stored airport (Gustavus) is a short road ride from the
// park's Bartlett Cove area, so it keeps its existing airport-table row; the other six have no drive to state.
const NO_AIRPORT = NON_ROAD.filter((s) => s !== "glacier-bay-national-park");
const NO_CAMPGROUND_LIST = [
  "biscayne-national-park", "carlsbad-caverns-national-park", "cuyahoga-valley-national-park", "dry-tortugas-national-park",
  "gates-of-the-arctic-national-park", "isle-royale-national-park", "katmai-national-park", "lake-clark-national-park",
  "petrified-forest-national-park", "redwood-national-and-state-parks", "saguaro-national-park", "voyageurs-national-park", "white-sands-national-park",
];
const airportFile = loadAirportParkFile();
const accessFile = loadAccessRulesFile();
const BAD = /undefined|NaN|null|No verified|not established/;
const displayName = (slug: string) => parkFactsFor(slug)!.park.name.replace(/ & Preserve$/, "");

describe("pilot-wave-4 gate", () => {
  it("covers 22 places, all enabled", () => {
    expect(new Set(ALL).size).toBe(22);
    for (const slug of ALL) expect(isTrustPilot(slug), slug).toBe(true);
  });

  for (const slug of ALL) {
    it(`${slug} passes with sourced fees and a sourced camping fact`, () => {
      const facts = parkFactsFor(slug);
      expect(pilotGateStatusFromFiles(slug, airportFile, accessFile, facts).missing).toEqual([]);
      expect(facts?.fees && (facts.fees.entries.length > 0 || !!facts.fees.no_entrance_pass)).toBe(true);
      expect((facts?.campgrounds.length ?? 0) > 0 || !!facts?.camping_statement).toBe(true);
      for (const f of [facts?.camping_statement, ...(facts?.campgrounds.map((c) => c.name) ?? [])]) {
        if (f) expect(f.source_url.startsWith("https://www.nps.gov/")).toBe(true);
      }
    });
  }

  it("a park with neither a campground nor a camping sentence still fails; Gateway Arch is that park", () => {
    expect(pilotGateStatus({ slug: "x", hasAirportRow: true, hasAccessRule: true, hasFees: true, hasCampground: false, officialPhoto: "unverified" }).missing).toEqual(["campground"]);
    const jeff = pilotGateStatusFromFiles("gateway-arch-national-park", airportFile, accessFile, parkFactsFor("gateway-arch-national-park"));
    expect(jeff.missing).toEqual(["fees", "campground"]); // held back: wave4.py writes no file for it
    expect(isTrustPilot("gateway-arch-national-park")).toBe(false);
  });

  it("a camping sentence without a source is dropped, so it can never satisfy the gate", () => {
    const raw = { schema_version: 1, slug: "x", park: { code: "x", name: "X", nps_url: "https://www.nps.gov/x/" }, slugs: ["x"], reservations: [], campgrounds: [], access: [], retrieved_on: "2026-12-16",
      camping_statement: { value: "No camping.", source_url: "https://example.com/", retrieved_on: "2026-12-16", extraction: "verbatim" } };
    expect(validateParkFacts(raw)?.camping_statement).toBeUndefined();
  });

  it("boat/fly-in places need no airport row and have none; road places without a row would fail", () => {
    for (const slug of NON_ROAD) {
      expect(isNonRoadDestination(slug, "road"), slug).toBe(true);
    }
    for (const slug of NO_AIRPORT) expect(buildPilotFacts(slug, airportFile, accessFile).airport, slug).toBeNull();
    expect(pilotGateStatusFromFiles("no-such-road-park", airportFile, accessFile, parkFactsFor("saguaro-national-park")).missing).toContain("airport");
  });

  it("page-only airport rows feed the place page but never the airport table", () => {
    const tableSlugs = new Set(buildAirportParkRows({}, airportFile).map((r) => r.slug));
    for (const slug of PAGE_ONLY) {
      expect(buildPilotFacts(slug, airportFile, accessFile).airport?.source, slug).toBe("nps_directions_2026-12-16");
      expect(tableSlugs.has(slug), slug).toBe(false);
    }
  });
});

describe("pilot-wave-4 generated text", () => {
  for (const slug of ALL) {
    it(`${slug}: title/description limits and no vehicle or campground claim the data does not back`, () => {
      const facts = buildPilotFacts(slug, airportFile, accessFile);
      const view = parkFactsFor(slug, new Date("2026-12-16"));
      const flags = pilotContentFlags(slug, "road", facts, view);
      if (NON_ROAD.includes(slug)) expect(flags.hasCarRental || flags.hasRvRental).toBe(false);
      if (NO_CAMPGROUND_LIST.includes(slug)) expect(flags.hasCampgrounds).toBe(false);
      expect(flags.hasRvRental).toBe(false); // no wave-4 park has a sourced RV length fact
      for (const locale of ["en", "de", "fr"] as const) {
        const t = pilotSearchText(slug, { parkName: displayName(slug), airportIata: facts.airport?.iata ?? null, airportName: facts.airport?.name ?? null, dayCount: null, ...flags }, locale);
        if (NO_AIRPORT.includes(slug)) { expect(t).toBeNull(); } else {
          expect(t!.title.length).toBeLessThanOrEqual(60);
          expect(t!.description.length).toBeGreaterThanOrEqual(70);
          expect(t!.description.length).toBeLessThanOrEqual(160);
          expect(`${t!.title} ${t!.description}`).not.toMatch(BAD);
          expect(`${t!.title} ${t!.description}`).not.toMatch(/\bRV\b|Wohnmobil|camping-car/);
        }
        const faqs = pilotGeneratedFaqs({ parkName: displayName(slug), npsUrl: view?.park.nps_url ?? "", accessRow: facts.accessRow, airport: facts.airport, parkFacts: view, feeKind: flags.feeKind, locale });
        for (const f of faqs) expect(`${f.question} ${f.answer}`).not.toMatch(BAD);
        if (NO_AIRPORT.includes(slug)) expect(faqs.some((f) => /airport|Flughafen|aéroport/i.test(f.question))).toBe(false);
      }
    });
  }
});

describe("pilot-wave-4 rendering", () => {
  it("shows the park's own camping sentence as a quote with its source, in the stays box and Official information", () => {
    const slug = "carlsbad-caverns-national-park";
    const view = parkFactsFor(slug, new Date("2026-12-16"));
    const quote = "Carlsbad Caverns National Park offers no overnight lodging or campgrounds.";
    PATHNAME = `/destinations/${(geo as Record<string, string>)[slug]}/${slug}`;
    const box = renderToStaticMarkup(createElement(InsideThePark, { view }));
    const official = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Carlsbad Caverns National Park", data: null, parkFacts: view }));
    for (const html of [box, official]) {
      expect(html).toContain(quote);
      expect(html).toContain("https://www.nps.gov/cave/planyourvisit/eatingsleeping.htm");
      expect(html).not.toMatch(/Campgrounds listed/);
    }
    PATHNAME = `/de/destinations/${(geo as Record<string, string>)[slug]}/${slug}`;
    const de = renderToStaticMarkup(createElement(InsideThePark, { view }));
    expect(de).toContain(quote);
    expect(de).toContain("(NPS, Englisch)");
    PATHNAME = "/";
  });

  it("free parks whose fees page words it differently still show the verbatim sentence", () => {
    expect(parkFactsFor("biscayne-national-park")?.fees?.no_entrance_pass?.value).toBe("The park has no entrance fees.");
    expect(parkFactsFor("north-cascades-national-park")?.fees?.no_entrance_pass?.value).toBe("There is no fee to enter North Cascades National Park Service Complex.");
    expect(parkFactsFor("isle-royale-national-park")?.fees?.entries[0]?.price.value).toBe("$7.00");
  });
});
