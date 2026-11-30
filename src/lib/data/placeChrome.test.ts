import { describe, expect, it } from "vitest";
import access from "@/data/destination-access.json";
import { isFerryDestination, isNonRoadDestination } from "./destinationAccess";
import { accessCard, accessKind, answerChips, climateChips, climateHighlights, departurePoint, heroSubtitle, isCrossingNote, oddLastSpan, ownNames, vehicleBlocks } from "./placeChrome";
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

describe("fix 1: a departure point is never the place itself (any locale)", () => {
  const capriDest = D(capri);
  it("'boats from Capri to Naples' on the Capri page does not yield Capri; the next named port is used", () => {
    const own = ownNames(capriDest.name, capriDest.aliases);
    expect(own.has("capri")).toBe(true);
    expect(departurePoint(["Boats from Capri to Naples run daily."], own)).toBeNull();
    expect(departurePoint(["Boats from Capri to Naples run daily. Ferries from Sorrento too."], own)).toBe("Sorrento");
    const card = accessCard({ ...capriDest, travelPlan: { ...capriDest.travelPlan!, intel: [{ kind: "access", text: "Boats from Capri return in the evening." }] } }, "en");
    expect(card.steps.map((s) => s.title).join(" | ")).not.toContain("departure port: Capri");
  });
  it("German and French phrasings, with the same guard (aliases, case and accents ignored)", () => {
    const own = ownNames("Île d'Ouessant", ["Ushant"]);
    expect(departurePoint(["Tägliche Fähren ab Neapel"])).toBe("Neapel");
    expect(departurePoint(["Des bateaux au départ de Brest"])).toBe("Brest");
    expect(departurePoint(["Fähren ab Ushant nach Brest"], own)).toBeNull();
    expect(departurePoint(["Traversées depuis ÎLE D'OUESSANT"], ownNames("Île d'Ouessant"))).toBeNull();
    expect(departurePoint(["Navettes depuis Le Conquet"], own)).toBe("Le Conquet");
  });
});

describe("fix 2: the crossing/transfer step only shows a note about the crossing", () => {
  it("a driving note without a boat/transfer word is not shown; the step is omitted", () => {
    const c = accessCard({ slug: "x", name: "X Island", accessType: "ferry", airportCode: "NAP", airportName: "Naples International Airport", travelPlan: { vehicle: "", intel: [{ kind: "access", text: "" }], days: [{ driving: "Allow 2 hours; roads are narrow." }] } }, "en");
    expect(c.steps.map((s) => s.title)).toEqual(["Fly to Naples International Airport (NAP)"]);
  });
  it("falls through to the first stored note that is about the crossing (en/de/fr words)", () => {
    const c = accessCard({ slug: "x", accessType: "fly-in", airportCode: null, airportName: null, travelPlan: { vehicle: "Standard cars are fine.", intel: [], days: [{ driving: "Transfer by floatplane only." }] } }, "en");
    expect(c.steps).toEqual([{ n: 1, title: "Arrange the final transfer", detail: "Transfer by floatplane only." }]);
    for (const t of ["Überfahrt mit der Fähre", "Traversée en bateau", "water taxi daily", "Hydroglisseur l'été", "Wassertaxi ab Hafen"]) expect(isCrossingNote(t)).toBe(true);
    for (const t of ["Allow 2.5 hours; conditions vary.", "Fahrt über die Küstenstraße", "Route côtière étroite", null]) expect(isCrossingNote(t)).toBe(false);
  });
});

describe("fix 3: °F only when the country is known to be the US", () => {
  const c = D(capri);
  it("missing countryCode shows °C only", () => {
    const val = (cc: string | null | undefined) => answerChips({ ...c, countryCode: cc as string }, "en").find((x) => x.key === "warmest")!.value;
    expect(val(undefined)).not.toContain("°F");
    expect(val(null)).not.toContain("°F");
    expect(val("it")).not.toContain("°F");
    expect(val("us")).toContain("°F");
  });
});

describe("fix 4: road subtitle names only the vehicle blocks that render", () => {
  it("RV wording only with the RV block, car wording with only the car block, else map & stays (en/de/fr)", () => {
    expect(heroSubtitle("road", "en", { rv: true, car: true })).toBe("Trip planner: map, stays & RV rentals");
    expect(heroSubtitle("road", "en", { rv: false, car: true })).toBe("Trip planner: map, stays & car rentals");
    expect(heroSubtitle("road", "en", { rv: false, car: false })).toBe("Trip planner: map & stays");
    expect(heroSubtitle("road", "de", { rv: false, car: true })).toBe("Reiseplaner: Karte, Unterkünfte & Mietwagen");
    expect(heroSubtitle("road", "fr", { rv: false, car: false })).toBe("Planificateur de voyage : carte et hébergements");
    expect(heroSubtitle("ferry", "en", { rv: true, car: true })).toBe("Trip planner: map, ferry & stays");
  });
  it("vehicleBlocks is the block's own condition: road + a partner link; never on non-road places", () => {
    expect(vehicleBlocks("x", "road", { car: "https://car", motorhome: "https://rv" })).toEqual({ rv: true, car: true });
    expect(vehicleBlocks("x", "road", { car: "https://car", motorhome: null })).toEqual({ rv: false, car: true });
    expect(vehicleBlocks("x", "road", { car: "", motorhome: "" })).toEqual({ rv: false, car: false });
    expect(vehicleBlocks("x", "ferry", { car: "https://car", motorhome: "https://rv" })).toEqual({ rv: false, car: false });
    expect(vehicleBlocks(D(fundy).slug, D(fundy).accessType)).toEqual({ rv: true, car: true });
  });
});
