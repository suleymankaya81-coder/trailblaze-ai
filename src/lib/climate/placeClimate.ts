// Visible "Climate averages" section for place pages: only the current place's 12 monthly rows, computed
// server-side from src/data/climate.json (NASA POWER) + daylight. No new URLs, no structured data.
// Wording always says "climate averages"; it never names a best or verified season.
import { monthlyDaylight } from "./daylight";
import { sanityIssues, type ClimateMeta, type ClimatePlace } from "./bestTime";

/** Mountain-type place names: a low grid cell (< 600 m mean elevation) would overstate warmth there. */
export const MOUNTAIN_NAME = /mount|mt-|glacier|peak|summit|alps|alpine|teide|zugspitze|jungfrau|matterhorn|aoraki|tongariro|ruapehu|kosciuszko|snowy/;
export const LOW_GRID_M = 600;
export const HIGH_GRID_M = 1200;

export type PlaceClimate = {
  months: { high: number; low: number; precipMm: number; daylightH: number }[];
  /** "January 2001 - December 2025" as stored by the build script. */
  period: string;
  attribution: string;
  dataReference: string;
  gridElevationM: number | null;
};

/** Why a place shows no climate table (null = it shows one). */
export function climateExclusion(slug: string, p: ClimatePlace | undefined): string | null {
  if (!p) return "no climate data";
  if (sanityIssues(p).length) return "failed sanity checks";
  if (MOUNTAIN_NAME.test(slug) && (p.gridElevationM ?? 0) < LOW_GRID_M) return "mountain place in a low-elevation grid cell";
  return null;
}

export function placeClimate(slug: string, p: ClimatePlace | undefined, meta: ClimateMeta): PlaceClimate | null {
  if (!p || climateExclusion(slug, p)) return null;
  const day = monthlyDaylight(p.lat);
  const period = meta.period?.match(/\(([^)]+)\)/)?.[1] ?? meta.period ?? "";
  return {
    months: p.months.map((m, i) => ({ high: m.high, low: m.low, precipMm: m.precipMm, daylightH: day[i] })),
    period,
    attribution: meta.attribution,
    dataReference: meta.dataReference,
    gridElevationM: p.gridElevationM,
  };
}

type L = "en" | "de" | "fr";
const LOCALE_TAG: Record<L, string> = { en: "en-US", de: "de-DE", fr: "fr-FR" };
// Formatters are cached: building Intl objects per cell is slow.
const MONTHS = new Map<string, string[]>();
export function monthName(i: number, locale: L, style: "long" | "short" = "long"): string {
  const key = `${locale}:${style}`;
  let names = MONTHS.get(key);
  if (!names) {
    const f = new Intl.DateTimeFormat(LOCALE_TAG[locale], { month: style, timeZone: "UTC" });
    names = Array.from({ length: 12 }, (_, m) => f.format(new Date(Date.UTC(2021, m, 15))));
    MONTHS.set(key, names);
  }
  return names[i];
}
const NUMBERS = new Map<string, Intl.NumberFormat>();
export function fmtNumber(n: number, locale: L, digits = 1): string {
  if (!Number.isFinite(n)) return "–";
  const key = `${locale}:${digits}`;
  let f = NUMBERS.get(key);
  if (!f) { f = new Intl.NumberFormat(LOCALE_TAG[locale], { maximumFractionDigits: digits }); NUMBERS.set(key, f); }
  return f.format(n);
}
export const toF = (c: number) => Math.round((c * 9) / 5 + 32);
const temp = (c: number, locale: L, fahrenheit: boolean) => `${fmtNumber(c, locale)} °C${fahrenheit ? ` (${toF(c)} °F)` : ""}`;
const argBy = (xs: number[], pick: (a: number, b: number) => boolean) => xs.reduce((best, v, i) => (pick(v, xs[best]) ? i : best), 0);

const ENGLISH_MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** "January 2001–December 2025" in the page language. */
export function periodText(period: string, locale: L): string {
  const m = period.match(/^(\w+) (\d{4}) - (\w+) (\d{4})$/);
  if (!m) return period;
  // Explicit English month table: Date parsing used the local time zone and shifted a month east of UTC.
  const idx = (name: string) => ENGLISH_MONTHS.indexOf(name.toLowerCase());
  const a = idx(m[1]), b = idx(m[3]);
  if (a < 0 || b < 0) return period;
  return `${monthName(a, locale)} ${m[2]}–${monthName(b, locale)} ${m[4]}`;
}

