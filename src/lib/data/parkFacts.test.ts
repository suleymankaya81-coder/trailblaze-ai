// facts-pilot-1: official park facts schema, storage, freshness and the Acadia snapshot.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { allFacts, campgroundHeading, campgroundSourceKind, entranceFeeDisplay, factDate, feesOneLine, hasSourcedRvData, isFact, paidExtraNote, reservationOneLine, seasonalAccess, sourceHosts, STALE_AFTER_DAYS, toView, validateParkFacts, type ParkFacts } from "./parkFacts";
import { parkFactSlugs, parkFactsFor, staleParkFacts } from "./parkFacts.server";
import geo from "@/data/destination-geo.json";

const DIR = join(process.cwd(), "src/data/park-facts");
const RAW: Record<string, ParkFacts> = Object.fromEntries(readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => [f.replace(/\.json$/, ""), JSON.parse(readFileSync(join(DIR, f), "utf8"))]));
// smokies-merge-1: great-smoky-mountains-national-park's own facts file was removed along with its
// destination-geo.json entry -- it was a second pilot file for the same park's other gateway side, now
// merged into the canonical great-smoky-mountains (same park, one page; see scripts/audits/smokies-merge-1).
// park-facts-wave2-data: 13 more parks' facts files added (see scripts/park-facts/WAVE2.md); none of
// these are added to PLACE_TRUST_PILOT by this change -- having a facts file is necessary but not
// sufficient (the pilot gate also needs the park's own airport-park.json/access-rules.json rows).
// park-facts-crla: Crater Lake's fees now parse (extract.py fix for a season in the fee title); still
// not added to PLACE_TRUST_PILOT by this change.
// park-facts-wave3: 11 more parks' facts files added (see scripts/park-facts/WAVE3.md), 4 of them with the
// new fees.no_entrance_pass fact instead of priced entries; none added to PLACE_TRUST_PILOT by this change.
// park-facts-wave3c: 3 more facts files added (see scripts/park-facts/WAVE3C.md) -- the dena/ever/meve
// parks WAVE3.md listed as "not delivered" (no Recreation.gov campground), now with NPS-camping-page
// campgrounds (name + official_url only, no sites/season/hookups). None added to PLACE_TRUST_PILOT by
// this change -- enabling is explicitly out of scope for this task.
const PILOT = [
  "acadia", "yellowstone", "grand-canyon", "yosemite", "zion", "glacier", "rocky-mountain", "great-smoky-mountains", "grand-teton", "arches-national-park",
  "badlands-national-park", "big-bend-national-park", "bryce-canyon", "canyonlands-national-park", "capitol-reef-national-park", "death-valley-national-park",
  "haleakala-national-park", "joshua-tree", "kings-canyon-national-park", "mount-rainier", "olympic", "sequoia-national-park", "shenandoah",
  "crater-lake-national-park",
  "black-canyon-of-the-gunnison", "congaree-national-park", "great-sand-dunes-national-park", "guadalupe-mountains-national-park",
  "hot-springs-national-park", "indiana-dunes-national-park", "lassen-volcanic-national-park", "mammoth-cave-national-park",
  "pinnacles-national-park", "theodore-roosevelt-national-park", "wind-cave-national-park",
  "denali-national-park", "everglades-national-park", "mesa-verde-national-park",
  // pilot-wave-4 (scripts/park-facts/wave4.py)
  "biscayne-national-park", "carlsbad-caverns-national-park", "cuyahoga-valley-national-park", "hawaii-volcanoes-national-park",
  "kenai-fjords-national-park", "new-river-gorge-national-park", "north-cascades-national-park", "redwood-national-and-state-parks",
  "saguaro-national-park", "voyageurs-national-park", "white-sands-national-park",
  "great-basin-national-park", "petrified-forest-national-park", "wrangell-st-elias-national-park", "padre-island-national-seashore",
  "channel-islands-national-park", "dry-tortugas-national-park", "isle-royale-national-park", "gates-of-the-arctic-national-park",
  "katmai-national-park", "lake-clark-national-park", "glacier-bay-national-park",
];
const DAY = new Date("2026-12-01T12:00:00Z");

