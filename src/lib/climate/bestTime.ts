// Best-time guide data layer (NOT ENABLED): turns stored NASA POWER climate averages + computed daylight
// into a factual summary. Gated: every model is indexable=false and no route renders it until the owner
// approves samples. Wording always says "climate averages"; it never claims a verified or recommended season.
import { monthlyDaylight } from "./daylight";

export type ClimateMonth = { mean: number; high: number; low: number; recordHigh: number | null; recordLow: number | null; precipMm: number; humidity: number | null };
export type ClimatePlace = { lat: number; lng: number; gridElevationM: number | null; months: ClimateMonth[] };
export type ClimateMeta = { source: string; period: string | null; apiVersion: string | null; attribution: string; dataReference: string };

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export type BestTimeModel = {
  indexable: false;
  gate: "owner-approval-required";
  basis: "climate averages";
  name: string;
  period: string;
  months: { month: string; highC: number; lowC: number; precipMm: number; daylightH: number; humidity: number | null }[];
  warmest: string; coolest: string; driest: string; wettest: string;
  daylight: { shortestMonth: string; shortestH: number; longestMonth: string; longestH: number };
  caveats: string[];
  summary: string[];
  attribution: { reference: string; dataReference: string; source: string };
};

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();
const argBy = (xs: number[], pick: (a: number, b: number) => boolean) => xs.reduce((best, v, i) => (pick(v, xs[best]) ? i : best), 0);

/** "January 2001 - December 2025" from the stored header ("25-year … Climatologies (January 2001 - December 2025)"). */
export function periodLabel(meta: ClimateMeta): string {
  const m = meta.period?.match(/\(([^)]+)\)/);
  return (m?.[1] ?? meta.period ?? "").replace(" - ", "–");
}

/** Elevation of the grid cell can differ a lot from a mountain site (NASA POWER FAQ); flag it instead of hiding it. */
export function gridCaveats(p: ClimatePlace): string[] {
  const out: string[] = [];
  if (p.gridElevationM != null && p.gridElevationM >= 1200)
    out.push(`These are averages for a grid cell with a mean elevation of about ${Math.round(p.gridElevationM)} m; conditions at a specific trail, summit or valley can differ.`);
  return out;
}

export function bestTimeModel(name: string, p: ClimatePlace, meta: ClimateMeta): BestTimeModel {
  const day = monthlyDaylight(p.lat);
  const highs = p.months.map((m) => m.high), lows = p.months.map((m) => m.low), rain = p.months.map((m) => m.precipMm);
  const w = argBy(highs, (a, b) => a > b), c = argBy(lows, (a, b) => a < b);
  const dry = argBy(rain, (a, b) => a < b), wet = argBy(rain, (a, b) => a > b);
  const ds = argBy(day, (a, b) => a < b), dl = argBy(day, (a, b) => a > b);
  const period = periodLabel(meta);
  const M = MONTH_NAMES;
  const summary = [
    `Climate averages for ${name} (NASA POWER, ${period}) put the warmest month in ${M[w]}, with average highs around ${fmt(highs[w])} °C, and the coolest in ${M[c]}, with average lows around ${fmt(lows[c])} °C.`,
    rain[wet] - rain[dry] >= 15
      ? `On average, ${M[dry]} is the driest month (about ${rain[dry]} mm) and ${M[wet]} the wettest (about ${rain[wet]} mm).`
      : `Average rainfall is fairly even through the year, between about ${Math.min(...rain)} and ${Math.max(...rain)} mm a month.`,
    day[dl] - day[ds] >= 1
      ? `Daylight ranges from about ${fmt(day[ds])} hours in ${M[ds]} to ${fmt(day[dl])} hours in ${M[dl]}.`
      : `Daylight stays close to ${fmt(day[0])} hours all year.`,
  ];
  return {
    indexable: false,
    gate: "owner-approval-required",
    basis: "climate averages",
    name,
    period,
    months: p.months.map((m, i) => ({ month: M[i], highC: m.high, lowC: m.low, precipMm: m.precipMm, daylightH: day[i], humidity: m.humidity })),
    warmest: M[w], coolest: M[c], driest: M[dry], wettest: M[wet],
    daylight: { shortestMonth: M[ds], shortestH: day[ds], longestMonth: M[dl], longestH: day[dl] },
    caveats: gridCaveats(p),
    summary,
    attribution: { reference: meta.attribution, dataReference: meta.dataReference, source: meta.source },
  };
}

/** Basic plausibility checks on one stored place; returns the failed check names. */
export function sanityIssues(p: ClimatePlace): string[] {
  const out: string[] = [];
  if (p.months.length !== 12) return ["not 12 months"];
  if (p.months.some((m) => m.high < m.low)) out.push("high below low");
  if (p.months.some((m) => m.high > 50 || m.low < -60)) out.push("temperature out of range");
  if (p.months.some((m) => m.precipMm < 0 || m.precipMm > 1500)) out.push("precipitation out of range");
  if (p.months.some((m) => m.humidity != null && (m.humidity < 0 || m.humidity > 100))) out.push("humidity out of range");
  const highs = p.months.map((m) => m.high);
  const warm = argBy(highs, (a, b) => a > b);
  // Outside the tropics the warmest month must fall in the local summer half of the year.
  if (Math.abs(p.lat) > 23.5) {
    const north = [4, 5, 6, 7, 8].includes(warm), south = [10, 11, 0, 1, 2].includes(warm);
    if (p.lat > 0 ? !north : !south) out.push("warmest month outside local summer");
  }
  if (Math.max(...highs) - Math.min(...highs) < 0.5 && Math.abs(p.lat) > 30) out.push("no seasonal cycle");
  return out;
}
