// pilot-wave-1: the completeness gate every PLACE_TRUST_PILOT park must pass.
import { describe, expect, it } from "vitest";
import airportParkRaw from "@/data/airport-park.json";
import accessRulesRaw from "@/data/access-rules.json";
import { PLACE_TRUST_PILOT, PLACE_TRUST_PILOT_WAVE2, PLACE_TRUST_PILOT_WAVE3 } from "@/lib/data/placePilot";
import { pilotGateStatusFromFiles, pilotGateStatus } from "@/lib/data/pilotGate";
import type { AirportParkFile } from "@/lib/data/airportPark";
import type { AccessRulesFile } from "@/lib/data/accessRules";
import { parkFactsFor } from "@/lib/data/parkFacts.server";

const AIRPORT_FILE = airportParkRaw as unknown as AirportParkFile;
const ACCESS_FILE = accessRulesRaw as unknown as AccessRulesFile;

describe("pilotGateStatus: pure logic", () => {
  it("passes only when all four checkable criteria hold, regardless of the photo check", () => {
    const base = { slug: "x", hasAirportRow: true, hasAccessRule: true, hasFees: true, hasCampground: true };
    expect(pilotGateStatus({ ...base, officialPhoto: "unverified" }).passes).toBe(true);
    expect(pilotGateStatus({ ...base, officialPhoto: true }).passes).toBe(true);
    expect(pilotGateStatus({ ...base, officialPhoto: false }).passes).toBe(false);
    expect(pilotGateStatus({ ...base, officialPhoto: false }).missing).toEqual(["officialPhoto"]);
    expect(pilotGateStatus({ ...base, hasAirportRow: false, officialPhoto: "unverified" }).missing).toEqual(["airport"]);
    expect(pilotGateStatus({ ...base, hasFees: false, hasCampground: false, officialPhoto: "unverified" }).missing).toEqual(["fees", "campground"]);
  });
});

describe("every PLACE_TRUST_PILOT park passes the four offline-checkable gate criteria", () => {
  for (const slug of PLACE_TRUST_PILOT) {
    it(`${slug}`, () => {
      const status = pilotGateStatusFromFiles(slug, AIRPORT_FILE, ACCESS_FILE, parkFactsFor(slug));
      expect(status.missing, slug).toEqual([]);
      expect(status.passes, slug).toBe(true);
      // (e) is reported, not asserted -- this sandbox cannot reach the live official_media_public table.
      expect(status.officialPhoto).toBe("unverified");
    });
  }
});

describe("wave 2 and wave 3 stay empty documented placeholders", () => {
  it("no park has been added to either wave yet", () => {
    expect(PLACE_TRUST_PILOT_WAVE2).toEqual([]);
    expect(PLACE_TRUST_PILOT_WAVE3).toEqual([]);
  });
});
