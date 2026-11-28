import { describe, expect, it } from "vitest";
import { bestTimeModel, sanityIssues, type ClimateMeta, type ClimatePlace } from "./bestTime";

const meta: ClimateMeta = {
  source: "NASA POWER Climatology API", apiVersion: "v2.10.2",
  period: "25-year Meteorological and Solar Monthly & Annual Climatologies (January 2001 - December 2025)",
  attribution: "The data was obtained from National Aeronautics and Space Administration (NASA) Langley Research Center's Prediction Of Worldwide Energy Resources (POWER) project funded through the NASA Earth Science Division.",
  dataReference: "The data was obtained from the POWER Project's Climatology v2.10.2 version on 2026/11/28.",
};
// London-like averages (northern temperate).
const highs = [8, 9, 12, 15, 18, 21, 23, 23, 20, 16, 11, 9], lows = [2, 2, 4, 6, 9, 12, 14, 14, 11, 8, 5, 3], rain = [55, 40, 42, 44, 49, 45, 45, 50, 49, 69, 59, 55];
const place: ClimatePlace = { lat: 51.5, lng: -0.1, gridElevationM: 40, months: highs.map((h, i) => ({ mean: (h + lows[i]) / 2, high: h, low: lows[i], recordHigh: null, recordLow: null, precipMm: rain[i], humidity: 80 })) };

describe("best-time data layer (gated)", () => {
  const m = bestTimeModel("Richmond Park", place, meta);
  it("is never indexable and is labelled climate averages", () => {
    expect(m.indexable).toBe(false);
    expect(m.basis).toBe("climate averages");
    expect(m.summary.join(" ")).toMatch(/^Climate averages for Richmond Park \(NASA POWER, January 2001–December 2025\)/);
    expect(m.summary.join(" ")).not.toMatch(/verified|best time to visit is|recommended season/i);
  });
  it("finds warmest/coolest/driest/wettest months and the daylight range", () => {
    expect([m.warmest, m.coolest, m.driest, m.wettest]).toEqual(["July", "January", "February", "October"]);
    expect(m.daylight.shortestMonth).toBe("December");
    expect(m.daylight.longestMonth).toBe("June");
  });
  it("carries the NASA attribution wording", () => {
    expect(m.attribution.reference).toContain("Prediction Of Worldwide Energy Resources (POWER)");
    expect(m.attribution.dataReference).toMatch(/^The data was obtained from the POWER Project's Climatology/);
  });
  it("flags high grid cells and implausible data", () => {
    expect(bestTimeModel("X", { ...place, gridElevationM: 2100 }, meta).caveats[0]).toMatch(/grid cell with a mean elevation of about 2100 m/);
    expect(sanityIssues(place)).toEqual([]);
    expect(sanityIssues({ ...place, lat: -33.9 })).toContain("warmest month outside local summer");
    expect(sanityIssues({ ...place, months: place.months.map((x) => ({ ...x, low: x.high + 1 })) })).toContain("high below low");
  });
});
