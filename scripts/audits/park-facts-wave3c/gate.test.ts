// park-facts-wave3c step 5: read-only gate re-run over all 61 place slugs, after adding the 3 new
// park-facts files. Writes only its own JSON dump next to this file; changes nothing. Self-skips on a
// bare `vitest run`. Run it with:
//   RUN_PARK_FACTS_WAVE3C_GATE=1 npx vitest run scripts/audits/park-facts-wave3c/gate.test.ts
import { describe, it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { rowForSlug, slugsFor } from "@/lib/data/accessRules";
import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { pilotGateStatusFromFiles, type PilotGateStatus } from "@/lib/data/pilotGate";
import { PLACE_TRUST_PILOT } from "@/lib/data/placePilot";

const NEW_CANDIDATES = ["denali-national-park", "everglades-national-park", "mesa-verde-national-park"];

describe.skipIf(!process.env.RUN_PARK_FACTS_WAVE3C_GATE)("park-facts-wave3c gate re-run", () => {
  it("re-runs pilotGateStatusFromFiles over all 61 slugs; expects 38 passing (35 + 3)", () => {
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
    const EXPECTED = [...PLACE_TRUST_PILOT, ...NEW_CANDIDATES].sort();
    expect(passing).toEqual(EXPECTED);
    expect(passing.length).toBe(38);
    for (const slug of NEW_CANDIDATES) {
      const row = rows.find((r) => r.slug === slug)!;
      expect(row.gate.passes, slug).toBe(true);
      expect(row.gate.missing, slug).toEqual([]);
    }
    writeFileSync(new URL("./gate-dump.json", import.meta.url), JSON.stringify({ rows, passing }, null, 1));
    console.log("===PARK_FACTS_WAVE3C_GATE_DUMP_WRITTEN===");
  });
});
