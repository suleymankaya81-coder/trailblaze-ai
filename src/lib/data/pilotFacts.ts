/**
 * pilot-wave-1: the two stored facts a trust-pilot place page's generated title and FAQs are built from --
 * this park's row in src/data/airport-park.json (airport + estimate band) and its row in
 * src/data/access-rules.json (entry rule, season, source). Both are small, already-reviewed static files;
 * this module is browser-safe (types + the pure builder), the raw files are read only by
 * pilotFacts.server.ts. Computed for every destination (cheap, synchronous, no DB) so DestinationView has
 * it ready whether or not the slug turns out to be a trust-pilot park.
 */
import { rowForSlug, type AccessRow, type AccessRulesFile } from "./accessRules";
import type { AirportParkFile, DriveSource } from "./airportPark";

export type PilotAirportFact = { iata: string; name: string; minutes: number; source: DriveSource };

export type PilotFactsBundle = {
  airport: PilotAirportFact | null;
  accessRow: AccessRow | null;
};

export function buildPilotFacts(slug: string, airportFile: AirportParkFile, accessFile: AccessRulesFile): PilotFactsBundle {
  const airportRow = airportFile.parks.find((p) => p.slug === slug) ?? null;
  return {
    airport: airportRow ? { iata: airportRow.airport.iata, name: airportRow.airport.name, minutes: airportRow.airport.minutes, source: airportRow.airport.source } : null,
    accessRow: rowForSlug(slug, accessFile),
  };
}
