// pilot-wave-1: the three generated, data-only FAQs (entry rule, airport, entrance fee) -- no invented
// wording, and a question whose backing data is missing is simply not included.
import { describe, expect, it } from "vitest";
import accessRulesRaw from "@/data/access-rules.json";
import airportParkRaw from "@/data/airport-park.json";
import { rowForSlug, type AccessRulesFile } from "@/lib/data/accessRules";
import type { AirportParkFile } from "@/lib/data/airportPark";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";

const ACCESS_FILE = accessRulesRaw as unknown as AccessRulesFile;
const AIRPORT_FILE = airportParkRaw as unknown as AirportParkFile;

function airportFor(slug: string) {
  const row = AIRPORT_FILE.parks.find((p) => p.slug === slug);
  return row ? { iata: row.airport.iata, name: row.airport.name, minutes: row.airport.minutes, source: row.airport.source } : null;
}

describe("pilotGeneratedFaqs", () => {
  it("builds exactly three FAQs (entry rule, airport, fee) when all three data sources exist (Acadia)", () => {
    const faqs = pilotGeneratedFaqs({
      parkName: "Acadia",
      npsUrl: "https://www.nps.gov/acad/",
      accessRow: rowForSlug("acadia", ACCESS_FILE),
      airport: airportFor("acadia"),
      parkFacts: parkFactsFor("acadia"),
    });
    expect(faqs).toHaveLength(3);
    expect(faqs.map((f) => f.question)).toEqual([
      "Do I need a reservation to enter Acadia?",
      "Which airport should I fly into for Acadia?",
      "What does it cost to enter Acadia?",
    ]);
    expect(faqs[0].answer).toContain("No —");
    expect(faqs[0].answer).toContain("Vehicle reservations are not required for any other areas of the park");
    expect(faqs[0].sourceUrl).toBe("https://www.nps.gov/acad/planyourvisit/vehicle_reservations.htm");
    expect(faqs[1].answer).toContain("BHB");
    expect(faqs[1].answer).toContain("estimate");
    expect(faqs[2].answer).toMatch(/\$\d/);
  });

  it("shows both quotes, with no single yes/no, for a conflict row (Glacier)", () => {
    const faqs = pilotGeneratedFaqs({
      parkName: "Glacier",
      npsUrl: "https://www.nps.gov/glac/",
      accessRow: rowForSlug("glacier", ACCESS_FILE),
      airport: airportFor("glacier"),
      parkFacts: parkFactsFor("glacier"),
    });
    const entry = faqs.find((f) => f.question.startsWith("Do I need"))!;
    expect(entry.answer).toContain("NPS pages disagree");
    expect(entry.answer).toContain("Glacier National Park requires a vehicle reservation");
    expect(entry.answer).toContain("No vehicle reservations are required in any areas of the park in 2026");
    expect(entry.answer).not.toMatch(/^(yes|no)\s*[—-]/i);
  });

  it("includes the season year in the entry-rule answer when the rule has one", () => {
    const row = rowForSlug("yellowstone", ACCESS_FILE);
    const faqs = pilotGeneratedFaqs({ parkName: "Yellowstone", npsUrl: "https://www.nps.gov/yell/", accessRow: row, airport: airportFor("yellowstone"), parkFacts: parkFactsFor("yellowstone") });
    const entry = faqs.find((f) => f.question.startsWith("Do I need"))!;
    if (row?.entryRule?.season_year != null) expect(entry.answer).toMatch(/\b(in \d{4}|\(\d{4} season\))\b/);
  });

  it("includes no FAQ for a missing data source, and never invents a question", () => {
    const faqs = pilotGeneratedFaqs({ parkName: "Nowhere", npsUrl: "https://www.nps.gov/xxxx/", accessRow: null, airport: null, parkFacts: null });
    expect(faqs).toEqual([]);
  });

  it("never states a single yes/no for a none_listed row without a quote", () => {
    // Petrified Forest is held in needs_review for airport-park.json, but its access-rules row may still
    // exist; the FAQ generator does not require the airport to produce the entry-rule FAQ.
    const row = rowForSlug("petrified-forest-national-park", ACCESS_FILE);
    if (row && !row.conflictRules && row.entryRule?.status === "none_listed") {
      const faqs = pilotGeneratedFaqs({ parkName: "Petrified Forest", npsUrl: "https://www.nps.gov/pefo/", accessRow: row, airport: null, parkFacts: null });
      expect(faqs[0].answer).toContain("Not stated on the NPS pages we read");
    }
  });
});
