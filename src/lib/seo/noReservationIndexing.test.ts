import { afterEach, describe, expect, it, vi } from "vitest";
import { guideDestFromRow, noReservationIndexing, type GuideRow } from "./guides";
import { familyLead } from "./hubSummary";
import { buildChildSitemap } from "./sitemap.server";

// Real stored note texts (Europe boilerplate; a real UK note; a US reviewed note).
const BOILER = "Check the official visitor information for Hoge Veluwe before departure. Entry, activity permits and overnight stays are separate checks; the source excerpts below do not establish availability for your dates.";
const REAL_EU = "Parking at the visitor centre is pay-and-display and fills early on summer weekends.";
const US_NOTE = "Timed-entry reservations are required from late May through mid-October for the Bear Lake Road corridor.";
const row = (slug: string, note: string | null, level: GuideRow["permit_level"] = "moderate"): GuideRow & { updated_at: string; hero_image: null } => ({
  slug, name: slug, nearest_airport_code: null, nearest_airport_name: null, drive_minutes: null, permit_level: level,
  permit_note: note, permit_headline: null, camping_score: null, best_season: null, access_type: null, updated_at: "2026-11-01", hero_image: null,
});

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("no-reservation: one decision for page, robots and sitemap", () => {
  it("boilerplate-only note => page exists (200) but noindex, follow", () => {
    const ix = noReservationIndexing(guideDestFromRow(row("hoge-veluwe-national-park", BOILER)));
    expect(ix).toMatchObject({ exists: true, indexable: false, robots: "noindex, follow" });
  });
  it("real note => indexable, no robots meta", () => {
    expect(noReservationIndexing(guideDestFromRow(row("snowdonia", REAL_EU)))).toMatchObject({ exists: true, indexable: true, robots: null });
  });
  it("US places with real notes are unchanged; no level or no note => no page", () => {
    expect(noReservationIndexing(guideDestFromRow(row("rocky-mountain-national-park", US_NOTE, "high"))).indexable).toBe(true);
    expect(noReservationIndexing(guideDestFromRow(row("x", US_NOTE, "none"))).exists).toBe(false);
    expect(noReservationIndexing(guideDestFromRow(row("x", null))).exists).toBe(false);
  });
  it("sitemap lists only the indexable pages", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    const rows = [row("hoge-veluwe-national-park", BOILER), row("snowdonia", REAL_EU), row("rocky-mountain-national-park", US_NOTE, "high")];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(rows), { status: 200 })));
    const xml = await (await buildChildSitemap("no-reservation"))!.text();
    expect(xml).toContain("/no-reservation/snowdonia");
    expect(xml).toContain("/no-reservation/rocky-mountain-national-park");
    expect(xml).not.toContain("hoge-veluwe");
  });
  it("family lead counts only indexable entries", () => {
    const e = (indexable: boolean, cc: string) => ({ indexable, countryCode: cc, airportCode: null, driveMinutes: null });
    const lead = familyLead("no-reservation", [e(true, "us"), e(true, "gb"), e(false, "nl"), e(false, "nl"), e(false, "au")]);
    expect(lead[0]).toBe("There are 2 guides for places where booking matters in 2 countries.");
  });
});
