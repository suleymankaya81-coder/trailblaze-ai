import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
}));

import { ClimateAverages } from "@/components/destination/ClimateAverages";
import { climateExclusion, climateSummary, placeClimate, periodText } from "./placeClimate";
import { STORED_UNKNOWN_FACT } from "@/lib/seo/season";
import type { ClimateMeta, ClimatePlace } from "./bestTime";

const climate = JSON.parse(readFileSync("src/data/climate.json", "utf8")) as { meta: ClimateMeta; places: Record<string, ClimatePlace> };
const pc = (slug: string) => placeClimate(slug, climate.places[slug], climate.meta);
const render = (slug: string, name: string, country: string, path: string) => {
  PATHNAME = path;
  return renderToStaticMarkup(createElement(ClimateAverages, { name, climate: pc(slug), country }));
};
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("Climate averages section (place pages)", () => {
  it("en (US): °C with °F, 12 months, summary, grid sentence and the exact NASA referencing text", () => {
    const html = render("yellowstone", "Yellowstone", "us", "/destinations/us/wyoming/yellowstone");
    expect(html).toContain('id="climate"');
    expect(html).toContain("Climate averages</h2>");
    expect((html.match(/<th scope="col"/g) ?? []).length).toBe(13);
    expect(html).toMatch(/°C \/ -?\d+ °F/);
    expect(text(html)).toContain("Climate averages for Yellowstone put the warmest month in July");
    expect(text(html)).toContain("These are NASA POWER averages for the surrounding grid area (January 2001–December 2025)");
    expect(html).toContain(climate.meta.attribution.replace(/'/g, "&#x27;"));
    expect(html).toContain(climate.meta.dataReference.replace(/'/g, "&#x27;"));
    expect(text(html)).toContain("The grid area averages about 2153 m in elevation");
  });
  it("de and fr: translated labels, month names and summary; °C only outside the US", () => {
    const de = render("amalfi-coast", "Amalfiküste", "it", "/de/destinations/it/campania/amalfi-coast");
    expect(de).toContain("Klimamittelwerte</h2>");
    expect(de).toContain("Durchschnittliche Höchstwerte");
    expect(de).toMatch(/>Jan\.?</);
    expect(text(de)).toMatch(/Laut Klimamittelwerten ist in Amalfiküste der (Juli|August) der wärmste Monat/);
    expect(de).not.toContain("°F");
    expect(de).toMatch(/\d,\d °C/); // German decimal comma
    const fr = render("amalfi-coast", "Côte amalfitaine", "it", "/fr/destinations/it/campania/amalfi-coast");
    expect(fr).toContain("Moyennes climatiques</h2>");
    expect(fr).toContain("Maximales moyennes");
    expect(text(fr)).toMatch(/D&#x27;après les moyennes climatiques pour Côte amalfitaine, le mois le plus chaud est (juillet|août)/);
    expect(text(fr)).toContain("janvier 2001–décembre 2025");
  });
  it("excludes sanity failures and mountain places in low grid cells; renders nothing without data", () => {
    expect(climateExclusion("teide-national-park", climate.places["teide-national-park"])).toBe("mountain place in a low-elevation grid cell");
    expect(pc("teide-national-park")).toBeNull();
    expect(render("teide-national-park", "Teide", "es", "/destinations/es/canary-islands/teide-national-park")).toBe("");
    expect(climateExclusion("x", undefined)).toBe("no climate data");
    const bad = { ...climate.places["amalfi-coast"], months: climate.places["amalfi-coast"].months.map((m) => ({ ...m, low: m.high + 5 })) };
    expect(climateExclusion("amalfi-coast", bad)).toBe("failed sanity checks");
  });
  it("never prints NaN, undefined, null or empty cells, in any locale, for every place with a table", () => {
    let shown = 0;
    for (const slug of Object.keys(climate.places)) {
      const c = pc(slug);
      if (!c) continue;
      shown++;
      for (const l of ["en", "de", "fr"] as const) {
        const s = climateSummary(slug, c, l, true).join(" ");
        expect(s, slug).not.toMatch(/NaN|undefined|null|Infinity/);
      }
      expect(c.months.every((m) => [m.high, m.low, m.precipMm, m.daylightH].every(Number.isFinite)), slug).toBe(true);
    }
    expect(shown).toBe(3180);
    for (const [slug, name, path] of [["yellowstone", "Yellowstone", "/destinations/us/wyoming/yellowstone"], ["lofoten", "Lofoten", "/de/destinations/no/nordland/lofoten"], ["abisko-national-park", "Abisko", "/fr/destinations/se/norrbotten-county/abisko-national-park"]]) {
      const html = render(slug, name, slug === "yellowstone" ? "us" : "no", path);
      expect(text(html)).not.toMatch(/NaN|undefined|null|Infinity/);
      expect(html).not.toMatch(/<td[^>]*>\s*<\/td>/);
      expect(text(html)).not.toMatch(STORED_UNKNOWN_FACT);
      expect(text(html)).not.toMatch(/best season|verified season|best time to visit is/i);
    }
  });
  it("period text is localized", () => {
    expect(periodText("January 2001 - December 2025", "de")).toBe("Januar 2001–Dezember 2025");
  });
});
