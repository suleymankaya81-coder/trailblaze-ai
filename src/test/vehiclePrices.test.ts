import { describe, expect, it } from "vitest";
import { estimateFor } from "@/lib/data/servicePhotos";
import { formatPrice } from "@/lib/format/price";
import { vehiclePriceSources } from "@/lib/data/vehiclePricing";
import table from "@/data/vehicle-price-benchmarks.json";

const label = (key: string, slug: string) => formatPrice(estimateFor(key, slug), "en");

describe("country vehicle prices", () => {
  it("shows a country's own sourced car and SUV averages", () => {
    expect(label("standard car", "abel-tasman-national-park")).toBe("Est. from US$47 / day");
    expect(label("suv", "abel-tasman-national-park")).toBe("Est. from US$64 / day");
    expect(label("standard car", "aber-falls")).toBe("Est. from US$33 / day");
  });
  it("shows a campervan price only where the partner's price index covers the country", () => {
    expect(label("rv", "abel-tasman-national-park")).toBe("Est. from US$114 / day");
    expect(label("class c rv", "abercrombie-river-national-park-nsw")).toBe("Est. from US$119 / day");
    for (const slug of ["aiguille-du-midi", "aber-falls", "aeolian-islands"]) expect(label("rv", slug)).toBe("Check for price");
  });
  it("writes Check for price where no source exists, never the US rate", () => {
    for (const slug of ["avala", "black-lake"]) for (const key of ["standard car", "suv", "rv", "small campervan"]) expect(label(key, slug)).toBe("Check for price");
    expect(label("travel trailer", "aeolian-islands")).toBe("Check for price");
    expect(vehiclePriceSources("rs")).toBeNull();
  });
  it("every shown number names its source", () => {
    for (const e of Object.values(table.countries) as { car?: number; suv?: number; rv?: number; carSource?: string; rvSource?: string }[]) {
      if (e.car || e.suv) expect(e.carSource).toMatch(/^https:\/\/www\.kayak\.com\//);
      if (e.rv) expect(e.rvSource).toMatch(/^https:\/\/www\.motorhomerepublic\.com\//);
    }
  });
  it("leaves US and Canadian values unchanged", () => {
    expect(label("standard car", "zion-national-park")).toBe("Est. from US$45 / day");
    expect(label("rv", "zion-national-park")).toBe("Est. from US$150 / day");
    expect(label("standard car", "bay-of-fundy")).toBe("Est. from US$36 / day");
  });
});
