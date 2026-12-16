// link-magnet-1: the downloadable CSVs must say exactly what the visible tables say, and the airport
// answers on pilot park pages must link to the full airport table.
import { describe, expect, it } from "vitest";
import accessFile from "@/data/access-rules.json";
import airportFile from "@/data/airport-park.json";
import { buildAccessSections, type AccessRulesFile } from "@/lib/data/accessRules";
import { buildAirportParkRows, type AirportParkFile } from "@/lib/data/airportPark";
import { accessCsv, airportCsv, toCsv } from "@/components/guides/tableCsv";
import { citationHtml } from "@/components/guides/CiteThisData";
import { AIRPORT_TABLE_LINK, pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";

const sections = buildAccessSections({}, accessFile as unknown as AccessRulesFile);
const airports = buildAirportParkRows({}, airportFile as unknown as AirportParkFile);
const parse = (csv: string) => csv.trim().split("\r\n").map((l) => l.slice(1, -1).split('","'));
const parkLabel = (row: (typeof sections.required)[number]) => row.places.map((p) => p.name ?? p.fallbackLabel).join(" & ");

describe("table CSV exports", () => {
  it("quotes every field and neutralises spreadsheet formulas", () => {
    expect(toCsv([['a "b"', "=1+1"]])).toBe('"a ""b""","\'=1+1"\r\n');
  });

  it("entry-rule CSV has one row per table row and never invents a status", () => {
    const tableRows = sections.required.length + sections.conflicting.length + sections.notRequired.length + sections.noneListed.length;
    for (const locale of ["en", "de"] as const) {
      const rows = parse(accessCsv(sections, locale, "https://wildparkroutes.com/no-reservation"));
      expect(rows.length).toBe(tableRows + 1);
      for (const r of rows.slice(1)) expect(r.at(-1)).toBe("https://wildparkroutes.com/no-reservation");
    }
    const en = parse(accessCsv(sections, "en", "x"));
    const byPark = (name: string) => en.find((r) => r[0] === name)!;
    // A park whose pages state no rule stays "Not stated" with no quote -- never "Not required".
    expect(sections.noneListed.length).toBeGreaterThan(0);
    for (const row of sections.noneListed) {
      const line = byPark(parkLabel(row));
      expect(line[1]).toBe("Not stated");
      expect(line[2]).toBe("");
    }
    // A conflict row keeps both quotes and both official links.
    expect(sections.conflicting.length).toBeGreaterThan(0);
    for (const row of sections.conflicting) {
      const line = byPark(parkLabel(row));
      expect(line[1]).toBe("NPS pages disagree");
      expect(line[5]).toMatch(/^https:\/\/www\.nps\.gov\//);
      expect(line[6]).toMatch(/^https:\/\/www\.nps\.gov\//);
    }
  });

  it("airport CSV has one row per park and only the estimate band, never the raw minutes", () => {
    const rows = parse(airportCsv(airports, "en", "https://wildparkroutes.com/airport-to-park"));
    expect(rows.length).toBe(airports.length + 1);
    expect(rows[0]).toContain("Approx. drive (estimate)");
    for (const r of rows.slice(1)) expect(r[4]).toMatch(/–|more than/);
  });

  it("HTML citation is a plain escaped link to the page", () => {
    expect(citationHtml('Rules & "notes"', "https://wildparkroutes.com/no-reservation"))
      .toBe('<a href="https://wildparkroutes.com/no-reservation">Rules &amp; &quot;notes&quot;</a> (WildParkRoutes)');
  });
});

describe("airport answers link to the airport table", () => {
  it("the generated airport answer carries the link", () => {
    const faqs = pilotGeneratedFaqs({
      parkName: "Zion National Park", npsUrl: "https://www.nps.gov/zion/", accessRow: null,
      airport: { iata: "LAS", name: "Harry Reid International", minutes: 160, source: "site_database" },
      parkFacts: null, feeKind: "none", locale: "en",
    });
    expect(faqs).toHaveLength(1);
    expect(faqs[0]!.moreLink).toEqual(AIRPORT_TABLE_LINK);
    expect(AIRPORT_TABLE_LINK.to).toBe("/airport-to-park");
  });
});
