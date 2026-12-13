/**
 * Server-only: reads src/data/airport-park.json and src/data/access-rules.json (both already read
 * elsewhere via airportPark.server.ts/accessRules.server.ts) to build one place's pilotFacts bundle.
 * Imported only by destinations.functions.ts, so neither raw file enters a client chunk through this path.
 */
import { loadAirportParkFile } from "./airportPark.server";
import { loadAccessRulesFile } from "./accessRules.server";
import { buildPilotFacts, type PilotFactsBundle } from "./pilotFacts";

export function pilotFactsFor(slug: string): PilotFactsBundle {
  return buildPilotFacts(slug, loadAirportParkFile(), loadAccessRulesFile());
}