/** 1–2 sentence summary from the stored averages (warmest/coolest, then driest/wettest or an even year). */
export function climateSummary(name: string, c: PlaceClimate, locale: L, fahrenheit = false): string[] {
  const highs = c.months.map((m) => m.high), lows = c.months.map((m) => m.low), rain = c.months.map((m) => m.precipMm);
  const w = argBy(highs, (a, b) => a > b), k = argBy(lows, (a, b) => a < b), dry = argBy(rain, (a, b) => a < b), wet = argBy(rain, (a, b) => a > b);
  const M = (i: number) => monthName(i, locale);
  const t = (x: number) => temp(x, locale, fahrenheit);
  const even = rain[wet] - rain[dry] < 15;
  const lo = Math.min(...rain), hi = Math.max(...rain);
  return {
    en: [
      `Climate averages for ${name} put the warmest month in ${M(w)}, with average highs around ${t(highs[w])}, and the coolest in ${M(k)}, with average lows around ${t(lows[k])}.`,
      even ? `Average rainfall is fairly even through the year, between about ${lo} and ${hi} mm a month.` : `On average, ${M(dry)} is the driest month (about ${rain[dry]} mm) and ${M(wet)} the wettest (about ${rain[wet]} mm).`,
    ],
    de: [
      `Laut Klimamittelwerten ist in ${name} der ${M(w)} der wärmste Monat mit durchschnittlichen Höchstwerten um ${t(highs[w])} und der ${M(k)} der kühlste mit durchschnittlichen Tiefstwerten um ${t(lows[k])}.`,
      even ? `Die Niederschläge verteilen sich recht gleichmäßig über das Jahr, zwischen etwa ${lo} und ${hi} mm pro Monat.` : `Im Mittel ist der ${M(dry)} der trockenste Monat (etwa ${rain[dry]} mm) und der ${M(wet)} der nasseste (etwa ${rain[wet]} mm).`,
    ],
    fr: [
      `D'après les moyennes climatiques pour ${name}, le mois le plus chaud est ${M(w)}, avec des maximales moyennes d'environ ${t(highs[w])}, et le plus frais ${M(k)}, avec des minimales moyennes d'environ ${t(lows[k])}.`,
      even ? `Les précipitations sont assez régulières sur l'année, entre environ ${lo} et ${hi} mm par mois.` : `En moyenne, ${M(dry)} est le mois le plus sec (environ ${rain[dry]} mm) et ${M(wet)} le plus humide (environ ${rain[wet]} mm).`,
    ],
  }[locale];
}

/** The grid sentence (B3) and, for high grid cells, the elevation note. */
export function gridNotes(c: PlaceClimate, locale: L): string[] {
  const p = periodText(c.period, locale);
  const out = [{
    en: `These are NASA POWER averages for the surrounding grid area (${p}), not measurements at this exact spot; nearby places often share the same values.`,
    de: `Es handelt sich um NASA-POWER-Mittelwerte für das umliegende Rastergebiet (${p}), nicht um Messungen genau an diesem Ort; benachbarte Orte haben oft dieselben Werte.`,
    fr: `Il s'agit de moyennes NASA POWER pour la zone de grille environnante (${p}), et non de mesures à cet endroit précis ; des lieux voisins partagent souvent les mêmes valeurs.`,
  }[locale]];
  if (c.gridElevationM != null && c.gridElevationM >= HIGH_GRID_M) {
    const m = Math.round(c.gridElevationM);
    out.push({
      en: `The grid area averages about ${m} m in elevation, so trails, summits and valleys can be colder or warmer.`,
      de: `Das Rastergebiet liegt im Mittel auf etwa ${m} m Höhe; Wege, Gipfel und Täler können kälter oder wärmer sein.`,
      fr: `La zone de grille se situe en moyenne à environ ${m} m d'altitude ; sentiers, sommets et vallées peuvent être plus froids ou plus chauds.`,
    }[locale]);
  }
  return out;
}