describe("A1/A2 schema and storage", () => {
  it("every pilot park has a facts file named after the site slug it is used on", () => {
    expect(Object.keys(RAW).sort()).toEqual([...PILOT].sort());
    expect(parkFactSlugs()).toEqual([...PILOT].sort());
    for (const s of PILOT) expect((geo as Record<string, string>)[s], s).toMatch(/^us\//);
  });
  it("every stored fact has an official source URL, an ISO retrieval date and an extraction marker; validation drops nothing", () => {
    for (const [slug, raw] of Object.entries(RAW)) {
      const v = validateParkFacts(raw)!;
      expect(v, slug).not.toBeNull();
      expect(allFacts(v).length, slug).toBe(allFacts(raw).length);
      expect(v.reservations.length, slug).toBe(raw.reservations.length);
      expect(v.campgrounds.length, slug).toBe(raw.campgrounds.length);
      for (const f of allFacts(raw)) {
        expect(isFact(f), `${slug} ${JSON.stringify(f).slice(0, 120)}`).toBe(true);
        expect(new URL(f.source_url).host).toMatch(/^www\.(nps|recreation)\.gov$/);
      }
    }
  });
  it("A fact without a source URL or retrieval date is never shown", () => {
    const base = structuredClone(RAW.acadia);
    const r = base.reservations[0];
    delete (r.price as Partial<typeof r.price>)!.source_url;
    (r.season as { retrieved_on: string }).retrieved_on = "";
    (base.campgrounds[0].season as { source_url: string }).source_url = "https://example.com/camping";
    const v = validateParkFacts(base)!;
    expect(v.reservations[0].price).toBeUndefined();
    expect(v.reservations[0].season).toBeUndefined();
    expect(v.reservations[0].name?.value).toBe("Cadillac Summit Road Vehicle Reservations");
    expect(v.campgrounds[0].season).toBeUndefined();
    // a reservation without what it covers is dropped as a whole, so no empty row renders
    const noCovers = structuredClone(RAW.acadia);
    delete noCovers.reservations[0].covers;
    expect(validateParkFacts(noCovers)!.reservations).toHaveLength(0);
    // a campground with only a name is not shown
    const bare = structuredClone(RAW.acadia);
    bare.campgrounds = [{ id: "x", name: bare.campgrounds[0].name }];
    expect(validateParkFacts(bare)!.campgrounds).toHaveLength(0);
    expect(validateParkFacts({ schema_version: 2 })).toBeNull();
  });
  it("places without facts get null", () => {
    expect(parkFactsFor("aare-gorge", DAY)).toBeNull();
    expect(parkFactsFor("yosemite-valley", DAY)).toBeNull();
  });
});

describe("park-facts-wave3: fees.no_entrance_pass", () => {
  const noFeeRaw = (): ParkFacts => structuredClone(RAW["congaree-national-park"]);

  it("Congaree's stored fees validate with empty entries and a sourced no_entrance_pass fact", () => {
    const v = validateParkFacts(noFeeRaw())!;
    expect(v.fees?.entries).toEqual([]);
    expect(v.fees?.no_entrance_pass?.value).toBe("An entrance pass is not required to access Congaree National Park.");
    expect(isFact(v.fees?.no_entrance_pass)).toBe(true);
  });

  it("drops no_entrance_pass if it is missing a source URL or retrieval date, same as any other fact", () => {
    const bad = noFeeRaw();
    delete (bad.fees!.no_entrance_pass as Partial<NonNullable<ParkFacts["fees"]>["no_entrance_pass"]>)!.source_url;
    const v = validateParkFacts(bad);
    // entries is still [] and no_entrance_pass is now invalid, so there is nothing left to back a fees block.
    expect(v!.fees).toBeUndefined();
  });

  it("negative: empty entries and no no_entrance_pass must still fail (no silent 'free' fallback)", () => {
    const bad = noFeeRaw();
    delete bad.fees!.no_entrance_pass;
    const v = validateParkFacts(bad);
    expect(v!.fees).toBeUndefined();
  });

  it("feesOneLine returns the verbatim sentence as text, never an empty string or '$0'", () => {
    const v = parkFactsFor("congaree-national-park", DAY)!;
    expect(feesOneLine(v)).toEqual({
      text: "An entrance pass is not required to access Congaree National Park.",
      annual: null,
      source: "https://www.nps.gov/cong/planyourvisit/fees.htm",
    });
  });

  it("entranceFeeDisplay shows the localized word for 'Free' with the sentence as the note, in en/de/fr", () => {
    const v = parkFactsFor("congaree-national-park", DAY)!;
    expect(entranceFeeDisplay(v.fees, "en")).toEqual({ value: "Free", note: "An entrance pass is not required to access Congaree National Park." });
    expect(entranceFeeDisplay(v.fees, "de")?.value).toBe("Kostenlos");
    expect(entranceFeeDisplay(v.fees, "fr")?.value).toBe("Gratuit");
  });

  it("a per-person-only park (Guadalupe Mountains, no vehicle entry) still gets a sensible entrance row", () => {
    const v = parkFactsFor("guadalupe-mountains-national-park", DAY)!;
    const d = entranceFeeDisplay(v.fees, "en");
    expect(d?.value).toBe("Per Person $10.00");
    expect(d?.note).toMatch(/^An entrance fee of \$10 per person/);
  });

  it("a seasonal fee park (Lassen) groups both season prices into a range, same as Crater Lake", () => {
    const v = parkFactsFor("lassen-volcanic-national-park", DAY)!;
    const d = entranceFeeDisplay(v.fees, "en");
    expect(d?.value).toBe("$10.00–$30.00");
    expect(d?.note).toContain("Private Vehicle (Apr 16-Nov 30): $30.00");
    expect(d?.note).toContain("Private Vehicle (Dec 1-Apr 15): $10.00");
  });
});

describe("pilot-wave-3 update B: fees.paid_extra", () => {
  const caveRaw = (): ParkFacts => structuredClone(RAW["mammoth-cave-national-park"]);

  it("Mammoth Cave's stored fees validate with no_entrance_pass and a sourced paid_extra fact", () => {
    const v = validateParkFacts(caveRaw())!;
    expect(v.fees?.no_entrance_pass?.value).toBe("An entrance pass is not required to access Mammoth Cave National Park.");
    expect(v.fees?.paid_extra?.value).toBe("To go into the cave, you must purchase a tour ticket.");
    expect(isFact(v.fees?.paid_extra)).toBe(true);
  });

  it("Wind Cave's stored fees validate the same way, with its own paid_extra sentence", () => {
    const v = validateParkFacts(structuredClone(RAW["wind-cave-national-park"]))!;
    expect(v.fees?.no_entrance_pass?.value).toBe("An entrance pass is not required to access Wind Cave National Park.");
    expect(v.fees?.paid_extra?.value).toBe("To go into the cave, you must purchase a ticket.");
  });

  it("drops paid_extra if it is missing a source URL or retrieval date, same as any other fact", () => {
    const bad = caveRaw();
    delete (bad.fees!.paid_extra as Partial<NonNullable<ParkFacts["fees"]>["paid_extra"]>)!.source_url;
    const v = validateParkFacts(bad);
    expect(v!.fees?.paid_extra).toBeUndefined();
    // the rest of the fees block (no_entrance_pass) still stands -- only the invalid fact is dropped
    expect(v!.fees?.no_entrance_pass?.value).toBe("An entrance pass is not required to access Mammoth Cave National Park.");
  });

  it("negative: paid_extra alone, without no_entrance_pass or entries, is dropped -- it never stands alone", () => {
    const bad = caveRaw();
    delete bad.fees!.no_entrance_pass;
    expect(bad.fees!.entries).toEqual([]);
    const v = validateParkFacts(bad);
    expect(v!.fees).toBeUndefined();
  });

  it("feesOneLine prefers the paid_extra sentence over the no_entrance_pass sentence once both exist", () => {
    const v = parkFactsFor("mammoth-cave-national-park", DAY)!;
    expect(feesOneLine(v)).toEqual({
      text: "To go into the cave, you must purchase a tour ticket.",
      annual: null,
      source: "https://www.nps.gov/maca/planyourvisit/fees.htm",
    });
  });

  it("feesOneLine falls back to the plain no_entrance_pass sentence when there is no paid_extra (Hot Springs)", () => {
    const v = parkFactsFor("hot-springs-national-park", DAY)!;
    expect(feesOneLine(v)?.text).toBe("An entrance pass is not required to access Hot Springs National Park.");
  });

  it("entranceFeeDisplay's note becomes 'No entrance fee. NPS states: \"<paid_extra>\"' once paid_extra exists, in en/de/fr", () => {
    const v = parkFactsFor("mammoth-cave-national-park", DAY)!;
    expect(entranceFeeDisplay(v.fees, "en")).toEqual({
      value: "Free",
      note: 'No entrance fee. NPS states: "To go into the cave, you must purchase a tour ticket."',
    });
    expect(entranceFeeDisplay(v.fees, "de")?.note).toBe('Keine Eintrittsgebühr. Der NPS gibt an: "To go into the cave, you must purchase a tour ticket." (NPS, Englisch)');
    expect(entranceFeeDisplay(v.fees, "fr")?.note).toBe('Pas de frais d\'entrée. Le NPS indique : "To go into the cave, you must purchase a tour ticket." (NPS, anglais)');
  });

  it("entranceFeeDisplay stays unchanged for a no_entrance_pass park without paid_extra (Hot Springs)", () => {
    const v = parkFactsFor("hot-springs-national-park", DAY)!;
    expect(entranceFeeDisplay(v.fees, "en")).toEqual({ value: "Free", note: "An entrance pass is not required to access Hot Springs National Park." });
  });

  it("paidExtraNote is null when fees has no paid_extra fact", () => {
    const v = parkFactsFor("hot-springs-national-park", DAY)!;
    expect(paidExtraNote(v.fees, "en")).toBeNull();
    expect(paidExtraNote(undefined, "en")).toBeNull();
  });
});

describe("park-facts-wave3c: campgrounds with only id + name + official_url", () => {
  it("a campground with only name + official_url validates (Denali, Everglades, Mesa Verde have no sites/season/hookups)", () => {
    for (const slug of ["denali-national-park", "everglades-national-park", "mesa-verde-national-park"]) {
      const v = parkFactsFor(slug, DAY)!;
      expect(v.campgrounds.length, slug).toBeGreaterThan(0);
      for (const c of v.campgrounds) {
        expect(c.name.value, slug).toBeTruthy();
        expect(c.official_url?.value, slug).toBeTruthy();
        expect(c.sites, slug).toBeUndefined();
        expect(c.season, slug).toBeUndefined();
        expect(c.hookups, slug).toBeUndefined();
        expect(c.reservation_system, slug).toBeUndefined();
        expect(c.rv_limit, slug).toBeUndefined();
      }
    }
  });

  it("negative: a campground with only a name (no official_url, no other fact) is still dropped", () => {
    const bare = structuredClone(RAW["denali-national-park"]);
    bare.campgrounds = [{ id: "x", name: bare.campgrounds[0].name }];
    expect(validateParkFacts(bare)!.campgrounds).toHaveLength(0);
  });

  it("negative: an official_url that is not an official host still drops the campground (name alone left)", () => {
    const bad = structuredClone(RAW["denali-national-park"]);
    bad.campgrounds = [{ id: "x", name: bad.campgrounds[0].name, official_url: { value: "https://example.com/camp", source_url: "https://example.com/camp", retrieved_on: "2026-12-15", extraction: "verbatim" } }];
    expect(validateParkFacts(bad)!.campgrounds).toHaveLength(0);
  });

  it("campgroundSourceKind: all-nps.gov campgrounds (Denali) vs all-recreation.gov (Acadia) vs mixed (Yellowstone, which already has 2 nps.gov campgrounds among 12 recreation.gov ones)", () => {
    const denali = parkFactsFor("denali-national-park", DAY)!;
    const acadia = parkFactsFor("acadia", DAY)!;
    const yellowstone = parkFactsFor("yellowstone", DAY)!;
    expect(campgroundSourceKind(denali.campgrounds)).toBe("nps");
    expect(campgroundSourceKind(acadia.campgrounds)).toBe("recreation");
    expect(campgroundSourceKind([])).toBeNull();
    // Yellowstone's Norris and Pebble Creek campgrounds are sourced from nps.gov, the rest from
    // recreation.gov -- a real mixed park, not a synthetic example.
    expect(campgroundSourceKind(yellowstone.campgrounds)).toBe("mixed");
  });

  it("campgroundHeading picks the source-aware EN phrase, never claiming Recreation.gov for NPS-only parks", () => {
    const denali = parkFactsFor("denali-national-park", DAY)!;
    const everglades = parkFactsFor("everglades-national-park", DAY)!;
    const mesaVerde = parkFactsFor("mesa-verde-national-park", DAY)!;
    const acadia = parkFactsFor("acadia", DAY)!;
    const yellowstone = parkFactsFor("yellowstone", DAY)!;
    for (const v of [denali, everglades, mesaVerde]) expect(campgroundHeading(v.campgrounds)).toBe("Campgrounds listed by the National Park Service");
    expect(campgroundHeading(acadia.campgrounds)).toBe("Campgrounds listed on Recreation.gov");
    expect(campgroundHeading(yellowstone.campgrounds)).toBe("Campgrounds");
  });

  it("hasSourcedRvData is false for parks with no rv_limit anywhere (Denali/Everglades/Mesa Verde) -- the pilot's RV/'Car & RV' wording stays off for them", () => {
    for (const slug of ["denali-national-park", "everglades-national-park", "mesa-verde-national-park"]) {
      expect(hasSourcedRvData(parkFactsFor(slug, DAY)), slug).toBe(false);
    }
    // a park whose campgrounds DO carry a sourced rv_limit still returns true (Yellowstone: Grant Village).
    expect(hasSourcedRvData(parkFactsFor("yellowstone", DAY))).toBe(true);
  });
});

describe("C5 freshness", () => {
  it(`facts older than ${STALE_AFTER_DAYS} days are stale; younger are not`, () => {
    const f = validateParkFacts(RAW.acadia)!;
    const checked = Date.parse(toView(f, DAY)!.checkedOn);
    expect(toView(f, new Date(checked + STALE_AFTER_DAYS * 86_400_000))!.stale).toBe(false);
    expect(toView(f, new Date(checked + (STALE_AFTER_DAYS + 1) * 86_400_000))!.stale).toBe(true);
    expect(staleParkFacts(DAY)).toEqual([]);
    expect(staleParkFacts(new Date(checked + 400 * 86_400_000)).map((s) => s.slug)).toEqual([...PILOT].sort());
  });
  it("the checked date is the oldest shown fact's retrieval date", () => {
    const f = structuredClone(RAW.acadia);
    f.campgrounds[1].season!.retrieved_on = "2026-01-02";
    expect(toView(validateParkFacts(f)!, DAY)!.checkedOn).toBe("2026-01-02");
    expect(factDate("2026-11-30")).toBe("Nov 30, 2026");
    expect(sourceHosts(["https://www.recreation.gov/a", "https://www.nps.gov/b"])).toBe("nps.gov / recreation.gov");
  });
});

describe("D2 Acadia snapshot (exactly as extracted from nps.gov / recreation.gov)", () => {
  const v = parkFactsFor("acadia", DAY)!;
  it("Cadillac Summit Road vehicle reservation", () => {
    const r = v.reservations.find((x) => x.id === "cadillac-summit-road")!;
    const val = Object.fromEntries(Object.entries(r).filter(([k]) => k !== "id").map(([k, f]) => [k, (f as { value: unknown }).value]));
    expect(val).toEqual({
      name: "Cadillac Summit Road Vehicle Reservations",
      covers: "Required to drive Cadillac Summit Road",
      season: "Vehicle reservations are required for Cadillac Summit Road from Wed May 20 through Sun Oct 25, 2026.",
      price: "$6.00",
      price_note: "Vehicle reservations are per vehicle, not per person.",
      release: [
        "30 percent of the Cadillac Summit Road Sunrise and Daytime vehicle reservations will be available for purchase at 10 am (ET) 90 days in advance of the reservation date.",
        "70 percent of the Cadillac Summit Road Sunrise and Daytime vehicle reservations will be available for purchase at 10 am (ET) two days in advance of the reservation date.",
      ],
      where_to_book: "https://www.recreation.gov/timed-entry/400000",
      booking_note: "They are not available for purchase at the park.",
      official_url: "https://www.nps.gov/acad/planyourvisit/vehicle_reservations.htm",
      without_reservation: "Vehicle reservations are not required for any other areas of the park, or for visitors who enter the area by foot, bike, or taxi.",
      vehicle_limit: "Vehicles over 21 feet long (including bike racks and hitch attachments), recreation vehicles, and trailers are prohibited on Cadillac Summit Road.",
    });
    expect(r.season!.source_url).toBe("https://www.nps.gov/acad/planyourvisit/vehicle_reservations.htm");
    expect(r.season!.extraction).toBe("verbatim");
    expect(r.price!.source_url).toBe("https://www.nps.gov/acad/planyourvisit/fees.htm");
    expect(r.price!.extraction).toBe("parsed");
  });
  it("Acadia campgrounds", () => {
    const rows = v.campgrounds.map((c) => [c.name.value, c.season?.value ?? null, c.reservation_system?.value ?? null, c.sites?.value ?? null, c.hookups?.value ?? null, c.dump_station?.value ?? null, c.rv_limit?.value ?? null]);
    expect(rows).toEqual([
      ["Blackwoods Campground", "May 1 to Oct 19 @ 10 am (2026)", "Recreation.gov", 281, "No electric sites among the 281 listed sites", "Dump station listed", null],
      ["Duck Harbor Campground", "June 17 to Oct 5 (2026)", null, 5, "No electric sites among the 5 listed sites", null, null],
      ["Seawall Campground", "May 20 to Oct 12 @ 10 am (2026)", "Recreation.gov", 178, "No electric sites among the 178 listed sites", "Dump station listed", "The majority of this family-oriented campground's sites are for small and large tents; some sites can accommodate RVs up to 35 ft. in length."],
      ["Schoodic Woods Campground", "May 20 to Oct 12 @ 10 am (2026)", "Recreation.gov", 90, "79 of 90 listed sites are electric sites", "Dump station listed", null],
    ]);
    expect(v.campgrounds[0].reservation_window!.value).toBe("For Blackwoods campsites, 90 percent of campsites are released six months in advance on the first of each month at 10 am EST.");
    expect(v.campgrounds[0].season!.source_url).toBe("https://www.nps.gov/acad/planyourvisit/hours.htm");
    expect(v.campgrounds[0].official_url!.value).toBe("https://www.recreation.gov/camping/campgrounds/232508");
  });
  it("Acadia fees, access and one-liners", () => {
    expect(feesOneLine(v)).toEqual({ text: "Private Vehicle $35.00 · Motorcycle $30.00 · Per Person $20.00", annual: "$70.00", source: "https://www.nps.gov/acad/planyourvisit/fees.htm" });
    expect(reservationOneLine(v)!.text).toBe("Cadillac Summit Road Vehicle Reservations: Required to drive Cadillac Summit Road");
    expect(seasonalAccess(v).map((a) => a.text.value)).toEqual([
      "Park Loop Road & Paved Roads: open Apr 15, close Dec 1",
      "Free, wheelchair-accessible Island Explorer shuttle buses make regular stops at campgrounds, carriage road entrances and many trailheads. Shuttle service is available from late June to mid-October.",
    ]);
  });
});

describe("A2 no client-bundle leakage", () => {
  const src = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
  const walk = (d: string): string[] => readdirSync(join(process.cwd(), d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(ts|tsx)$/.test(e.name) ? [`${d}/${e.name}`] : []);
  it("only parkFacts.server.ts reads src/data/park-facts, and only server function modules import it", () => {
    const files = walk("src").filter((f) => !f.endsWith(".test.ts") && !f.endsWith(".test.tsx"));
    const readers = files.filter((f) => /data\/park-facts/.test(src(f)) && !/^\s*\/\//.test(src(f)));
    expect(readers.filter((f) => /import\.meta\.glob\(["'][^"']*park-facts|from ["'][^"']*park-facts\//.test(src(f)))).toEqual(["src/lib/data/parkFacts.server.ts"]);
    const importers = files.filter((f) => /from ["']@\/lib\/data\/parkFacts\.server["']/.test(src(f)));
    // access-table-1 removed reservationOverview.functions.ts (the hand-curated 6-park table this parkFacts
    // pilot fed) -- the no-reservation hub's entry/reservation table now reads its own independent,
    // 60-park src/data/access-rules.json via accessRules.server.ts instead, so only the original two
    // importers remain.
    expect(importers.sort()).toEqual(["src/lib/data/destinations.functions.ts", "src/lib/data/nationalParks.functions.ts"]);
    for (const f of importers) expect(f, f).toMatch(/\.functions\.ts$/);
  });
});
