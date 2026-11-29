// Country / large-region "best time to visit" guide DATA MODEL — GATED DRAFT.
// indexable=false, inSitemap=false, no route renders it. Aggregates stored per-place NASA POWER climate
// averages (+ computed daylight): monthly medians across distinct grid cells, the spread across those cells,
// warmest/coolest/driest/wettest months and the daylight range, plus links to the child place pages.
// Wording: "climate averages", never a recommended or verified season.
import { monthlyDaylight } from "./daylight";
import { climateExclusion, fmtNumber, monthName, toF } from "./placeClimate";
import type { ClimateMeta, ClimatePlace } from "./bestTime";
import { destinationPath, type Locale } from "@/lib/routes/paths";

/**
 * Minimum DISTINCT grid cells (places with identical stored monthly values count once). With fewer than 10,
 * a median and a 10th–90th percentile spread rest on a handful of points (2026-11 data: 35 countries and 46
 * regions pass; at 5 the region count triples with many 5–9-cell regions whose spread is unstable).
 */
export const MIN_DISTINCT_CELLS = 10;

export type AreaMonth = { high: number; low: number; precipMm: number; highP10: number; highP90: number; precipP10: number; precipP90: number };
export type AreaBestTime = {
  indexable: false; inSitemap: false; route: null; gate: "owner-approval-required"; basis: "climate averages";
  kind: "country" | "region"; country: string; region: string | null;
  places: number; distinctCells: number; months: AreaMonth[];
  warmest: number; coolest: number; driest: number; wettest: number;
  daylight: { shortestH: number; shortestMonth: number; longestH: number; longestMonth: number };
  children: { slug: string; path: string }[];
  period: string; attribution: string; dataReference: string;
};
export type AreaEligibility = { eligible: boolean; distinctCells: number; places: number; reason: string | null };

const quantile = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return Math.round((s[lo] + (s[hi] - s[lo]) * (i - lo)) * 10) / 10;
};
const argBy = (xs: number[], pick: (a: number, b: number) => boolean) => xs.reduce((best, v, i) => (pick(v, xs[best]) ? i : best), 0);

/** Places of the area with a valid (non-excluded) climate record, and their distinct grid cells. */
export function areaPlaces(geo: Record<string, string>, climate: Record<string, ClimatePlace>, country: string, region: string | null) {
  const slugs = Object.keys(geo).filter((s) => { const [c, r] = geo[s].split("/"); return c === country && (!region || r === region) && !climateExclusion(s, climate[s]); }).sort();
  const cells = new Map<string, ClimatePlace>();
  for (const s of slugs) { const p = climate[s]; const key = JSON.stringify(p.months); if (!cells.has(key)) cells.set(key, p); }
  return { slugs, cells: [...cells.values()] };
}

export function areaEligibility(geo: Record<string, string>, climate: Record<string, ClimatePlace>, country: string, region: string | null = null): AreaEligibility {
  const { slugs, cells } = areaPlaces(geo, climate, country, region);
  const ok = cells.length >= MIN_DISTINCT_CELLS;
  return { eligible: ok, distinctCells: cells.length, places: slugs.length, reason: ok ? null : `only ${cells.length} distinct grid cells (< ${MIN_DISTINCT_CELLS})` };
}

export function areaBestTime(geo: Record<string, string>, climate: { meta: ClimateMeta; places: Record<string, ClimatePlace> }, country: string, region: string | null = null): AreaBestTime | null {
  const { slugs, cells } = areaPlaces(geo, climate.places, country, region);
  if (cells.length < MIN_DISTINCT_CELLS) return null;
  const months: AreaMonth[] = Array.from({ length: 12 }, (_, i) => {
    const highs = cells.map((c) => c.months[i].high), lows = cells.map((c) => c.months[i].low), rain = cells.map((c) => c.months[i].precipMm);
    return { high: quantile(highs, 0.5), low: quantile(lows, 0.5), precipMm: Math.round(quantile(rain, 0.5)), highP10: quantile(highs, 0.1), highP90: quantile(highs, 0.9), precipP10: Math.round(quantile(rain, 0.1)), precipP90: Math.round(quantile(rain, 0.9)) };
  });
  // Daylight across the area: the median latitude's monthly day length.
  const lat = quantile(cells.map((c) => c.lat), 0.5);
  const day = monthlyDaylight(lat);
  const ds = argBy(day, (a, b) => a < b), dl = argBy(day, (a, b) => a > b);
  return {
    indexable: false, inSitemap: false, route: null, gate: "owner-approval-required", basis: "climate averages",
    kind: region ? "region" : "country", country, region, places: slugs.length, distinctCells: cells.length, months,
    warmest: argBy(months.map((m) => m.high), (a, b) => a > b), coolest: argBy(months.map((m) => m.low), (a, b) => a < b),
    driest: argBy(months.map((m) => m.precipMm), (a, b) => a < b), wettest: argBy(months.map((m) => m.precipMm), (a, b) => a > b),
    daylight: { shortestH: day[ds], shortestMonth: ds, longestH: day[dl], longestMonth: dl },
    children: slugs.map((s) => ({ slug: s, path: destinationPath(s) })),
    period: climate.meta.period?.match(/\(([^)]+)\)/)?.[1] ?? climate.meta.period ?? "", attribution: climate.meta.attribution, dataReference: climate.meta.dataReference,
  };
}

