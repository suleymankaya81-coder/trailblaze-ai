import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("drizzle/migrations/0036_official_data_reviewed_public_reads.sql", "utf8").replace(/\s+/g, " ");

describe("official data public access", () => {
  it("limits public place mappings to reviewed rows", () => {
    expect(sql).toContain("GRANT SELECT ON public.official_place_map TO anon, authenticated;");
    expect(sql).toContain('TO anon, authenticated USING (reviewed = true);');
  });

  it("limits public facts to places with a reviewed mapping", () => {
    expect(sql).toContain("GRANT SELECT ON public.official_facts TO anon, authenticated;");
    expect(sql).toContain("WHERE mapping.place_slug = official_facts.place_slug AND mapping.reviewed = true");
  });

  it("records the approved DOC and Natural England source terms", () => {
    expect(sql).toContain("CC BY (3.0 NZ or 4.0 International, as stated on each data item)");
    expect(sql).toContain("© Natural England copyright. Contains Ordnance Survey data © Crown copyright and database right [year]");
    expect(sql).toContain("licence = 'Open Government Licence', verified_on = CURRENT_DATE");
  });
});
