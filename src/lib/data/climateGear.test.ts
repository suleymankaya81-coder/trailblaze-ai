import { describe, expect, it } from "vitest";
import { BAND_CATEGORIES, CATEGORY_PRODUCT, MISSING_CATEGORIES, bandReason, gearBands, pickClimateGear } from "./climateGear";
import { climateEssentialsCatalog, tripEssentialsCatalog } from "./tripEssentials.catalog";
import { selectTripEssentials } from "./tripEssentials";
import type { PlaceClimate } from "@/lib/climate/placeClimate";
import capri from "@/test/fixtures/ux/capri.json";
import dularcha from "@/test/fixtures/ux/dularcha.json";
import auyuittuq from "@/test/fixtures/ux/auyuittuq.json";

// Synthetic 12-month climates for each band (only the numbers the rules read).
const clim = (high: number, low: number, mm: number, overrides: Partial<{ high: number; low: number; precipMm: number }>[] = []): PlaceClimate => ({
  months: Array.from({ length: 12 }, (_, i) => ({ high, low, precipMm: mm, daylightH: 12, ...overrides[i] })),
  period: "2001-2025", attribution: "", dataReference: "", gridElevationM: 100,
});
const ctx = { slug: "test-place", name: "Test Place" };
const ids = (r: ReturnType<typeof pickClimateGear>) => r.picks.map((p) => p.product.id);

describe("D4 climate gear picker", () => {
  it("warm: highs ≥ 24 °C and no month with a low ≤ 0 °C → sun hat, 2 L hydration (light shirt missing)", () => {
    const r = pickClimateGear(ctx, clim(28, 15, 60), "road");
    expect(r.bands).toEqual(["warm"]);
    expect(ids(r).slice(0, 2)).toEqual([CATEGORY_PRODUCT["sun-hat"], CATEGORY_PRODUCT.hydration]);
    expect(r.missing).toEqual(["light-shirt"]);
    expect(bandReason("warm", clim(28.4, 15, 60), "en")).toBe("Warm climate: highs around 28 °C");
  });
  it("warm needs no cold month: 30 °C summers with frost are not 'warm'", () => {
    expect(gearBands(clim(30, 5, 60, [{ low: -2 }]), "road")).toEqual(["cold"]);
  });
  it("wet: any month over 150 mm → rain jacket, dry bag", () => {
    const r = pickClimateGear(ctx, clim(18, 8, 40, [{ precipMm: 210 }]), "road");
    expect(r.bands).toEqual(["wet"]);
    expect(ids(r).slice(0, 2)).toEqual([CATEGORY_PRODUCT["rain-jacket"], CATEGORY_PRODUCT["dry-bag"]]);
    expect(bandReason("wet", clim(18, 8, 40, [{ precipMm: 210 }]), "de")).toBe("Nasse Monate: bis zu 210 mm Niederschlag");
  });
  it("cold: coldest low ≤ 0 °C → thermal layer (gloves missing)", () => {
    const r = pickClimateGear(ctx, clim(12, 2, 40, [{ low: -9 }]), "road");
    expect(r.bands).toEqual(["cold"]);
    expect(ids(r)[0]).toBe(CATEGORY_PRODUCT["thermal-layers"]);
    expect(r.missing).toEqual(["gloves"]);
    expect(bandReason("cold", clim(12, 2, 40, [{ low: -9 }]), "fr")).toBe("Nuits froides : minimales jusqu'à −9 °C");
  });
  it("island/boat access → dry bag (motion-sickness aid missing from the catalog)", () => {
    const r = pickClimateGear(ctx, clim(20, 10, 50), "ferry");
    expect(r.bands).toEqual(["boat"]);
    expect(ids(r)[0]).toBe(CATEGORY_PRODUCT["dry-bag"]);
    expect(r.missing).toEqual(["motion-sickness"]);
  });
  it("no band: the place's current generic picks (four ROCKBROS + the WILDGUARDER binocular)", () => {
    const r = pickClimateGear(ctx, clim(18, 6, 50), "road");
    const g = selectTripEssentials(ctx);
    expect(r.bands).toEqual([]);
    expect(ids(r)).toEqual([...g.products.map((p) => p.id), g.binocular.id]);
    expect(r.extra).toBeNull();
  });
  it("always five picks, only catalog products, deterministic, and the binocular is never lost", () => {
    const all = new Set([...tripEssentialsCatalog, ...climateEssentialsCatalog].map((p) => p.id));
    for (const c of [clim(28, 15, 60), clim(28, 15, 200), clim(5, -10, 200), clim(18, 6, 50), null]) for (const a of ["road", "ferry", "fly-in"] as const) {
      const r = pickClimateGear(ctx, c, a);
      expect(r.picks).toHaveLength(5);
      expect(new Set(ids(r)).size).toBe(5);
      for (const p of r.picks) if (p.kind === "rockbros") expect(all.has(p.product.id)).toBe(true);
      expect(ids(pickClimateGear(ctx, c, a))).toEqual(ids(r));
      expect(r.picks.some((p) => p.kind === "wildguarder") || r.extra !== null).toBe(true);
    }
  });
  it("sample pages: Queensland (warm, wet) gets no thermal gaiter; Capri (boat) a dry bag; Auyuittuq (cold) a thermal layer", () => {
    const q = (dularcha as never as { dest: { slug: string; name: string; climate: PlaceClimate } }).dest;
    const rq = pickClimateGear({ slug: q.slug, name: q.name }, q.climate, "road");
    expect(rq.bands).toContain("warm");
    expect(ids(rq)).not.toContain("47234906095668");
    const c = (capri as never as { dest: { slug: string; name: string; climate: PlaceClimate } }).dest;
    expect(ids(pickClimateGear({ slug: c.slug, name: c.name }, c.climate, "ferry"))).toContain(CATEGORY_PRODUCT["dry-bag"]);
    const a = (auyuittuq as never as { dest: { slug: string; name: string; climate: PlaceClimate | null } }).dest;
    const ra = pickClimateGear({ slug: a.slug, name: a.name }, a.climate, "fly-in");
    if (a.climate) expect(ids(ra)).toContain(CATEGORY_PRODUCT["thermal-layers"]);
  });
  it("the report lists the categories the catalog lacks", () => {
    expect(MISSING_CATEGORIES).toEqual(["light-shirt", "gloves", "motion-sickness"]);
    expect(Object.values(BAND_CATEGORIES).flat().every((c) => c in CATEGORY_PRODUCT)).toBe(true);
  });
});
