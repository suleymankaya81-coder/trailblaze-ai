import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Consumers must call the family decisions in families.ts, never the underlying rule primitives.
const PRIMITIVES = /\b(flyDriveSlug|isRvEligible|isNoReservationEligible|noReservationIndexing|guideTypeAllowed)\s*\(/;
const DEFINERS = new Set(["src/lib/seo/families.ts", "src/lib/seo/flyDrive.ts", "src/lib/seo/guides.ts", "src/lib/seo/guidePolicy.ts"]);
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [p] : []; });

describe("one eligibility function per page family", () => {
  it("no consumer keeps its own copy of a family rule", () => {
    const offenders = files("src").filter((f) => !DEFINERS.has(f) && PRIMITIVES.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
  it("the hub query selects access_type (missing it listed island/ferry places that 404)", () => {
    // The hubs read the shared published-row loader (planner-1), whose column list must include access_type.
    expect(readFileSync("src/lib/data/guideHubs.functions.ts", "utf8")).toContain("loadPublishedRows()");
    expect(readFileSync("src/lib/data/publishedRows.server.ts", "utf8")).toMatch(/PUBLISHED_COLUMNS\s*=\s*\n?\s*"[^"]*\baccess_type\b/);
  });
});
