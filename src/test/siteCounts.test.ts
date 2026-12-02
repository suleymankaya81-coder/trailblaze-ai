// planner-1 A2: every count on the site comes from one function over the same published rows. Fails if two
// surfaces disagree (trip guides vs hubs vs planner) or if a surface goes back to a hard-coded number.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hubEntriesFromRows } from "@/lib/seo/hubEntries";
import { isPlannerPark, siteCountsFromRows, countLabel } from "@/lib/seo/siteCounts";
import { buildPlannerData, type PlannerRow } from "@/lib/data/plannerData";
import { groupParksByCountry } from "@/lib/seo/nationalParkPlanner";
import snapshot from "./fixtures/planner/published-snapshot.json";
import { repoRows } from "./repoRows";

const src = (p: string) => readFileSync(p, "utf8");

describe("one count function", () => {
  it("guide-family counts equal the hub lists built from the same rows", () => {
    const rows = repoRows().map((r) => ({ ...r, destination_type: r.destination_type ?? null }));
    const c = siteCountsFromRows(rows);
    expect(c.places).toBe(rows.length);
    expect(c.flyDrive).toBe(hubEntriesFromRows("fly-and-drive", rows).length);
    expect(c.rvCamping).toBe(hubEntriesFromRows("rv-camping", rows).length);
    expect(c.noReservation).toBe(hubEntriesFromRows("no-reservation", rows).length);
  });
  it("the planner's park list and the national-park count agree (snapshot of published rows)", () => {
    const rows = snapshot.rows as unknown as PlannerRow[];
    const parks = buildPlannerData(rows, () => null).parks;
    const total = groupParksByCountry(parks).reduce((s, g) => s + g.parks.length, 0);
    expect(parks.length).toBe(rows.filter(isPlannerPark).length);
    expect(total).toBe(snapshot.counts.national_parks);
    expect(siteCountsFromRows(rows.map((r) => ({ ...r }))).nationalParks).toBe(snapshot.counts.national_parks);
    // the stale "500 places" was below the real published total
    expect(snapshot.counts.places).toBeGreaterThan(500);
    expect(countLabel(3231, "places")).toBe("3,231 places");
  });
  it("hubs, planner and site counts all read the same row loader; trip guides hard-code no count", () => {
    for (const f of ["src/lib/data/guideHubs.functions.ts", "src/lib/data/nationalParks.functions.ts", "src/lib/data/siteCounts.functions.ts"]) expect(src(f), f).toContain("loadPublishedRows()");
    const tg = src("src/routes/trip-guides.tsx");
    expect(tg).toContain("getSiteCounts()");
    expect(tg).not.toMatch(/["'`]\d{2,5} (guides|places|parks)["'`]/);
  });
});
