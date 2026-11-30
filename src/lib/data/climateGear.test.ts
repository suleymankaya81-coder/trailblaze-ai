import { describe, expect, it } from "vitest";
import { BAND_CATEGORIES, CATEGORY_PRODUCT, MISSING_CATEGORIES, bandReason, gearBands } from "./climateGear";
import type { PlaceClimate } from "@/lib/climate/placeClimate";

const clim = (high: number, low: number, mm: number, overrides: Partial<{ high: number; low: number; precipMm: number }>[] = []): PlaceClimate => ({
  months: Array.from({ length: 12 }, (_, i) => ({ high, low, precipMm: mm, daylightH: 12, ...overrides[i] })),
  period: "2001-2025", attribution: "", dataReference: "", gridElevationM: 100,
});

describe("climate bands (used by the trip-gear picker)", () => {
  it("warm needs highs ≥ 24 °C and no month with a low ≤ 0 °C", () => {
    expect(gearBands(clim(28, 15, 60), "road")).toEqual(["warm"]);
    expect(gearBands(clim(30, 5, 60, [{ low: -2 }]), "road")).toEqual(["cold"]);
  });
  it("wet: any month over 150 mm; boat for ferry access", () => {
    expect(gearBands(clim(18, 8, 40, [{ precipMm: 210 }]), "road")).toEqual(["wet"]);
    expect(gearBands(clim(20, 10, 50), "ferry")).toEqual(["boat"]);
  });
  it("reason lines quote the climate numbers (en/de/fr)", () => {
    expect(bandReason("warm", clim(28.4, 15, 60), "en")).toBe("Warm climate: highs around 28 °C");
    expect(bandReason("wet", clim(18, 8, 40, [{ precipMm: 210 }]), "de")).toBe("Nasse Monate: bis zu 210 mm Niederschlag");
    expect(bandReason("cold", clim(12, 2, 40, [{ low: -9 }]), "fr")).toBe("Nuits froides : minimales jusqu'à −9 °C");
  });
  it("only the categories without a catalog product remain missing (gloves now from the catalog)", () => {
    expect(CATEGORY_PRODUCT.gloves).toBe("48300691324980");
    expect(MISSING_CATEGORIES).toEqual(["light-shirt", "motion-sickness"]);
    expect(Object.values(BAND_CATEGORIES).flat().every((c) => c in CATEGORY_PRODUCT)).toBe(true);
  });
});
