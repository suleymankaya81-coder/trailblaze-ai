import { describe, expect, it } from "vitest";
import airportParkRaw from "@/data/airport-park.json";
import accessRulesRaw from "@/data/access-rules.json";
import type { AirportParkFile } from "@/lib/data/airportPark";
import type { AccessRulesFile } from "@/lib/data/accessRules";
import { buildPilotFacts } from "@/lib/data/pilotFacts";
import { pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";

const AIRPORTS = airportParkRaw as unknown as AirportParkFile;
const ACCESS = accessRulesRaw as unknown as AccessRulesFile;

const EXPECTED = {
  "great-basin-national-park": {
    iata: "SLC", name: "Salt Lake City International Airport", minutes: null, miles: 234,
    endpoint: "Great Basin National Park", source: "https://www.nps.gov/grba/planyourvisit/directions.htm",
    answer: "Salt Lake City International Airport (SLC): NPS gives 234 miles to Great Basin National Park; no drive time is stated.",
  },
  "petrified-forest-national-park": {
    iata: "ABQ", name: "Albuquerque International Sunport", minutes: null, miles: 204,
    endpoint: "I-40 Exit 311", source: "https://www.nps.gov/pefo/planyourvisit/directions.htm",
    answer: "Albuquerque International Sunport (ABQ): NPS gives 204 miles to I-40 Exit 311; no drive time is stated.",
  },
  "wrangell-st-elias-national-park": {
    iata: "ANC", name: "Ted Stevens Anchorage International Airport", minutes: null, miles: 200,
    endpoint: "Wrangell-St. Elias Visitor Center", source: "https://www.nps.gov/wrst/planyourvisit/directions.htm",
    answer: "Ted Stevens Anchorage International Airport (ANC): NPS gives 200 miles to Wrangell-St. Elias Visitor Center; no drive time is stated.",
  },
  "padre-island-national-seashore": {
    iata: "CRP", name: "Corpus Christi International Airport", minutes: 45, miles: 38,
    endpoint: "Malaquite Visitor Center", source: "https://www.nps.gov/pais/planyourvisit/directions.htm",
    answer: "Corpus Christi International Airport (CRP): NPS states 45 minutes and 38 miles from Malaquite Visitor Center.",
  },
} as const;

describe("owner-approved NPS airport corrections (2026-12-16)", () => {
  it("stores exactly the official airport, miles, endpoint and source; missing NPS times stay null", () => {
    const pageOnly = AIRPORTS.page_only ?? [];
    expect(pageOnly.map((r) => r.slug).sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const row of pageOnly) {
      const expected = EXPECTED[row.slug as keyof typeof EXPECTED];
      expect(expected, row.slug).toBeTruthy();
      expect(row.airport.iata).toBe(expected.iata);
      expect(row.airport.name).toBe(expected.name);
      expect(row.airport.minutes).toBe(expected.minutes);
      expect(row.airport.distance_miles).toBe(expected.miles);
      expect(row.airport.source).toBe("nps_directions_2026-12-16");
      expect(row.airport.source_url).toBe(expected.source);
      expect(row.airport.retrieved_on).toBe("2026-12-16");
      expect(row.note).toBe(expected.endpoint);
    }
  });

  for (const [slug, expected] of Object.entries(EXPECTED)) {
    it(`${slug}: visible answers use NPS values and never invent a time band`, () => {
      const facts = buildPilotFacts(slug, AIRPORTS, ACCESS);
      expect(facts.airport).toMatchObject({
        iata: expected.iata, minutes: expected.minutes, distanceMiles: expected.miles,
        sourceUrl: expected.source, endpoint: expected.endpoint,
      });
      for (const locale of ["en", "de", "fr"] as const) {
        const faqs = pilotGeneratedFaqs({
          parkName: expected.endpoint, npsUrl: "https://www.nps.gov/", accessRow: null,
          airport: facts.airport, parkFacts: null, feeKind: "none", locale,
        });
        expect(faqs).toHaveLength(1);
        const answer = faqs[0]!.answer;
        expect(faqs[0]!.sourceUrl).toBe(expected.source);
        expect(answer).toContain(expected.iata);
        expect(answer).toContain(String(expected.miles));
        expect(answer).not.toMatch(/estimate|Schätzung|estimation/i);
        expect(answer).not.toMatch(/CDC|GUP|GKN|181|81 minutes|239|85 minutes/);
        if (locale === "en") expect(answer).toBe(expected.answer);
        if (locale === "de") expect(answer).not.toMatch(/NPS gives|NPS states|no drive time/);
        if (locale === "fr") expect(answer).not.toMatch(/NPS gives|NPS states|no drive time/);
        if (expected.minutes == null) expect(answer).not.toMatch(/\d+\s*(?:min|minutes|Minuten)/i);
      }
    });
  }
});
