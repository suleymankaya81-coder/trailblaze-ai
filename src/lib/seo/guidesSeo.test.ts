import { describe, expect, it } from "vitest";
import { DESCRIPTION_MAX, TITLE_MAX } from "./routeSeo";
import { noReservationDescription, noReservationTitle, rvCampingDescription, rvCampingTitle } from "./guidesSeo";

const short = { name: "Acadia", airportCode: "BHB", driveMinutes: 25 };
const long = {
  name: "Grand Staircase-Escalante National Monument",
  airportCode: "CDC",
  driveMinutes: 95,
};

describe("RV & camping guide search metadata", () => {
  it("targets the '{name} rv camping' phrase", () => {
    expect(rvCampingTitle(short).toLowerCase()).toContain("acadia rv camping");
    expect(rvCampingDescription(short).toLowerCase()).toContain("rv");
  });

  it("includes the airport drive when known", () => {
    expect(rvCampingDescription(short)).toContain("BHB");
  });

  it("fits limits even with very long destination names", () => {
    expect(rvCampingTitle(long).length).toBeLessThanOrEqual(TITLE_MAX);
    expect(rvCampingDescription(long).length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });

  it("drops the drive segment when no airport", () => {
    const d = rvCampingDescription({ name: "Isle Royale", airportCode: null, driveMinutes: null });
    expect(d).not.toContain("drive from");
  });
});

describe("No-reservation guide search metadata", () => {
  it("targets the '{name} reservations' phrase", () => {
    expect(noReservationTitle(short).toLowerCase()).toContain("acadia reservations");
    expect(noReservationDescription(short).toLowerCase()).toContain("reservation");
  });

  it("fits limits even with very long destination names", () => {
    expect(noReservationTitle(long).length).toBeLessThanOrEqual(TITLE_MAX);
    expect(noReservationDescription(long).length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });
});

import { guideSearchDescription } from "./guidesSeo";

describe("guide search snippets", () => {
  const acadia = { name: "Acadia National Park", region: "Mount Desert Island, Maine", airportCode: "BHB", airportName: "Hancock County-Bar Harbor Airport", driveMinutes: 20, tripDurationDays: "3–4 days", bestSeason: "June – early October" };
  it("open with the searched phrase and close with stored facts", () => {
    const rv = guideSearchDescription(acadia, "rv-camping");
    expect(rv.startsWith("RV camping near Acadia National Park")).toBe(true);
    expect(rv).toContain("Best season: June – early October");
    expect(guideSearchDescription(acadia, "no-reservation").startsWith("Do you need a reservation for Acadia National Park?")).toBe(true);
    const fly = guideSearchDescription(acadia, "fly-and-drive");
    expect(fly).toContain("BHB");
    expect(fly).toContain("20 min");
  });
  it("stays within 70–160 characters for short and very long names", () => {
    const long = { ...acadia, name: "Wrangell–St. Elias National Park and Preserve Backcountry Area", region: "Copper River Valley, Southcentral Alaska" };
    for (const f of [acadia, long, { name: "Zion", airportCode: null, driveMinutes: null }]) {
      for (const family of ["rv-camping", "no-reservation"] as const) {
        const d = guideSearchDescription(f, family);
        expect(d.length).toBeGreaterThanOrEqual(70);
        expect(d.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
      }
    }
  });
  it("leaves out unknown facts: no season, stay or airport is invented", () => {
    const d = guideSearchDescription({ name: "Kozara National Park", airportCode: null, driveMinutes: null, bestSeason: "No verified visitor-season recommendation is available; consult the park authority." }, "rv-camping");
    expect(d).not.toMatch(/season|stay|drive from|verified/i);
  });
});
