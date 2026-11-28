import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MIN_DISTINCT_CELLS, areaBestTime, areaEligibility, areaSummary } from "./countryBestTime";

const climate = JSON.parse(readFileSync("src/data/climate.json", "utf8"));
const geo = JSON.parse(readFileSync("src/data/destination-geo.json", "utf8"));

describe("country/region best-time model (gated draft)", () => {
  it("is never indexable, never in a sitemap, has no route", () => {
    const a = areaBestTime(geo, climate, "it")!;
    expect([a.indexable, a.inSitemap, a.route, a.basis]).toEqual([false, false, null, "climate averages"]);
    expect(a.children.length).toBe(a.places);
    expect(a.children[0].path).toMatch(/^\/destinations\/it\/[a-z-]+\/[a-z0-9-]+$/);
  });
  it("counts shared grid cells once and requires at least N distinct cells", () => {
    const lu = areaEligibility(geo, climate.places, "lu");
    expect(lu.eligible).toBe(false);
    expect(lu.distinctCells).toBeLessThan(MIN_DISTINCT_CELLS);
    const it_ = areaEligibility(geo, climate.places, "it");
    expect(it_.eligible).toBe(true);
    expect(it_.distinctCells).toBeLessThan(it_.places);
  });
  it("medians sit inside the spread; summaries say climate averages, never a best season", () => {
    const a = areaBestTime(geo, climate, "no")!;
    for (const m of a.months) { expect(m.highP10).toBeLessThanOrEqual(m.high); expect(m.high).toBeLessThanOrEqual(m.highP90); }
    for (const l of ["en", "de", "fr"] as const) {
      const s = areaSummary(a, "Norway", l).join(" ");
      expect(s).not.toMatch(/NaN|undefined|null|best season|verified season|beste Reisezeit|meilleure saison/i);
    }
    expect(areaSummary(a, "Norway", "en")[0]).toMatch(/^Across \d+ places in Norway \(\d+ distinct climate grid cells\), climate averages put the warmest month in (July|August)/);
  });
});
