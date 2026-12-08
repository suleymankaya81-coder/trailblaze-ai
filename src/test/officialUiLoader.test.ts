// official-ui-1 Step 8: getOfficialPlace must render nothing (return null) when official_facts has no
// rows for a place, and must defer to park-facts (never show both) when both sources have a fee
// figure, reporting a disagreement rather than guessing when the figures don't match. The DB is
// unreachable from this sandbox (see scripts/audits/official-ui-1/payload-shapes.md), so the
// supabase client is mocked here to drive each branch directly -- a true "view-only read" integration
// test against the live DB is not possible this session; src/test/officialUiDataAccess.test.ts covers
// the view-only property at the source-code level instead.
import { describe, expect, it, vi, beforeEach } from "vitest";

type Result = { data: unknown; error: unknown };
const RESULTS: Record<string, Result> = {};

function chain(table: string) {
  const result = () => RESULTS[table] ?? { data: null, error: null };
  const thenable = { then: (resolve: (r: Result) => void) => resolve(result()), maybeSingle: () => Promise.resolve(result()) };
  return { select: () => ({ eq: () => thenable }) };
}

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (table: string) => chain(table) } }));

import { getOfficialPlace } from "@/lib/official/officialPlace.server";
import type { ParkFactsView } from "@/lib/data/parkFacts";

beforeEach(() => { for (const k of Object.keys(RESULTS)) delete RESULTS[k]; });

describe("getOfficialPlace: empty-data render", () => {
  it("returns null when official_facts has no rows for the place (never stale/invented content)", async () => {
    RESULTS.official_facts = { data: [], error: null };
    expect(await getOfficialPlace("nonexistent-park", null)).toBeNull();
  });
  it("returns null on a DB error rather than falling back to anything", async () => {
    RESULTS.official_facts = { data: null, error: { message: "boom" } };
    expect(await getOfficialPlace("arches-national-park", null)).toBeNull();
  });
  it("returns null when every row present is a kind the view has nothing to show for (no fees/campgrounds/visitor_centers/media)", async () => {
    RESULTS.official_facts = { data: [{ kind: "park", payload: {}, source_url: null, retrieved_on: "2026-11-30", source_id: "nps" }], error: null };
    RESULTS.official_media_public = { data: [], error: null };
    RESULTS.official_sources = { data: { name: "National Park Service", attribution: "NPS" }, error: null };
    expect(await getOfficialPlace("arches-national-park", null)).toBeNull();
  });
});

describe("getOfficialPlace: park-facts wins over official_facts for fees; disagreements are reported, not guessed", () => {
  const localFeesMatching: ParkFactsView = { fees: { officialUrl: null, entries: [{ label: { value: "Private Vehicle", sourceUrl: null }, price: { value: "$30.00", sourceUrl: null }, detail: { value: null, sourceUrl: null } }], annualPass: null }, campgrounds: [], visitorCenters: [] } as unknown as ParkFactsView;

  it("when park-facts already has fees, official_facts fees are NOT surfaced (local wins, never shown twice)", async () => {
    RESULTS.official_facts = { data: [{ kind: "fee", payload: { title: "Private Vehicle", cost: "30.00" }, source_url: "https://www.nps.gov/arch/", retrieved_on: "2026-11-30", source_id: "nps" }], error: null };
    RESULTS.official_media_public = { data: [], error: null };
    RESULTS.official_sources = { data: { name: "National Park Service", attribution: "NPS" }, error: null };
    const place = await getOfficialPlace("arches-national-park", localFeesMatching);
    expect(place?.fees ?? null).toBeNull();
  });

  it("flags a disagreement when the two sources state different numbers for the same fee, without rendering either as a mismatch on the page", async () => {
    RESULTS.official_facts = { data: [{ kind: "fee", payload: { title: "Private Vehicle", cost: "35.00" }, source_url: "https://www.nps.gov/arch/", retrieved_on: "2026-11-30", source_id: "nps" }], error: null };
    RESULTS.official_media_public = { data: [], error: null };
    RESULTS.official_sources = { data: { name: "National Park Service", attribution: "NPS" }, error: null };
    const place = await getOfficialPlace("arches-national-park", localFeesMatching);
    expect(place?.fees ?? null).toBeNull();
    expect(place?.disagreements.some((d) => d.includes("$30.00") && d.includes("$35.00"))).toBe(true);
  });

  it("when park-facts has no fees at all, official_facts fills the gap", async () => {
    RESULTS.official_facts = { data: [{ kind: "fee", payload: { title: "Private Vehicle", cost: "30.00", description: "7 days" }, source_url: "https://www.nps.gov/arch/", retrieved_on: "2026-11-30", source_id: "nps" }], error: null };
    RESULTS.official_media_public = { data: [], error: null };
    RESULTS.official_sources = { data: { name: "National Park Service", attribution: "NPS" }, error: null };
    const place = await getOfficialPlace("arches-national-park", null);
    expect(place?.fees).toEqual([{ label: "Private Vehicle", price: "$30.00", description: "7 days" }]);
  });
});
