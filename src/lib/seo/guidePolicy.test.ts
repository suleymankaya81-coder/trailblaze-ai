import { afterEach, describe, expect, it, vi } from "vitest";
import { guideTypeAllowed } from "./guidePolicy";
import { buildChildSitemap } from "./sitemap.server";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("glamping guides are US-only (owner decision)", () => {
  it("allows US glamping and every other guide type anywhere", () => {
    expect(guideTypeAllowed("glamping", "acadia")).toBe(true);
    expect(guideTypeAllowed("glamping", "achterhoek")).toBe(false);
    expect(guideTypeAllowed("best_time", "achterhoek")).toBe(true);
  });
  it("a non-US glamping row never enters a guide sitemap, even if stored as indexable", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    const rows = [
      { path: "/acadia-glamping", updated_at: "2026-11-01", cover_image: null, destinations: null },
      { path: "/achterhoek-glamping", updated_at: "2026-11-01", cover_image: null, destinations: null },
    ];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(rows), { status: 200 })));
    const us = await (await buildChildSitemap("us-guides-glamping"))!.text();
    const nl = await (await buildChildSitemap("nl-guides-glamping"))!.text();
    expect(us).toContain("acadia");
    expect(nl).not.toContain("achterhoek");
  });
});
