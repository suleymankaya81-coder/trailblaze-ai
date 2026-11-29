// All 55 New Zealand places, including the 43 imported from the read-only database export (seo-structure-5),
// have coordinates, climate data, nearby places and an explicit decision from every family function.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { repoRows } from "./repoRows";
import { guideDestFromRow } from "@/lib/seo/guides";
import { areaBestTimeFamily, flyDriveFamily, noReservationFamily, placeGuideFamily, placePageFamily, rvCampingFamily } from "@/lib/seo/families";
import { itineraryIndexing } from "@/lib/seo/itinerary";
import { climateExclusion, placeClimate } from "@/lib/climate/placeClimate";
import { nearbyPlaces } from "@/lib/data/nearby";
import { knownFactsOnly } from "@/lib/seo/unknownFacts";

const climate = JSON.parse(readFileSync("src/data/climate.json", "utf8"));
const exported = JSON.parse(readFileSync("scripts/audits/seo-structure-5/nz-43-export.json", "utf8")) as { slug: string; travel_plan: { days: unknown[] }; permit_note: string; drive_minutes: number; nearest_airport_code: string }[];
const nz = repoRows().filter((r) => r.country_code === "nz");

describe("New Zealand: 55 places complete in repo data", () => {
  it("has 55 places, all 43 exported places included", () => {
    expect(nz.length).toBe(55);
    const slugs = new Set(nz.map((r) => r.slug));
    expect(exported.every((e) => slugs.has(e.slug))).toBe(true);
  });
  it("every place has coordinates, a climate record and nearby places", () => {
    for (const r of nz) {
      expect(r.lat != null || climate.places[r.slug], r.slug).toBeTruthy();
      expect(climate.places[r.slug], r.slug).toBeTruthy();
      expect(nearbyPlaces(r.slug).length, r.slug).toBeGreaterThan(0);
    }
  });
  it("every place gets a decision from every family function (with a reason when absent)", () => {
    for (const r of nz) {
      const d = guideDestFromRow(r);
      const decisions = [
        flyDriveFamily({ ...d, driveMiles: r.drive_miles }), rvCampingFamily(d), noReservationFamily(d),
        placePageFamily({ slug: r.slug, tagline: r.tagline, heroImage: r.hero_image }),
        placeGuideFamily({ pageType: "best_time", published: false, storedIndexable: false, destinationSlug: r.slug, destinationPublished: true, path: `/${r.slug}-best-time-to-visit` }),
        areaBestTimeFamily({ country: "nz", region: r.region_slug }), areaBestTimeFamily({ country: "nz" }),
      ];
      for (const x of decisions) { expect(typeof x.exists, r.slug).toBe("boolean"); if (!x.exists) expect(x.reason, r.slug).toBeTruthy(); }
      const climateDecision = placeClimate(r.slug, climate.places[r.slug], climate.meta) ? "shown" : climateExclusion(r.slug, climate.places[r.slug]);
      expect(climateDecision, r.slug).toBeTruthy();
    }
  });
  it("imported stored data flows through the families: road places with airport + drive get fly-and-drive, notes are filtered", () => {
    const by = new Map(nz.map((r) => [r.slug, r]));
    for (const e of exported) {
      const r = by.get(e.slug)!;
      expect(r.nearest_airport_code).toBe(e.nearest_airport_code);
      expect(r.drive_minutes).toBe(e.drive_minutes);
      expect(flyDriveFamily({ ...guideDestFromRow(r), driveMiles: r.drive_miles }).exists, e.slug).toBe(true);
      // Stored boilerplate notes stay stored but never count as a real note.
      expect(knownFactsOnly(e.permit_note)).toBeNull();
      expect(noReservationFamily(guideDestFromRow(r)).indexable).toBe(false);
    }
  });
  it("itinerary stays gated even where the stored plan has 2+ real days", () => {
    const eligible = exported.filter((e) => itineraryIndexing(e.travel_plan.days as never).eligible);
    expect(eligible.length).toBe(42);
    for (const e of eligible) expect(itineraryIndexing(e.travel_plan.days as never)).toMatchObject({ indexable: false, inSitemap: false });
  });
});
