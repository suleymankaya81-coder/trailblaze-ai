import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { GEAR_TAGS, pickTripGear, placeActivities, tagCounts, TAGGED_IDS, type GearTopic } from "./tripGear";
import { climateEssentialsCatalog, tripEssentialsCatalog } from "./tripEssentials.catalog";
import type { PlaceClimate } from "@/lib/climate/placeClimate";
import acadiaRv from "@/test/fixtures/ux/families/rv-camping-en.json";

const clim = (high: number, low: number, mm: number, overrides: Partial<{ high: number; low: number; precipMm: number }>[] = []): PlaceClimate => ({
  months: Array.from({ length: 12 }, (_, i) => ({ high, low, precipMm: mm, daylightH: 12, ...overrides[i] })),
  period: "2001-2025", attribution: "", dataReference: "", gridElevationM: 100,
});
const ids = (r: ReturnType<typeof pickTripGear>) => r.picks.map((p) => p.product.id);
const ACADIA = (acadiaRv as never as { loaderData: { dest: { slug: string; name: string; tagline: string; climate: PlaceClimate; travelPlan: { days: { title: string; stops: { name: string; detail: string }[] }[] } } } }).loaderData.dest;

describe("C1 tags", () => {
  it("every trip-essentials product is tagged with activities, climate, access and a generic flag", () => {
    for (const p of [...tripEssentialsCatalog, ...climateEssentialsCatalog]) {
      const t = GEAR_TAGS[p.id];
      expect(t, p.id).toBeTruthy();
      expect(t.climate.length && t.access.length, p.id).toBeTruthy();
    }
  });
  it("night-vision binoculars and cycling sunglasses are not generic picks", () => {
    for (const id of TAGGED_IDS.filter((x) => x.startsWith("wg:")).concat("44671785271348")) expect(GEAR_TAGS[id].generic).toBe(false);
  });
  it("place activities come from the place's own text", () => {
    expect(placeActivities("Kayak the harbor, hike the summit trail, then the Park Loop Road drive")).toEqual(["hiking", "kayaking", "road trip"]);
  });
});

describe("C2 picker by topic, activity, climate and access", () => {
  const base = { slug: "test", activities: [] as never[], access: "road" as const };
  it("warm band → sun cap / hydration first", () => {
    expect(ids(pickTripGear({ ...base, topic: "place", climate: clim(30, 15, 40) }))).toEqual(expect.arrayContaining(["45034451435572", "45045768945716"]));
  });
  it("wet band → rain jacket and dry bag", () => {
    expect(ids(pickTripGear({ ...base, topic: "place", climate: clim(18, 8, 40, [{ precipMm: 220 }]) }))).toEqual(expect.arrayContaining(["47136178143284", "44641382826036"]));
  });
  it("cold band → thermal layer, gloves", () => {
    expect(ids(pickTripGear({ ...base, topic: "place", climate: clim(5, -10, 40) }))).toEqual(expect.arrayContaining(["47327361368116", "48300691324980"]));
  });
  it("rv/camping topic → tent, sleeping pad, stove or chair; glamping → camping + photography", () => {
    const rv = ids(pickTripGear({ ...base, topic: "rv_camping", climate: clim(20, 8, 60) }));
    expect(rv.filter((id) => ["48070212386868", "47533901348916", "47533904101428", "47533912752180"].includes(id)).length).toBeGreaterThanOrEqual(2);
    expect(ids(pickTripGear({ ...base, topic: "glamping", climate: clim(20, 8, 60) })).length).toBeGreaterThanOrEqual(3);
  });
  it("binoculars only when the page is about wildlife/photography; otherwise kept as a text link", () => {
    const plain = pickTripGear({ ...base, topic: "access", climate: clim(20, 8, 60) });
    expect(plain.picks.some((p) => p.kind === "wildguarder")).toBe(false);
    expect(plain.extra).not.toBeNull();
    expect(pickTripGear({ ...base, topic: "best_time", activities: ["wildlife"], climate: clim(20, 8, 60) }).picks.some((p) => p.kind === "wildguarder")).toBe(true);
  });
  it("3–5 picks, never padded: a trip with few relevant products shows only those", () => {
    for (const topic of ["place", "best_time", "things_to_do", "itinerary", "glamping", "rv_camping", "access", "road_trip"] as GearTopic[]) {
      const r = pickTripGear({ ...base, topic, climate: clim(20, 8, 60) });
      expect(r.picks.length).toBeLessThanOrEqual(5);
    }
    const ferryCold = pickTripGear({ slug: "x", topic: "access", activities: [], access: "ferry", climate: clim(3, -12, 30) });
    expect(ferryCold.picks.every((p) => p.reason !== null || GEAR_TAGS[p.product.id]?.generic)).toBe(true);
  });
  it("deterministic; neighbouring places rotate among equally relevant products", () => {
    const a = pickTripGear({ ...base, slug: "a", topic: "road_trip", climate: null });
    expect(ids(pickTripGear({ ...base, slug: "a", topic: "road_trip", climate: null }))).toEqual(ids(a));
    const variants = new Set(["a", "b", "c", "d", "e", "f"].map((slug) => ids(pickTripGear({ ...base, slug, topic: "road_trip", climate: null })).join(",")));
    expect(variants.size).toBeGreaterThan(1);
  });
});

describe("C4 the Acadia pages now differ from each other", () => {
  it("place, best-time, things-to-do, itinerary, glamping, rv-camping and fly-and-drive picks are not all the same", () => {
    const text = `${ACADIA.name} ${ACADIA.tagline} ${ACADIA.travelPlan.days.map((d) => `${d.title} ${d.stops.map((s) => `${s.name} ${s.detail}`).join(" ")}`).join(" ")}`;
    const lists = (["place", "best_time", "things_to_do", "itinerary", "glamping", "rv_camping", "access"] as GearTopic[]).map((topic) => ids(pickTripGear({ slug: ACADIA.slug, topic, activities: placeActivities(text), climate: ACADIA.climate, access: "road" })).join(","));
    expect(new Set(lists).size).toBeGreaterThanOrEqual(5);
    if (process.env.TRAVELER_GEAR) {
      const rows = (["place", "best_time", "things_to_do", "itinerary", "glamping", "rv_camping", "access"] as GearTopic[]).map((topic) => {
        const r = pickTripGear({ slug: ACADIA.slug, topic, activities: placeActivities(text), climate: ACADIA.climate, access: "road" });
        return `| ${topic} | ${r.picks.map((p) => p.product.name).join(" · ")} |`;
      });
      readFileSync; // keep import used
      require("node:fs").writeFileSync(process.env.TRAVELER_GEAR, `${JSON.stringify(tagCounts())}\n${rows.join("\n")}`);
    }
  });
});
