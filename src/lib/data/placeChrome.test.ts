import { describe, expect, it } from "vitest";
import access from "@/data/destination-access.json";
import { isFerryDestination, isNonRoadDestination } from "./destinationAccess";
import { accessCard, accessKind, answerChips, climateChips, climateHighlights, departurePoint, heroSubtitle, oddLastSpan } from "./placeChrome";
import capri from "@/test/fixtures/ux/capri.json";
import capriDe from "@/test/fixtures/ux/capri-de.json";
import dularcha from "@/test/fixtures/ux/dularcha.json";
import fundy from "@/test/fixtures/ux/fundy.json";
import auyuittuq from "@/test/fixtures/ux/auyuittuq.json";
import type { DestinationView } from "./destinations.functions";

const D = (x: unknown) => (x as { dest: DestinationView }).dest;

describe("A1 access kind = the family eligibility's access decision", () => {
  it("agrees with isNonRoadDestination/isFerryDestination for every reviewed place and stored column value", () => {
    for (const slug of Object.keys(access)) {
      const k = accessKind(slug);
      expect(k === "road").toBe(!isNonRoadDestination(slug));
      expect(k === "ferry").toBe(isFerryDestination(slug));
    }
    for (const col of ["road", "ferry", "fly-in", null]) expect(accessKind("not-reviewed-slug", col)).toBe(col === "ferry" ? "ferry" : col === "fly-in" ? "fly-in" : "road");
  });
  it("subtitle names RVs only for road places (en/de/fr)", () => {
    expect(heroSubtitle("road")).toBe("Trip planner: map, stays & RV rentals");
    expect(heroSubtitle("ferry")).toBe("Trip planner: map, ferry & stays");
    expect(heroSubtitle("fly-in")).toBe("Trip planner: map, transfers & stays");
    expect(heroSubtitle("ferry", "de")).toBe("Reiseplaner: Karte, Fähre & Unterkünfte");
    expect(heroSubtitle("fly-in", "fr")).toBe("Planificateur de voyage : carte, transferts et hébergements");
    for (const l of ["en", "de", "fr"] as const) {
      expect(heroSubtitle("ferry", l)).not.toMatch(/RV|Wohnmobil|camping-car/);
      expect(heroSubtitle("fly-in", l)).not.toMatch(/RV|Wohnmobil|camping-car/);
    }
    expect(accessKind(D(capri).slug, D(capri).accessType)).toBe("ferry");
    expect(accessKind(D(auyuittuq).slug, D(auyuittuq).accessType)).toBe("fly-in");
    expect(accessKind(D(dularcha).slug, D(dularcha).accessType)).toBe("road");
  });
});

describe("A2 How to get there: steps only from stored facts", () => {
  it("Capri: fly to NAP, departure port from the stored note, boat crossing with the stored note", () => {
    const c = accessCard(D(capri), "en");
    expect(c.kind).toBe("ferry");
    expect(c.steps.map((s) => s.title)).toEqual(["Fly to Naples International Airport (NAP)", "Get to the departure port: Naples", "Cross by boat"]);
    expect(c.steps[2].detail).toBe('Wikivoyage: "There are also daily ferries from Naples"');
    expect(c.official?.href).toBe("https://en.wikipedia.org/wiki/Capri");
    expect(c.official?.label).toBe("Check access info · en.wikipedia.org");
    expect(c.short).toBe(false);
  });
  it("German Capri uses the stored German note (Neapel) and German step titles", () => {
    const c = accessCard(D(capriDe), "de");
    expect(c.title).toBe("So kommen Sie hin");
    expect(c.steps[0].title).toBe("Flug nach Naples International Airport (NAP)");
    expect(c.steps.at(-1)?.title).toBe("Überfahrt mit dem Boot");
  });
  it("fly-in: no departure point is invented when the stored note names none", () => {
    const c = accessCard(D(auyuittuq), "en");
    expect(c.kind).toBe("fly-in");
    expect(c.steps.map((s) => s.title)).toEqual(["Fly to Iqaluit Airport (YFB)", "Arrange the final transfer"]);
    expect(c.steps[1].detail).toMatch(/^Access to the trailheads at Overlord/);
  });
  it("thin facts give the short card (no empty step list)", () => {
    const c = accessCard({ slug: "x", accessType: "ferry", airportCode: null, airportName: null, travelPlan: null }, "en");
    expect(c.steps).toEqual([]);
    expect(c.short).toBe(true);
    expect(c.official).toBeNull();
  });
  it("departure point needs a boat word and a capitalised place", () => {
    expect(departurePoint(["There are also daily ferries from Naples"])).toBe("Naples");
    expect(departurePoint(["Hydrofoils leave from Sorrento and Positano."])).toBe("Sorrento");
    expect(departurePoint(["Drive from Naples"])).toBeNull();
    expect(departurePoint([null, ""])).toBeNull();
  });
});

describe("B1/B2 fact chips", () => {
  it("answer chips: airport, drive (road only), days, climate; at most four; missing facts omitted", () => {
    const f = D(fundy);
    const chips = answerChips(f, "en");
    expect(chips.map((c) => c.key)).toEqual(["airport", "drive", "days", "warmest"].filter((k) => k !== "drive" || f.driveMinutes));
    expect(chips.length).toBeLessThanOrEqual(4);
    const c = D(capri);
    expect(answerChips(c, "en").some((x) => x.key === "drive")).toBe(false);
    expect(answerChips({ ...c, airportCode: null, tripDurationDays: null, climate: null }, "en")).toEqual([]);
  });
  it("warmest and driest month come from the climate averages (never 'best time')", () => {
    const c = D(capri);
    const h = climateHighlights(c.climate)!;
    const hi = c.climate!.months.map((m) => m.high), pr = c.climate!.months.map((m) => m.precipMm);
    expect(h.warmest.high).toBe(Math.max(...hi));
    expect(h.driest.precipMm).toBe(Math.min(...pr));
    const chips = climateChips(c.climate, "en");
    expect(chips.map((x) => x.label)).toEqual(["Warmest month", "Driest month"]);
    expect(chips[0].value).toMatch(/^(July|August) · \d+ °C$/);
    expect(climateChips(c.climate, "de")[0].label).toBe("Wärmster Monat");
    expect(climateChips(c.climate, "fr")[1].label).toBe("Mois le plus sec");
    expect(climateChips(c.climate, "en", true)[0].value).toMatch(/°F\)$/);
    for (const l of ["en", "de", "fr"] as const) expect(JSON.stringify(climateChips(c.climate, l))).not.toMatch(/best|beste|meilleur/i);
    expect(climateChips(null, "en")).toEqual([]);
  });
});

describe("B4 odd last day card", () => {
  it("spans the row only for the last card of an odd list", () => {
    expect([0, 1, 2].map((i) => oddLastSpan(i, 3))).toEqual(["", "", "md:col-span-2"]);
    expect([0, 1].map((i) => oddLastSpan(i, 2))).toEqual(["", ""]);
    expect(oddLastSpan(0, 1)).toBe("");
  });
});
