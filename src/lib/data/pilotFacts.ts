/**
 * pilot-wave-1: the two stored facts a trust-pilot place page's generated title and FAQs are built from --
 * this park's row in src/data/airport-park.json (airport + estimate band, or official NPS miles) and its row in
 * src/data/access-rules.json (entry rule, season, source). Both are small, already-reviewed static files;
 * this module is browser-safe (types + the pure builder), the raw files are read only by
 * pilotFacts.server.ts. Computed for every destination (cheap, synchronous, no DB) so DestinationView has
 * it ready whether or not the slug turns out to be a trust-pilot park.
 *
 * pilot-wave-1-fix: also the small derived flags (pilotFeeKind, pilotHasLodging, pilotContentFlags) that
 * decide which parts of the generated title/description/FAQs a given park is allowed to mention -- every
 * part not backed by this park's own data, or not actually rendered on its page, is dropped rather than
 * assumed true for every pilot park the way Yellowstone's first draft did.
 */
import { rowForSlug, type AccessRow, type AccessRulesFile } from "./accessRules";
import type { AirportParkFile, DriveSource } from "./airportPark";
import { vehicleBlocks } from "./placeChrome";
import { hasSourcedRvData, type ParkFactsView } from "./parkFacts";

export type PilotAirportFact = {
  iata: string;
  name: string;
  minutes: number | null;
  source: DriveSource;
  distanceMiles?: number | null;
  sourceUrl?: string | null;
  endpoint?: string | null;
};

export type PilotFactsBundle = {
  airport: PilotAirportFact | null;
  accessRow: AccessRow | null;
};

export function buildPilotFacts(slug: string, airportFile: AirportParkFile, accessFile: AccessRulesFile): PilotFactsBundle {
  const airportRow = airportFile.parks.find((p) => p.slug === slug) ?? (airportFile.page_only ?? []).find((p) => p.slug === slug) ?? null;
  return {
    airport: airportRow ? {
      iata: airportRow.airport.iata,
      name: airportRow.airport.name,
      minutes: airportRow.airport.minutes,
      source: airportRow.airport.source,
      distanceMiles: airportRow.airport.distance_miles ?? null,
      sourceUrl: airportRow.airport.source_url ?? null,
      endpoint: airportRow.note ?? null,
    } : null,
    accessRow: rowForSlug(slug, accessFile),
  };
}

/**
 * pilot-wave-1-fix: whether this park's entrance charge is a per-vehicle entrance fee, a parking tag (no
 * entrance fee -- Great Smoky Mountains), or nothing sourced at all. Derived only from the access rule's
 * own `rule_type` (never guessed): "parking_tag" wins even when park-facts also has fee-shaped rows (the
 * rows themselves are the parking-tag prices there), and "entrance" only when real fee entries exist.
 *
 * park-facts-wave3: "no_entrance_pass" is its own kind, not folded into "none" -- the park's own fees page
 * states outright that no pass is needed (a real, sourced fact worth showing), which is different from
 * "none" (no fee data at all, nothing to say).
 */
export type PilotFeeKind = "entrance" | "parking_tag" | "no_entrance_pass" | "none";

export function pilotFeeKind(accessRow: AccessRow | null | undefined, parkFacts: ParkFactsView | null | undefined): PilotFeeKind {
  if (accessRow?.entryRule?.rule_type === "parking_tag") return "parking_tag";
  if (parkFacts?.fees?.no_entrance_pass) return "no_entrance_pass";
  if (parkFacts?.fees && parkFacts.fees.entries.length > 0) return "entrance";
  return "none";
}

/** True only when park-facts has at least one sourced in-park lodging name (InsideThePark.tsx's own condition). */
export function pilotHasLodging(parkFacts: ParkFactsView | null | undefined): boolean {
  return !!parkFacts?.lodging && parkFacts.lodging.items.length > 0;
}

/**
 * pilot-wave-1-fix: every data-backed flag the generated title/description/FAQs need, computed once from
 * what the place page actually has and actually renders -- never assumed. `hasCarRental`/`hasRvRental`
 * read the same `vehicleBlocks()` the vehicle-decision card itself renders from (placeChrome.ts), so the
 * generated text can never promise a rental block the page does not show; `hasRvRental` additionally
 * requires a sourced RV/campground-length fact (hasSourcedRvData), so "RV" is never claimed from the
 * rental-link's mere existence alone.
 */
export type PilotContentFlags = {
  hasCarRental: boolean;
  hasRvRental: boolean;
  hasCampgrounds: boolean;
  hasLodging: boolean;
  feeKind: PilotFeeKind;
};

export function pilotContentFlags(
  slug: string,
  accessType: string | null | undefined,
  facts: PilotFactsBundle | null | undefined,
  parkFacts: ParkFactsView | null | undefined,
): PilotContentFlags {
  const blocks = vehicleBlocks(slug, accessType);
  return {
    hasCarRental: blocks.car,
    hasRvRental: blocks.rv && hasSourcedRvData(parkFacts),
    hasCampgrounds: !!parkFacts && parkFacts.campgrounds.length > 0,
    hasLodging: pilotHasLodging(parkFacts),
    feeKind: pilotFeeKind(facts?.accessRow, parkFacts),
  };
}