type L = Exclude<Locale, never>;
/** English country names that take "the" ("in the United States"). */
const THE = /^(United States|United Kingdom|Netherlands|Czech Republic|Czechia)$/;
const inArea = (name: string, locale: L) => (locale === "en" && THE.test(name) ? `the ${name}` : name);
/** Draft text for review (en/de/fr). Facts only: medians, spread, daylight; °F added for the US. */
export function areaSummary(a: AreaBestTime, rawName: string, locale: L): string[] {
  const areaName = inArea(rawName, locale);
  const M = (i: number) => monthName(i, locale);
  const f = a.country === "us";
  const t = (c: number) => `${fmtNumber(c, locale)} °C${f ? ` (${toF(c)} °F)` : ""}`;
  const w = a.months[a.warmest], k = a.months[a.coolest], dry = a.months[a.driest], wet = a.months[a.wettest];
  const n = a.places;
  return {
    en: [
      `Across ${n} places in ${areaName} (${a.distinctCells} distinct climate grid cells), climate averages put the warmest month in ${M(a.warmest)}, with a median average high of ${t(w.high)} (most places between ${t(w.highP10)} and ${t(w.highP90)}), and the coolest in ${M(a.coolest)}, with a median average low of ${t(k.low)}.`,
      `The median place gets the least rain in ${M(a.driest)} (about ${dry.precipMm} mm) and the most in ${M(a.wettest)} (about ${wet.precipMm} mm, most places between ${wet.precipP10} and ${wet.precipP90} mm).`,
      `Daylight ranges from about ${fmtNumber(a.daylight.shortestH, locale)} hours in ${M(a.daylight.shortestMonth)} to ${fmtNumber(a.daylight.longestH, locale)} hours in ${M(a.daylight.longestMonth)} at the area's median latitude.`,
    ],
    de: [
      `Über ${n} Orte in ${areaName} (${a.distinctCells} unterschiedliche Klimarasterzellen) ist laut Klimamittelwerten der ${M(a.warmest)} der wärmste Monat mit einem mittleren Höchstwert von ${t(w.high)} (an den meisten Orten zwischen ${t(w.highP10)} und ${t(w.highP90)}) und der ${M(a.coolest)} der kühlste mit einem mittleren Tiefstwert von ${t(k.low)}.`,
      `Am typischen Ort fällt im ${M(a.driest)} der wenigste Niederschlag (etwa ${dry.precipMm} mm) und im ${M(a.wettest)} der meiste (etwa ${wet.precipMm} mm, an den meisten Orten zwischen ${wet.precipP10} und ${wet.precipP90} mm).`,
      `Das Tageslicht reicht auf der mittleren Breite des Gebiets von etwa ${fmtNumber(a.daylight.shortestH, locale)} Stunden im ${M(a.daylight.shortestMonth)} bis ${fmtNumber(a.daylight.longestH, locale)} Stunden im ${M(a.daylight.longestMonth)}.`,
    ],
    fr: [
      `Sur ${n} lieux de la zone « ${areaName} » (${a.distinctCells} cellules de grille climatique distinctes), les moyennes climatiques placent le mois le plus chaud en ${M(a.warmest)}, avec une maximale moyenne médiane de ${t(w.high)} (entre ${t(w.highP10)} et ${t(w.highP90)} pour la plupart des lieux), et le plus frais en ${M(a.coolest)}, avec une minimale moyenne médiane de ${t(k.low)}.`,
      `Le lieu médian reçoit le moins de pluie en ${M(a.driest)} (environ ${dry.precipMm} mm) et le plus en ${M(a.wettest)} (environ ${wet.precipMm} mm, entre ${wet.precipP10} et ${wet.precipP90} mm pour la plupart des lieux).`,
      `À la latitude médiane de la zone, la durée du jour va d'environ ${fmtNumber(a.daylight.shortestH, locale)} heures en ${M(a.daylight.shortestMonth)} à ${fmtNumber(a.daylight.longestH, locale)} heures en ${M(a.daylight.longestMonth)}.`,
    ],
  }[locale];
}
