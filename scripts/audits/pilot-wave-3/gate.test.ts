// pilot-wave-3 step 1: read-only gate re-run over all 61 place slugs, before any change. Writes only its
// own JSON dump next to this file; changes nothing. Self-skips on a bare `vitest run`. Run it with:
//   RUN_PILOT_WAVE3_GATE=1 npx vitest run scripts/audits/pilot-wave-3/gate.test.ts
import { describe, it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { rowForSlug, slugsFor } from "@/lib/data/accessRules";
import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { pilotGateStatusFromFiles, type PilotGateStatus } from "@/lib/data/pilotGate";
import { PLACE_TRUST_PILOT } from "@/lib/data/placePilot";

const WAVE3_CANDIDATES = [
  "black-canyon-of-the-gunnison", "congaree-national-park", "great-sand-dunes-national-park",
  "guadalupe-mountains-national-park", "hot-springs-national-park", "indiana-dunes-national-park",
  "lassen-volcanic-national-park", "mammoth-cave-national-park", "pinnacles-national-park",
  "theodore-roosevelt-national-park", "wind-cave-national-park",
];

describe.skipIf(!process.env.RUN_PILOT_WAVE3_GATE)("pilot-wave-3 gate re-run", () => {
  it("re-runs pilotGateStatusFromFiles over all 61 slugs; expects 35 passing (24 + 11)", () => {
    const accessFile = loadAccessRulesFile();
    const airportFile = loadAirportParkFile();
    const rows: { slug: string; gate: PilotGateStatus }[] = [];
    for (const park of accessFile.parks) {
      for (const slug of slugsFor(park)) {
        const parkFactsRaw = parkFactsFor(slug);
        const gate = pilotGateStatusFromFiles(slug, airportFile, accessFile, parkFactsRaw);
        rows.push({ slug, gate });
      }
    }
    rows.sort((a, b) => a.slug.localeCompare(b.slug));
    expect(rows.length).toBe(61);
    const passing = rows.filter((r) => r.gate.passes).map((r) => r.slug).sort();
    const EXPECTED = [...PLACE_TRUST_PILOT, ...WAVE3_CANDIDATES].sort();
    expect(passing).toEqual(EXPECTED);
    expect(passing.length).toBe(35);
    writeFileSync(new URL("./gate-dump.json", import.meta.url), JSON.stringify({ rows, passing }, null, 1));
    console.log("===PILOT_WAVE3_GATE_DUMP_WRITTEN===");
  });
});
