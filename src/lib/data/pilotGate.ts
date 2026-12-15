/**
 * pilot-wave-1: the trust pilot's completeness gate. A park may only be added to PLACE_TRUST_PILOT (and
 * the two wave2/wave3 placeholders in placePilot.ts) once it passes this. Four criteria are checkable
 * offline, straight from this repo's own data files, and are hard requirements -- missing any one of them
 * would otherwise force an invented airport, entry rule, fee or campground claim on the page:
 *   (a) a row in src/data/airport-park.json
 *   (b) a row in src/data/access-rules.json
 *   (c) sourced fee data in src/data/park-facts/<slug>.json -- non-empty fee entries, OR (park-facts-wave3)
 *       a sourced `no_entrance_pass` fact: the park's own fees page stating outright that no pass is
 *       needed is just as real/complete a fee fact as a priced entry, never treated as "missing"
 *   (d) at least one sourced campground in the same file
 * The fifth, "at least one official photo available" (official_media_public, a live Supabase table), needs
 * a database this sandbox cannot reach -- see scripts/audits/pilot-wave-1/report.md. It is reported, never
 * guessed, and does not block a park on its own: the page already renders nothing when a pilot park turns
 * out to have no official photo (same graceful handling every other US park page already relies on), so an
 * unverified photo check is a soft signal, not a reason to invent a pass/fail.
 */
import { rowForSlug, type AccessRulesFile } from "./accessRules";
import type { AirportParkFile } from "./airportPark";
import type { ParkFacts } from "./parkFacts";

export type PilotGateCriterion = "airport" | "accessRule" | "fees" | "campground" | "officialPhoto";

export type PilotGateStatus = {
  slug: string;
  passes: boolean;
  missing: PilotGateCriterion[];
  officialPhoto: boolean | "unverified";
};

export function pilotGateStatus(input: {
  slug: string;
  hasAirportRow: boolean;
  hasAccessRule: boolean;
  hasFees: boolean;
  hasCampground: boolean;
  officialPhoto: boolean | "unverified";
}): PilotGateStatus {
  const missing: PilotGateCriterion[] = [];
  if (!input.hasAirportRow) missing.push("airport");
  if (!input.hasAccessRule) missing.push("accessRule");
  if (!input.hasFees) missing.push("fees");
  if (!input.hasCampground) missing.push("campground");
  if (input.officialPhoto === false) missing.push("officialPhoto");
  return { slug: input.slug, passes: missing.length === 0, missing, officialPhoto: input.officialPhoto };
}

/**
 * Checks the four offline criteria directly against the raw files. `officialPhoto` always comes back
 * "unverified" here -- a caller with real DB access (e.g. a future build/audit script, once the owner
 * confirms official_media_public coverage) should check that separately and fold it into pilotGateStatus().
 */
export function pilotGateStatusFromFiles(slug: string, airportFile: AirportParkFile, accessFile: AccessRulesFile, parkFacts: ParkFacts | null): PilotGateStatus {
  return pilotGateStatus({
    slug,
    hasAirportRow: airportFile.parks.some((p) => p.slug === slug),
    hasAccessRule: !!rowForSlug(slug, accessFile),
    hasFees: !!parkFacts?.fees && (parkFacts.fees.entries.length > 0 || !!parkFacts.fees.no_entrance_pass),
    hasCampground: !!parkFacts && parkFacts.campgrounds.length > 0,
    officialPhoto: "unverified",
  });
}
