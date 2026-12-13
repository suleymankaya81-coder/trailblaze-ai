/**
 * Server-only: src/data/airport-park.json (built by scripts/airport-park/build_airport_park.py). Imported
 * only by airportPark.functions.ts and pilotFacts.server.ts, so the raw file never enters a client chunk;
 * a page receives only its own computed AirportParkRow[] (airportPark.ts) or PilotFactsBundle (pilotFacts.ts).
 */
import raw from "@/data/airport-park.json";
import type { AirportParkFile } from "@/lib/data/airportPark";

export function loadAirportParkFile(): AirportParkFile {
  return raw as unknown as AirportParkFile;
}
