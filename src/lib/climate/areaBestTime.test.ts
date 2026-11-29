import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
  Link: ({ to, children, className }: { to: string; children: unknown; className?: string }) => createElement("a", { href: String(to), className }, children as never),
}));
vi.mock("@/components/site/Header", () => ({ Header: () => null }));
vi.mock("@/components/site/Footer", () => ({ Footer: () => null }));

import { AreaBestTimePage } from "@/components/destination/AreaBestTimePage";
import { areaBestTimeFamily, COUNTRY_BEST_TIME_INDEXABLE } from "@/lib/seo/families";
import { areaQualifies, buildAreaView } from "./areaBestTimeInput";
import { areaBestTimeHead } from "@/lib/seo/areaBestTimeSeo";
import { MIN_UNIQUE_WORDS } from "./areaBestTimePage";
import { areaEligibility } from "./countryBestTime";
import { bestTimeSitemapUrls } from "@/lib/seo/sitemap.server";
import areas from "@/data/best-time-areas.json";

const climate = JSON.parse(readFileSync("src/data/climate.json", "utf8"));
const geo: Record<string, string> = JSON.parse(readFileSync("src/data/destination-geo.json", "utf8"));
const dests = Object.keys(geo).map((s) => ({ slug: s, name: s, scenicScore: null, heroImage: "" }));
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("country/region best-time family", () => {
  it("uses the structure-3 rule unchanged: >= 10 distinct grid cells (35 countries, 46 regions) and >= 250 unique words", () => {
    expect(areas.countries.length).toBe(35);
    expect(areas.regions.length).toBe(46);
    expect(MIN_UNIQUE_WORDS).toBe(250);
    for (const c of ["cy", "lu", "me", "mt", "si"]) {
      expect(areaEligibility(geo, climate.places, c).eligible).toBe(false);
      expect(areaBestTimeFamily({ country: c }).exists).toBe(false);
    }
  });
  it("the stored list matches a recomputation (no drift)", () => {
    const countries = [...new Set(Object.values(geo).map((g) => g.split("/")[0]))].filter((c) => areaEligibility(geo, climate.places, c).eligible && areaQualifies(geo, climate, c, null).ok).sort();
    expect(countries).toEqual(areas.countries);
    for (const g of areas.regions.slice(0, 10)) expect(areaQualifies(geo, climate, g.split("/")[0], g.split("/")[1]).ok).toBe(true);
  });
  it("paths, 404 for unknown areas, localized only where the hub exists", () => {
    expect(areaBestTimeFamily({ country: "it" }).path).toBe("/destinations/it/best-time");
    expect(areaBestTimeFamily({ country: "it" }, "fr").path).toBe("/fr/destinations/it/best-time");
    const r = areas.regions[0].split("/");
    expect(areaBestTimeFamily({ country: r[0], region: r[1] }).path).toBe(`/destinations/${r[0]}/${r[1]}/best-time`);
    expect(areaBestTimeFamily({ country: "it", region: "not-a-region" }).exists).toBe(false);
  });
  it("safety valve: TRUE by default; FALSE keeps the pages (200) but noindex, follow and out of the sitemap", () => {
    expect(COUNTRY_BEST_TIME_INDEXABLE).toBe(true);
    expect(areaBestTimeFamily({ country: "it" })).toMatchObject({ exists: true, indexable: true, inSitemap: true, robots: null });
    expect(areaBestTimeFamily({ country: "it" }, "en", false)).toMatchObject({ exists: true, indexable: false, inSitemap: false, linkable: true, robots: "noindex, follow" });
    expect(bestTimeSitemapUrls().length).toBeGreaterThan(200);
    expect(bestTimeSitemapUrls().every((u) => !u.lastmod)).toBe(true);
  });
});

describe("page content (en/de/fr)", () => {
  const render = (country: string, region: string | null, l: "en" | "de" | "fr") => {
    PATHNAME = areaBestTimeFamily({ country, region }, l).path!;
    const v = buildAreaView(geo, climate, country, region, l, {}, dests)!;
    return { v, html: renderToStaticMarkup(createElement(AreaBestTimePage, { view: v })), head: areaBestTimeHead(v, l) };
  };
  for (const l of ["en", "de", "fr"] as const) it(`${l}: one H1, answer first, table, note, NASA text verbatim, no "best season"`, () => {
    const { v, html, head } = render("it", null, l);
    expect((html.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    expect(html.indexOf('id="answer"')).toBeLessThan(html.indexOf("<table"));
    expect((html.match(/<th scope="col"/g) ?? []).length).toBe(13);
    expect(text(html)).toContain(v.attribution);
    expect(text(html)).toContain(v.dataReference);
    expect(text(html)).not.toMatch(/best season|beste Saison|meilleure saison|safe|sicher|sûr|NaN|undefined|null/i);
    expect(v.text.uniqueWords).toBeGreaterThanOrEqual(250);
    expect(v.children.length).toBeLessThanOrEqual(12);
    const title = head.meta.find((m) => "title" in m)!.title as string;
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.startsWith(v.name)).toBe(true);
    expect(JSON.stringify(head)).not.toMatch(/FAQPage/);
    expect(head.links.some((x) => x.rel === "alternate" && (x as { hrefLang?: string }).hrefLang === "x-default")).toBe(true);
  });
  it("US pages show °F next to °C; region pages compare northern and southern halves when data supports it", () => {
    expect(render("us", null, "en").html).toMatch(/°C \/ -?\d+ °F/);
    const g = areas.regions.find((x) => x.startsWith("us/"))!.split("/");
    const { v } = render(g[0], g[1], "en");
    expect(v.text.sections.map((s) => s.heading)).toContain("North and south");
  });
});
