// Trust pilot (owner request 2026-12-11, Yellowstone first): the place page must not contradict itself or show
// unsourced numbers. Expected values come from the owner's list of faults and the stored park-facts file.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/destinations/us/wyoming/yellowstone" } }),
}));

import { OfficialInformation } from "@/components/destination/OfficialInformation";
import { InsideThePark } from "@/components/destination/InsideThePark";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { PLACE_TRUST_PILOT, isTrustPilot, isLeanLayout, LEAN_LAYOUT_EXCLUDED, pilotSearchText } from "@/lib/data/placePilot";
import { bookingPathItems } from "@/lib/bookingPath";
import { getDestinationAnswers } from "@/lib/data/destinationAnswers";
import { estimateFor } from "@/lib/data/servicePhotos";
import { readFileSync } from "node:fs";
import type { OfficialPlace } from "@/lib/official/officialPlace.server";

const view = parkFactsFor("yellowstone", new Date("2026-12-11"));
const page = readFileSync("src/components/destination/DestinationPageView.tsx", "utf8");

describe("place trust pilot", () => {
  it("covers Yellowstone plus waves 1, 2, 3 and 3c (pilot-wave-1, pilot-wave-2, pilot-wave-3, pilot-wave-3c); all wave-3/3c parks enabled", () => {
    expect(PLACE_TRUST_PILOT).toEqual([
      "yellowstone", "yosemite", "zion", "grand-canyon", "glacier", "acadia", "rocky-mountain", "grand-teton", "arches-national-park", "great-smoky-mountains",
      "olympic", "joshua-tree", "bryce-canyon", "mount-rainier", "shenandoah", "haleakala-national-park", "death-valley-national-park",
      "canyonlands-national-park", "capitol-reef-national-park", "sequoia-national-park", "kings-canyon-national-park", "badlands-national-park",
      "big-bend-national-park", "crater-lake-national-park",
      "black-canyon-of-the-gunnison", "congaree-national-park", "great-sand-dunes-national-park", "guadalupe-mountains-national-park",
      "hot-springs-national-park", "indiana-dunes-national-park", "lassen-volcanic-national-park", "mammoth-cave-national-park",
      "pinnacles-national-park", "theodore-roosevelt-national-park", "wind-cave-national-park",
      "denali-national-park", "everglades-national-park", "mesa-verde-national-park",
      // pilot-wave-4 (4A road, 4B page-only airport row, 4C boat/fly-in); Gateway Arch stays out (no sourced camping fact)
      "biscayne-national-park", "carlsbad-caverns-national-park", "cuyahoga-valley-national-park", "hawaii-volcanoes-national-park",
      "kenai-fjords-national-park", "new-river-gorge-national-park", "north-cascades-national-park", "redwood-national-and-state-parks",
      "saguaro-national-park", "voyageurs-national-park", "white-sands-national-park",
      "great-basin-national-park", "petrified-forest-national-park", "wrangell-st-elias-national-park", "padre-island-national-seashore",
      "channel-islands-national-park", "dry-tortugas-national-park", "isle-royale-national-park", "gates-of-the-arctic-national-park",
      "katmai-national-park", "lake-clark-national-park", "glacier-bay-national-park",
    ]);
    expect(PLACE_TRUST_PILOT).toHaveLength(60);
    expect(isTrustPilot("gateway-arch-national-park")).toBe(false);
    expect(isTrustPilot("yosemite")).toBe(true);
    expect(isTrustPilot("crater-lake-national-park")).toBe(true);
    expect(isTrustPilot("congaree-national-park")).toBe(true);
    // re-enabled (update A): NPS's own fees page states outright there are no additional charges at all,
    // including for ranger-led tours -- nothing on the page contradicts "Free".
    expect(isTrustPilot("hot-springs-national-park")).toBe(true);
    // re-enabled (update B): fees.paid_extra now carries each park's own sourced cave-tour-cost sentence,
    // rendered alongside "No entrance fee." everywhere the free-entrance state is shown.
    expect(isTrustPilot("mammoth-cave-national-park")).toBe(true);
    expect(isTrustPilot("wind-cave-national-park")).toBe(true);
    // pilot-wave-3c: the 3 parks whose campgrounds are NPS-camping-page listings, not Recreation.gov.
    expect(isTrustPilot("denali-national-park")).toBe(true);
    expect(isTrustPilot("everglades-national-park")).toBe(true);
    expect(isTrustPilot("mesa-verde-national-park")).toBe(true);
    expect(isTrustPilot("gateway-arch-national-park")).toBe(false);
  });

  it("shows entrance fees and in-park campgrounds on the place page, each with its source line", () => {
    const html = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Yellowstone National Park", data: null, parkFacts: view }));
    expect(html).toContain('data-official="fees"');
    expect(html).toContain("Private Vehicle");
    expect(html).toContain("$35.00");
    expect(html).toContain('data-official="campgrounds"');
    expect(html).toContain("Madison Campground");
    expect(html.match(/data-facts-source/g)?.length).toBe(2);
    // fees come before campgrounds
    expect(html.indexOf('data-official="fees"')).toBeLessThan(html.indexOf('data-official="campgrounds"'));
  });

  it("does not add the blocks to pages outside the pilot (no park-facts passed)", () => {
    expect(renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Yellowstone National Park", data: null }))).toBe("");
  });

  it("lists the nine park lodges from the NPS lodging page, linked only to official pages and without prices", () => {
    expect(view?.lodging?.items.length).toBe(9);
    const html = renderToStaticMarkup(createElement(InsideThePark, { view }));
    expect(html).toContain("Old Faithful Inn");
    expect(html).toContain("https://www.nps.gov/yell/planyourvisit/lodging.htm");
    const hosts = [...html.matchAll(/href="https?:\/\/([^/"]+)/g)].map((m) => m[1]);
    // compact box (round 2): the lodging page and the campground overview page, nothing else
    expect(hosts.length).toBeGreaterThanOrEqual(2);
    expect(hosts.filter((h) => h !== "www.nps.gov" && h !== "www.recreation.gov")).toEqual([]);
    expect(html).not.toMatch(/\$\s?\d/);
  });

  it("never prints the empty budget sentence, a fixed day count or unsourced scores on pilot pages", () => {
    const costs = page.slice(page.indexOf("function TripCosts"), page.indexOf("function FactsChecked"));
    expect(costs).not.toContain("isn't available");
    expect(costs).not.toMatch(/\d+ days/);
    expect(costs).not.toMatch(/total\s*[:=]/i);
    const hero = page.slice(page.indexOf("function Hero"), page.indexOf("return (", page.indexOf("function Hero")));
    for (const label of ["Est. budget", "Scenic score", "Camping score"]) expect(hero).toMatch(new RegExp(`!sourcedOnly &&[^;]*\\n[^;]*${label}`));
  });

  it("shows Harvest Hosts as a membership, not at the RV rental day rate", () => {
    // the fault: the stay card text matched the RV rental estimate (US$150 / day)
    expect(estimateFor("Harvest Hosts stays on the way to Yellowstone National Park RV Park harvest_hosts", "yellowstone")).toMatchObject({ amount: 150, unit: "day" });
    const card = page.slice(page.indexOf("function StayCard"), page.indexOf("3 — TRIP COSTS"));
    expect(card).toMatch(/membership\s*\?\s*<span data-membership-price/);
    expect(card).toContain("Annual membership · see current price");
  });

  it("prices an RV park as a campsite per night and a motorhome per day in the cost box", () => {
    expect(estimateFor("campsite", "yellowstone")).toMatchObject({ amount: 35, unit: "night" });
    expect(estimateFor("class c rv", "yellowstone")).toMatchObject({ amount: 150, unit: "day" });
    expect(page).toContain('offer.partner === "roverpass" ? { estimateKey: "campsite" }');
  });

  // Round 2 (owner request 2026-12-11): vehicle-first page without gear, shorter official blocks, airport/RV search text.
  it("drops the gear step and the gear block on lean pages (every place in every country)", () => {
    expect(bookingPathItems(true, false).map((i) => i.id)).toEqual(["flights", "vehicle", "stays", "tours"]);
    expect(bookingPathItems(true).map((i) => i.id)).toContain("gear");
    expect(page).toContain("{!lean && <TripEssentials");
    expect(isLeanLayout("sedona", "us")).toBe(true);
    expect(isLeanLayout("antelope-canyon", null)).toBe(true);
    expect(isLeanLayout("yellowstone", "us")).toBe(true);
    expect(isLeanLayout("banff", "ca")).toBe(true);
    expect(isLeanLayout("capri", "it")).toBe(true);
    expect(LEAN_LAYOUT_EXCLUDED.size).toBe(0);
    // the hidden stay partners keep a tracked compact link under the map
    expect(page).toContain("PILOT_HIDDEN_STAY_PARTNERS.includes(s.partner ?? \"\") ? <CompactStayLink");
    // no empty budget panel anywhere
    expect(page).not.toContain("function TripBudget");
  });

  it("does not repeat the Harvest Hosts, Campspot and RoverPass cards in the stays section", () => {
    expect(page).toContain('const PILOT_HIDDEN_STAY_PARTNERS = ["harvest_hosts", "campspot", "roverpass"]');
  });

  it("shows the three largest campgrounds first and keeps all 12 in the page behind 'Show all' (never stating the total)", () => {
    const html = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Yellowstone National Park", data: null, parkFacts: view }));
    const cut = html.indexOf("data-campgrounds-more");
    expect(cut).toBeGreaterThan(0);
    const ids = (h: string) => [...h.matchAll(/data-campground="([^"]+)"/g)].map((m) => m[1]);
    const bySites = [...(view?.campgrounds ?? [])].sort((a, b) => Number(b.sites?.value ?? 0) - Number(a.sites?.value ?? 0)).slice(0, 3).map((c) => c.id);
    expect(ids(html.slice(0, cut))).toEqual(bySites);
    expect(view?.campgrounds).toHaveLength(12);
    expect(ids(html)).toHaveLength(12);
    // park-facts-wave2-data: the "show all" label never states a total campground count.
    expect(html).toContain("Show all campgrounds");
    expect(html).not.toMatch(/Show all \d+ campgrounds/);
  });

  it("includes Norris and Pebble Creek with their official sources and retrieval date without claiming an NPS park total", () => {
    for (const [name, id, url] of [
      ["Norris Campground", "norris-campground", "https://www.nps.gov/yell/planyourvisit/norris-campground.htm"],
      ["Pebble Creek Campground", "pebble-creek-campground", "https://www.nps.gov/yell/planyourvisit/pebblecreekcg.htm"],
    ] as const) {
      const campground = view?.campgrounds.find((c) => c.id === id);
      expect(campground?.name).toMatchObject({ value: name, source_url: url, retrieved_on: "2026-12-11" });
      expect(campground?.season).toMatchObject({ value: "Closed", retrieved_on: "2026-12-11" });
      expect(campground?.official_url).toMatchObject({ value: url, source_url: url, retrieved_on: "2026-12-11" });
    }
    expect(view?.campgrounds.find((c) => c.id === "pebble-creek-campground")?.sites?.value).toBe(27);
    const table = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Yellowstone National Park", data: null, parkFacts: view }));
    const pebbleRow = /<tr data-campground="pebble-creek-campground"[\s\S]*?<\/tr>/.exec(table)?.[0] ?? "";
    expect(pebbleRow).toContain("sites listed on nps.gov");
    expect(pebbleRow).not.toContain("sites listed on Recreation.gov");
    const html = renderToStaticMarkup(createElement(InsideThePark, { view }));
    // park-facts-wave2-data: the label names the real source and never a total count.
    // park-facts-wave3c: Yellowstone's campgrounds are a real mix of recreation.gov and nps.gov (Norris,
    // Pebble Creek) sources, so campgroundHeading correctly picks the neutral "Campgrounds" label here,
    // not "...on Recreation.gov" (which would misstate Norris/Pebble Creek's actual source).
    expect(html).toContain("Campgrounds.");
    expect(html).not.toContain("Campgrounds listed on Recreation.gov");
    expect(html).not.toContain("Park campgrounds");
    expect(html).not.toMatch(/Campgrounds\.\s*\d/);
  });

  it("gives every official gallery photo non-empty alt text containing the place name", () => {
    const data: OfficialPlace = {
      fees: null, campgrounds: [], visitorCenters: [],
      media: [
        { url: "https://example.com/uncaptioned.jpg", credit: "NPS", caption: null, alt: null },
        { url: "https://example.com/bison.jpg", credit: "NPS", caption: null, alt: "Bison beside a thermal pool" },
      ],
      sourceName: "National Park Service", attribution: "National Park Service", retrievedOn: "2026-12-08", disagreements: [],
    };
    const html = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Yellowstone National Park", data }));
    const alts = [...html.matchAll(/<img src="[^"]+" alt="([^"]*)"/g)].map((m) => m[1] ?? "");
    expect(alts).toEqual([
      "Official park photo — Yellowstone National Park",
      "Bison beside a thermal pool — Yellowstone National Park",
    ]);
    for (const alt of alts) {
      expect(alt.trim().length).toBeGreaterThan(0);
      expect(alt).toContain("Yellowstone National Park");
    }
  });

  // pilot-wave-1: the airport and RV-camping answers that used to be hand-written here are now generated
  // for every trust-pilot park from stored data (see src/test/pilotFaqs.test.ts) instead of being written
  // per park; destinationAnswers.ts keeps only Yellowstone's 3 pre-existing editorial suggestions.
  it("keeps only Yellowstone's original 3 editorial answers in destinationAnswers.ts (the generated ones live elsewhere)", () => {
    const answers = getDestinationAnswers("yellowstone")?.answers ?? [];
    expect(answers).toHaveLength(3);
    expect(answers.map((a) => a.question)).toEqual([
      "How many days should I spend in Yellowstone?",
      "Which Yellowstone sights fit a three-day trip?",
      "Do I need a reservation to enter Yellowstone?",
    ]);
  });

  it("uses the generated airport and car/RV search title and description, with an input built from real data", () => {
    const input = { parkName: "Yellowstone", airportIata: "BZN", airportName: "Bozeman Yellowstone International Airport", dayCount: 3, hasCarRental: true, hasRvRental: true, hasCampgrounds: true, hasLodging: true, feeKind: "entrance" as const };
    for (const locale of ["en", "de", "fr"] as const) {
      const t = pilotSearchText("yellowstone", input, locale);
      expect(t?.title).toContain("BZN");
      expect(t?.title.length).toBeLessThanOrEqual(60);
      expect(t?.description.length).toBeGreaterThanOrEqual(70);
      expect(t?.description.length).toBeLessThanOrEqual(160);
    }
    expect(pilotSearchText("yellowstone", input, "en")?.title).toContain("RV");
    // No stored airport -> no title (never a half-built one).
    expect(pilotSearchText("yellowstone", { ...input, airportIata: null })).toBeNull();
    // Not a pilot park -> no title, even with a full input.
    expect(pilotSearchText("gateway-arch-national-park", input)).toBeNull();
  });

  it("drops the RV wording from the title/description when the park has no sourced RV/campground-length data", () => {
    const input = { parkName: "Arches", airportIata: "CNY", airportName: "Canyonlands Regional Airport", dayCount: 3, hasCarRental: true, hasRvRental: false, hasCampgrounds: true, hasLodging: false, feeKind: "entrance" as const };
    const t = pilotSearchText("arches-national-park", input);
    expect(t?.title).not.toContain("RV");
    expect(t?.description).not.toContain("RV");
  });

  it("drops car/RV wording entirely when the place page renders no vehicle-decision block at all", () => {
    const input = { parkName: "Arches", airportIata: "CNY", airportName: "Canyonlands Regional Airport", dayCount: null, hasCarRental: false, hasRvRental: false, hasCampgrounds: true, hasLodging: false, feeKind: "entrance" as const };
    const t = pilotSearchText("arches-national-park", input);
    expect(t?.title).not.toContain("Car");
    expect(t?.title).not.toContain("RV");
    expect(t?.description).not.toContain("car rental");
  });

  it("mentions in-park lodges only when park-facts has sourced lodging", () => {
    const base = { airportIata: "BZN", airportName: "Bozeman Yellowstone International Airport", dayCount: 3, hasCarRental: true, hasRvRental: true, hasCampgrounds: true, feeKind: "entrance" as const };
    expect(pilotSearchText("yellowstone", { ...base, parkName: "Yellowstone", hasLodging: true })?.description).toContain("lodges");
    expect(pilotSearchText("yellowstone", { ...base, parkName: "Yellowstone", hasLodging: false })?.description).not.toContain("lodges");
  });

  it("says parking tag fees, never entrance fees, for a parking-tag park (Great Smoky Mountains)", () => {
    const input = { parkName: "Great Smoky Mountains", airportIata: "TYS", airportName: "McGhee Tyson Airport (Knoxville)", dayCount: 3, hasCarRental: true, hasRvRental: false, hasCampgrounds: true, hasLodging: false, feeKind: "parking_tag" as const };
    const t = pilotSearchText("great-smoky-mountains", input);
    expect(t?.description).toContain("parking tag fees");
    expect(t?.description).not.toContain("entrance fees");
  });

  it("omits the fee clause entirely when feeKind is none", () => {
    const input = { parkName: "Yellowstone", airportIata: "BZN", airportName: "Bozeman Yellowstone International Airport", dayCount: 3, hasCarRental: true, hasRvRental: true, hasCampgrounds: true, hasLodging: true, feeKind: "none" as const };
    const t = pilotSearchText("yellowstone", input);
    expect(t?.description).not.toContain("fees");
  });

  describe("pilot-wave-1-fix: no pilot park falls back to English title/description on /de or /fr", () => {
    const PARKS: { slug: string; parkName: string; airportIata: string; airportName: string; hasRv: boolean; feeKind: "entrance" | "parking_tag" }[] = [
      { slug: "yellowstone", parkName: "Yellowstone", airportIata: "BZN", airportName: "Bozeman Yellowstone International Airport", hasRv: true, feeKind: "entrance" },
      { slug: "yosemite", parkName: "Yosemite", airportIata: "FAT", airportName: "Fresno Yosemite International Airport", hasRv: true, feeKind: "entrance" },
      { slug: "zion", parkName: "Zion", airportIata: "SGU", airportName: "St. George Regional Airport", hasRv: true, feeKind: "entrance" },
      { slug: "grand-canyon", parkName: "Grand Canyon", airportIata: "FLG", airportName: "Flagstaff Pulliam Airport", hasRv: true, feeKind: "entrance" },
      { slug: "glacier", parkName: "Glacier", airportIata: "FCA", airportName: "Glacier Park International Airport", hasRv: true, feeKind: "entrance" },
      { slug: "acadia", parkName: "Acadia", airportIata: "BHB", airportName: "Hancock County–Bar Harbor Airport", hasRv: true, feeKind: "entrance" },
      { slug: "rocky-mountain", parkName: "Rocky Mountain", airportIata: "DEN", airportName: "Denver International Airport", hasRv: true, feeKind: "entrance" },
      { slug: "grand-teton", parkName: "Grand Teton", airportIata: "JAC", airportName: "Jackson Hole Airport", hasRv: true, feeKind: "entrance" },
      { slug: "arches-national-park", parkName: "Arches", airportIata: "CNY", airportName: "Canyonlands Regional Airport", hasRv: false, feeKind: "entrance" },
      { slug: "great-smoky-mountains", parkName: "Great Smoky Mountains", airportIata: "TYS", airportName: "McGhee Tyson Airport (Knoxville)", hasRv: false, feeKind: "parking_tag" },
    ];
    for (const p of PARKS) {
      it(p.slug, () => {
        const input = { parkName: p.parkName, airportIata: p.airportIata, airportName: p.airportName, dayCount: 3, hasCarRental: true, hasRvRental: p.hasRv, hasCampgrounds: true, hasLodging: p.slug === "yellowstone", feeKind: p.feeKind };
        const en = pilotSearchText(p.slug, input, "en")!;
        const de = pilotSearchText(p.slug, input, "de")!;
        const fr = pilotSearchText(p.slug, input, "fr")!;
        expect(de.title).not.toBe(en.title);
        expect(de.description).not.toBe(en.description);
        expect(fr.title).not.toBe(en.title);
        expect(fr.description).not.toBe(en.description);
      });
    }
  });
});
