// pilot-wave-1: the three generated, data-only FAQs (entry rule, airport, entrance fee) -- no invented
// wording, and a question whose backing data is missing is simply not included.
// pilot-wave-1-fix: answers are now fully localized (en/de/fr), a parking-tag park (Great Smoky Mountains)
// never claims an entrance fee, a park with its own editorial Q&A on the same topic (Yellowstone, Grand
// Canyon) never shows the generated duplicate, and a conflict row (Glacier) carries both source links.
import { describe, expect, it } from "vitest";
import accessRulesRaw from "@/data/access-rules.json";
import airportParkRaw from "@/data/airport-park.json";
import { rowForSlug, type AccessRulesFile } from "@/lib/data/accessRules";
import type { AirportParkFile } from "@/lib/data/airportPark";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import { pilotFeeKind } from "@/lib/data/pilotFacts";

const ACCESS_FILE = accessRulesRaw as unknown as AccessRulesFile;
const AIRPORT_FILE = airportParkRaw as unknown as AirportParkFile;

function airportFor(slug: string) {
  const row = AIRPORT_FILE.parks.find((p) => p.slug === slug);
  return row ? { iata: row.airport.iata, name: row.airport.name, minutes: row.airport.minutes, source: row.airport.source } : null;
}

function faqsFor(slug: string, parkName: string, npsUrl: string, locale: "en" | "de" | "fr" = "en", editorialQuestions: string[] = []) {
  const accessRow = rowForSlug(slug, ACCESS_FILE);
  const parkFacts = parkFactsFor(slug);
  return pilotGeneratedFaqs({
    parkName, npsUrl, accessRow, airport: airportFor(slug), parkFacts,
    feeKind: pilotFeeKind(accessRow, parkFacts), locale, editorialQuestions,
  });
}

describe("pilotGeneratedFaqs", () => {
  it("builds exactly three FAQs (entry rule, airport, fee) when all three data sources exist (Acadia)", () => {
    const faqs = faqsFor("acadia", "Acadia", "https://www.nps.gov/acad/");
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
    expect(faqs[2].answer).toContain("Entrance fees:");
    expect(faqs[2].answer).toMatch(/\$\d/);
  });

  it("shows both quotes and both source links, with no single yes/no, for a conflict row (Glacier)", () => {
    const faqs = faqsFor("glacier", "Glacier", "https://www.nps.gov/glac/");
    const entry = faqs.find((f) => f.question.startsWith("Do I need"))!;
    expect(entry.answer).toContain("NPS pages disagree");
    expect(entry.answer).toContain("Glacier National Park requires a vehicle reservation");
    expect(entry.answer).toContain("No vehicle reservations are required in any areas of the park in 2026");
    expect(entry.answer).not.toMatch(/^(yes|no)\s*[—-]/i);
    expect(entry.sourceUrl).toBeTruthy();
    expect(entry.sourceUrl2).toBeTruthy();
    expect(entry.sourceUrl2).not.toBe(entry.sourceUrl);
  });

  it("includes the season year in the entry-rule answer when the rule has one", () => {
    const row = rowForSlug("yellowstone", ACCESS_FILE);
    const faqs = faqsFor("yellowstone", "Yellowstone", "https://www.nps.gov/yell/");
    const entry = faqs.find((f) => f.question.startsWith("Do I need"))!;
    if (row?.entryRule?.season_year != null) expect(entry.answer).toMatch(/\b(in \d{4}|\(\d{4} season\))\b/);
  });

  it("includes no FAQ for a missing data source, and never invents a question", () => {
    const faqs = pilotGeneratedFaqs({ parkName: "Nowhere", npsUrl: "https://www.nps.gov/xxxx/", accessRow: null, airport: null, parkFacts: null, feeKind: "none", locale: "en" });
    expect(faqs).toEqual([]);
  });

  it("never states a single yes/no for a none_listed row without a quote", () => {
    // Petrified Forest is held in needs_review for airport-park.json, but its access-rules row may still
    // exist; the FAQ generator does not require the airport to produce the entry-rule FAQ.
    const row = rowForSlug("petrified-forest-national-park", ACCESS_FILE);
    if (row && !row.conflictRules && row.entryRule?.status === "none_listed") {
      const faqs = pilotGeneratedFaqs({ parkName: "Petrified Forest", npsUrl: "https://www.nps.gov/pefo/", accessRow: row, airport: null, parkFacts: null, feeKind: "none", locale: "en" });
      expect(faqs[0].answer).toContain("Not stated on the NPS pages we read");
    }
  });

  describe("pilot-wave-1-fix: Great Smoky Mountains has no entrance fee, only a parking tag", () => {
    it("never claims an entrance fee, and states the parking-tag prices instead", () => {
      const faqs = faqsFor("great-smoky-mountains", "Great Smoky Mountains", "https://www.nps.gov/grsm/");
      const fee = faqs.find((f) => f.question.startsWith("What does it cost"))!;
      expect(fee.answer).toContain("No per-vehicle entrance fee.");
      expect(fee.answer).toContain("parking tag");
      expect(fee.answer).not.toContain("Entrance fees:");
      expect(fee.answer).toMatch(/\$\d/);
    });
  });

  describe("pilot-wave-1-fix: dedupe against this park's own editorial Q&A", () => {
    it("Yellowstone: drops the generated entry-rule question (exact-text duplicate of the editorial one)", () => {
      const faqs = faqsFor("yellowstone", "Yellowstone", "https://www.nps.gov/yell/", "en", ["Do I need a reservation to enter Yellowstone?"]);
      expect(faqs.some((f) => f.question.startsWith("Do I need"))).toBe(false);
      expect(faqs.some((f) => f.question.startsWith("Which airport"))).toBe(true);
      expect(faqs.some((f) => f.question.startsWith("What does it cost"))).toBe(true);
    });

    it("Grand Canyon: drops the generated entry-rule question even though the editorial wording is a paraphrase", () => {
      const faqs = faqsFor("grand-canyon", "Grand Canyon", "https://www.nps.gov/grca/", "en", ["Does Grand Canyon entry require a reservation?"]);
      expect(faqs.some((f) => f.question.startsWith("Do I need"))).toBe(false);
      expect(faqs.some((f) => f.question.startsWith("Which airport"))).toBe(true);
    });
  });

  describe("pilot-wave-1-fix: de/fr localization", () => {
    it("Acadia: German and French answers do not fall back to the English wrapper text", () => {
      const en = faqsFor("acadia", "Acadia", "https://www.nps.gov/acad/", "en");
      const de = faqsFor("acadia", "Acadia", "https://www.nps.gov/acad/", "de");
      const fr = faqsFor("acadia", "Acadia", "https://www.nps.gov/acad/", "fr");
      for (let i = 0; i < en.length; i++) {
        expect(de[i].question, en[i].question).not.toBe(en[i].question);
        expect(fr[i].question, en[i].question).not.toBe(en[i].question);
        expect(de[i].answer, en[i].answer).not.toBe(en[i].answer);
        expect(fr[i].answer, en[i].answer).not.toBe(en[i].answer);
      }
      // The quoted NPS sentence itself stays in English even on de/fr pages (never translate an official quote).
      expect(de[0].answer).toContain("Vehicle reservations are not required for any other areas of the park");
      expect(de[0].answer).toContain("Englisch");
      expect(fr[0].answer).toContain("Vehicle reservations are not required for any other areas of the park");
      expect(fr[0].answer).toContain("anglais");
    });
  });
});
