// Pure: builds the page input for a country/region best-time page from the climate table and geo map passed in
// (the server passes src/data/climate.json; scripts pass the same file). No data imports here.
import { areaBestTime, areaPlaces, type AreaBestTime } from "./countryBestTime";
import { areaPageText, halves, type AreaPageInput, type AreaPageText, type L, type SubArea } from "./areaBestTimePage";
import { monthlyDaylight } from "./daylight";
import type { ClimateMeta, ClimatePlace } from "./bestTime";
import { regionName } from "@/lib/seo/breadcrumbs";
import { countryLabel } from "@/lib/data/countryDirectory";

export type ClimateTable = { meta: ClimateMeta; places: Record<string, ClimatePlace> };

export function areaName(country: string, region: string | null, locale: L): string {
  return region ? regionName(region) : countryLabel(country, locale);
}

/** `names`: stored region names (regions.name); slug-derived names are only a fallback. */
export function areaPageInput(geo: Record<string, string>, climate: ClimateTable, country: string, region: string | null, locale: L, names: Record<string, string> = {}): AreaPageInput | null {
  const model: AreaBestTime | null = areaBestTime(geo, climate, country, region);
  if (!model) return null;
  const { slugs, cells } = areaPlaces(geo, climate.places, country, region);
  const perCell = new Map<ClimatePlace, number>();
  const byKey = new Map(cells.map((c) => [JSON.stringify(c.months), c]));
  for (const s of slugs) { const c = byKey.get(JSON.stringify(climate.places[s].months)); if (c) perCell.set(c, (perCell.get(c) ?? 0) + 1); }
  let subAreas: SubArea[] = [];
  let subAreaKind: AreaPageInput["subAreaKind"] = "regions";
  if (!region) {
    const regions = [...new Set(slugs.map((s) => geo[s].split("/")[1]))];
    subAreas = regions.map((r) => {
      const p = areaPlaces(geo, climate.places, country, r);
      return { name: names[r] ?? regionName(r), cells: p.cells, places: p.slugs.length };
    }).filter((x) => x.cells.length >= 2).sort((a, b) => b.places - a.places || a.name.localeCompare(b.name));
  } else {
    subAreaKind = "halves";
    subAreas = halves(cells, perCell, locale);
  }
  return { name: region ? names[region] ?? areaName(country, region, locale) : areaName(country, null, locale), model, cells, subAreas, subAreaKind };
}

/** Full eligibility: the structure-3 rule (≥ 10 distinct cells) AND ≥ MIN_UNIQUE_WORDS data-derived words in every locale. */
export function areaQualifies(geo: Record<string, string>, climate: ClimateTable, country: string, region: string | null): { ok: boolean; words: Record<L, number>; reason: string | null } {
  const words = {} as Record<L, number>;
  for (const l of ["en", "de", "fr"] as L[]) {
    const input = areaPageInput(geo, climate, country, region, l);
    if (!input) return { ok: false, words, reason: "fewer than 10 distinct grid cells" };
    words[l] = areaPageText(input, l).uniqueWords;
  }
  const min = Math.min(...Object.values(words));
  return { ok: min >= 250, words, reason: min >= 250 ? null : `only ${min} unique data-derived words (< 250)` };
}

export type AreaMonthRow = { high: number; low: number; precipMm: number; highP10: number; highP90: number; precipP10: number; precipP90: number; daylightH: number };
export type AreaBestTimeView = {
  country: string; region: string | null; name: string; us: boolean;
  text: AreaPageText; months: AreaMonthRow[];
  period: string; attribution: string; dataReference: string;
  children: { slug: string; name: string; heroImage: string }[];
  regions: { slug: string; name: string }[];
};

export function areaChildSlugs(geo: Record<string, string>, climate: ClimateTable, country: string, region: string | null): string[] {
  return areaPlaces(geo, climate.places, country, region).slugs;
}

/** The page view: text, monthly rows, the 12 most scenic child places (then by name), region links. */
export function buildAreaView(geo: Record<string, string>, climate: ClimateTable, country: string, region: string | null, locale: L,
  names: Record<string, string>, dests: { slug: string; name: string; scenicScore: number | null; heroImage: string }[]): AreaBestTimeView | null {
  const input = areaPageInput(geo, climate, country, region, locale, names);
  if (!input) return null;
  const m = input.model;
  const lats = input.cells.map((c) => c.lat).sort((a, b) => a - b);
  const day = monthlyDaylight(lats[Math.floor(lats.length / 2)]);
  const inArea = new Set(m.children.map((c) => c.slug));
  const children = dests.filter((d) => inArea.has(d.slug))
    .sort((a, b) => (b.scenicScore ?? -1) - (a.scenicScore ?? -1) || a.name.localeCompare(b.name)).slice(0, 12)
    .map(({ slug, name, heroImage }) => ({ slug, name, heroImage }));
  const regions = region ? [] : [...new Set(m.children.map((c) => geo[c.slug]?.split("/")[1]).filter((x): x is string => !!x))]
    .map((r) => ({ slug: r, name: names[r] ?? regionName(r) })).sort((a, b) => a.name.localeCompare(b.name));
  return { country, region, name: input.name, us: country === "us", text: areaPageText(input, locale), months: m.months.map((x, k) => ({ ...x, daylightH: day[k] })),
    period: m.period, attribution: m.attribution, dataReference: m.dataReference, children, regions };
}
