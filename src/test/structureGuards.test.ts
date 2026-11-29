// Structural guards: exactly one H1 per page template, robots.txt keeps noindex pages crawlable, sitemap limits.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { CHILDREN, buildChildSitemap, realLastmods, BULK_LASTMOD_THRESHOLD } from "@/lib/seo/sitemap.server";
import { fakeFetch } from "./fixtureWorld";

const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(n) && !/\.test\./.test(n) ? [p] : []; });

describe("one H1 per page template", () => {
  // Shared heroes/layouts that own the page H1; each page renders exactly one of them (route-local H1s are
  // error/not-found states or pages without a shared hero).
  const HERO = ["src/components/destination/DestinationPageView.tsx", "src/components/flydrive/FlyDriveSections.tsx", "src/components/guides/GuideSections.tsx",
    "src/components/gear/GearGuide.tsx", "src/components/gear/GearShopPage.tsx", "src/components/home/HomeHero.tsx", "src/components/site/PageHero.tsx", "src/components/site/StaticPageLayout.tsx"];
  it("only the known hero/layout components contain an <h1> (each exactly one)", () => {
    const withH1 = files("src/components").filter((f) => /<h1[\s>]/.test(readFileSync(f, "utf8"))).sort();
    expect(withH1).toEqual([...HERO].sort());
    for (const f of HERO) expect((readFileSync(f, "utf8").match(/<h1[\s>]/g) ?? []).length, f).toBe(1);
  });
  it("route files with their own <h1> do not also render a shared hero", () => {
    const heroNames = /<(GuideHero|FlyDriveHero|PageHero|StaticPageLayout|DestinationPageView|GearGuide|GearShopPage|HomeHero|GeoDirectory|GuideHub)\b/;
    const bad = files("src/routes").filter((f) => { const s = readFileSync(f, "utf8"); return /<h1[\s>]/.test(s) && heroNames.test(s.replace(/notFoundComponent[\s\S]*$/, "")); });
    // Allowed: the place route's own H1 lives only in its not-found component.
    expect(bad.filter((f) => !/destinations\.\$slug\.\$region\.\$place\.(index|\$guide)\.tsx$/.test(f))).toEqual([]);
  });
});

describe("robots.txt and sitemaps", () => {
  const sizes: { name: string; urls: number; bytes: number }[] = [];
  beforeAll(async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    vi.stubGlobal("fetch", vi.fn(async (u: string) => fakeFetch(u)));
    for (const c of CHILDREN) { const xml = await (await buildChildSitemap(c))!.text(); sizes.push({ name: c, urls: (xml.match(/<loc>/g) ?? []).length, bytes: Buffer.byteLength(xml) }); }
  }, 120_000);
  afterAll(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it("trip-builder and experiences are not blocked (their meta noindex must be readable)", () => {
    const robots = readFileSync("public/robots.txt", "utf8");
    expect(robots).not.toMatch(/Disallow:\s*\/(de\/)?(trip-builder|experiences)/);
  });
  it("every sitemap file stays under 50,000 URLs and 50 MB", () => {
    for (const s of sizes) { expect(s.urls, s.name).toBeLessThan(50_000); expect(s.bytes, s.name).toBeLessThan(50 * 1024 * 1024); }
    expect(sizes.length).toBe(CHILDREN.length);
  });
  it("lastmod only for real content dates (bulk timestamps dropped)", () => {
    const urls = Array.from({ length: BULK_LASTMOD_THRESHOLD + 1 }, (_, i) => ({ loc: `https://x/${i}`, lastmod: "2026-11-01T00:00:00.000Z" }));
    expect(realLastmods(urls).every((u) => !u.lastmod)).toBe(true);
    expect(realLastmods(urls.slice(0, 3))[0].lastmod).toBe("2026-11-01T00:00:00.000Z");
  });
});
