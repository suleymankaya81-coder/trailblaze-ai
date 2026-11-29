// Text for the country/region "Best time to visit <area>: climate averages" pages, built ONLY from stored NASA POWER
// climate averages (+ computed daylight). Pure and browser-safe (no data imports): the server passes the model and
// the per-cell values. Never says "best season" and never claims safety or conditions.
import { monthlyDaylight } from "./daylight";
import { fmtNumber, monthName, toF } from "./placeClimate";
import type { AreaBestTime } from "./countryBestTime";
import type { ClimatePlace } from "./bestTime";

export type L = "en" | "de" | "fr";
/** Unique, data-derived words required per page (owner rule 2026-11-29). */
export const MIN_UNIQUE_WORDS = 250;

export type SubArea = { name: string; cells: ClimatePlace[]; places: number };
export type AreaPageInput = { name: string; model: AreaBestTime; cells: ClimatePlace[]; subAreas: SubArea[]; subAreaKind: "regions" | "halves" };
export type AreaPageText = { h1: string; lead: string[]; sections: { heading: string; lines: string[] }[]; note: string[]; uniqueWords: number };

const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r1 = (x: number) => Math.round(x * 10) / 10;
const argBy = (xs: number[], pick: (a: number, b: number) => boolean) => xs.reduce((best, v, i) => (pick(v, xs[best]) ? i : best), 0);
const yearRain = (c: ClimatePlace) => c.months.reduce((a, m) => a + m.precipMm, 0);
const words = (xs: string[]) => xs.reduce((n, s) => n + s.split(/\s+/).filter(Boolean).length, 0);

function fmt(locale: L, us: boolean) {
  const t = (c: number) => `${fmtNumber(r1(c), locale)} °C${us ? ` (${toF(c)} °F)` : ""}`;
  const M = (i: number) => monthName(i, locale);
  const n = (x: number, d = 0) => fmtNumber(d ? r1(x) : Math.round(x), locale, d);
  return { t, M, n };
}

const GROUPS = [[11, 0, 1], [2, 3, 4], [5, 6, 7], [8, 9, 10]];

export function areaPageText(input: AreaPageInput, locale: L): AreaPageText {
  const { model: a, cells, name } = input;
  const us = a.country === "us";
  const { t, M, n } = fmt(locale, us);
  const w = a.months[a.warmest], k = a.months[a.coolest], dry = a.months[a.driest], wet = a.months[a.wettest];
  const N = a.distinctCells, P = a.places;
  const H1 = { en: `Best time to visit ${name}: climate averages`, de: `Beste Reisezeit für ${name}: Klimamittelwerte`, fr: `Quand partir : ${name}, moyennes climatiques` }[locale];

  // 1. Answer first.
  const lead = {
    en: [
      `Climate averages across ${P} places in ${name} (${N} distinct NASA POWER grid cells) put the warmest month in ${M(a.warmest)}, with a median average high of ${t(w.high)}, and the coolest in ${M(a.coolest)}, with a median average low of ${t(k.low)}.`,
      `The median place is driest in ${M(a.driest)} (about ${n(dry.precipMm)} mm) and wettest in ${M(a.wettest)} (about ${n(wet.precipMm)} mm), and daylight at the median latitude runs from about ${n(a.daylight.shortestH, 1)} hours in ${M(a.daylight.shortestMonth)} to ${n(a.daylight.longestH, 1)} hours in ${M(a.daylight.longestMonth)}.`,
    ],
    de: [
      `Laut Klimamittelwerten über ${P} Orte in ${name} (${N} unterschiedliche NASA-POWER-Rasterzellen) ist der ${M(a.warmest)} der wärmste Monat mit einem mittleren Höchstwert von ${t(w.high)} und der ${M(a.coolest)} der kühlste mit einem mittleren Tiefstwert von ${t(k.low)}.`,
      `Am typischen Ort ist der ${M(a.driest)} am trockensten (etwa ${n(dry.precipMm)} mm) und der ${M(a.wettest)} am nassesten (etwa ${n(wet.precipMm)} mm); das Tageslicht reicht auf der mittleren Breite von etwa ${n(a.daylight.shortestH, 1)} Stunden im ${M(a.daylight.shortestMonth)} bis ${n(a.daylight.longestH, 1)} Stunden im ${M(a.daylight.longestMonth)}.`,
    ],
    fr: [
      `D'après les moyennes climatiques de ${P} lieux de la zone « ${name} » (${N} cellules de grille NASA POWER distinctes), le mois le plus chaud est ${M(a.warmest)}, avec une maximale moyenne médiane de ${t(w.high)}, et le plus frais ${M(a.coolest)}, avec une minimale moyenne médiane de ${t(k.low)}.`,
      `Le lieu médian est le plus sec en ${M(a.driest)} (environ ${n(dry.precipMm)} mm) et le plus arrosé en ${M(a.wettest)} (environ ${n(wet.precipMm)} mm) ; à la latitude médiane, la durée du jour va d'environ ${n(a.daylight.shortestH, 1)} heures en ${M(a.daylight.shortestMonth)} à ${n(a.daylight.longestH, 1)} heures en ${M(a.daylight.longestMonth)}.`,
    ],
  }[locale];

  // 2. Three-month groups (month names only: no season words, valid in both hemispheres).
  const groups = GROUPS.map((g) => {
    const hi = g.map((i) => a.months[i].high), lo = g.map((i) => a.months[i].low), pr = g.map((i) => a.months[i].precipMm);
    const span = `${M(g[0])}–${M(g[2])}`;
    return {
      en: `${span}: median average highs of ${t(Math.min(...hi))} to ${t(Math.max(...hi))}, median lows of ${t(Math.min(...lo))} to ${t(Math.max(...lo))}, and about ${n(med(pr))} mm of rain a month.`,
      de: `${span}: mittlere Höchstwerte von ${t(Math.min(...hi))} bis ${t(Math.max(...hi))}, mittlere Tiefstwerte von ${t(Math.min(...lo))} bis ${t(Math.max(...lo))} und etwa ${n(med(pr))} mm Niederschlag pro Monat.`,
      fr: `${span} : maximales moyennes médianes de ${t(Math.min(...hi))} à ${t(Math.max(...hi))}, minimales de ${t(Math.min(...lo))} à ${t(Math.max(...lo))}, et environ ${n(med(pr))} mm de pluie par mois.`,
    }[locale];
  });

  // 3. Spread and agreement across grid cells.
  const warmestOf = cells.map((c) => argBy(c.months.map((m) => m.high), (x, y) => x > y));
  const wettestOf = cells.map((c) => argBy(c.months.map((m) => m.precipMm), (x, y) => x > y));
  const agreeWarm = warmestOf.filter((i) => i === a.warmest).length, agreeWet = wettestOf.filter((i) => i === a.wettest).length;
  const rains = cells.map(yearRain);
  const spread = {
    en: [
      `In ${M(a.warmest)}, most places see average highs between ${t(w.highP10)} and ${t(w.highP90)}; in ${M(a.coolest)} they range from ${t(k.highP10)} to ${t(k.highP90)}.`,
      `${agreeWarm} of the ${N} grid cells are warmest in ${M(a.warmest)} and ${agreeWet} are wettest in ${M(a.wettest)}.`,
      `Yearly rainfall ranges from about ${n(Math.min(...rains))} mm in the driest cell to about ${n(Math.max(...rains))} mm in the wettest, with a median of ${n(med(rains))} mm.`,
    ],
    de: [
      `Im ${M(a.warmest)} liegen die durchschnittlichen Höchstwerte an den meisten Orten zwischen ${t(w.highP10)} und ${t(w.highP90)}, im ${M(a.coolest)} zwischen ${t(k.highP10)} und ${t(k.highP90)}.`,
      `${agreeWarm} der ${N} Rasterzellen sind im ${M(a.warmest)} am wärmsten und ${agreeWet} im ${M(a.wettest)} am nassesten.`,
      `Der Jahresniederschlag reicht von etwa ${n(Math.min(...rains))} mm in der trockensten Zelle bis etwa ${n(Math.max(...rains))} mm in der nassesten, im Median ${n(med(rains))} mm.`,
    ],
    fr: [
      `En ${M(a.warmest)}, la plupart des lieux ont des maximales moyennes entre ${t(w.highP10)} et ${t(w.highP90)} ; en ${M(a.coolest)}, entre ${t(k.highP10)} et ${t(k.highP90)}.`,
      `${agreeWarm} des ${N} cellules de grille sont les plus chaudes en ${M(a.warmest)} et ${agreeWet} les plus arrosées en ${M(a.wettest)}.`,
      `Les précipitations annuelles vont d'environ ${n(Math.min(...rains))} mm dans la cellule la plus sèche à environ ${n(Math.max(...rains))} mm dans la plus arrosée, avec une médiane de ${n(med(rains))} mm.`,
    ],
  }[locale];

  // 4. Differences inside the area: regions (country pages) or northern/southern halves (region pages).
  const sub = input.subAreas.filter((s) => s.cells.length >= 2).slice(0, 10).map((s) => {
    const highs = Array.from({ length: 12 }, (_, i) => med(s.cells.map((c) => c.months[i].high)));
    const rain = Array.from({ length: 12 }, (_, i) => med(s.cells.map((c) => c.months[i].precipMm)));
    const wi = argBy(highs, (x, y) => x > y), ri = argBy(rain, (x, y) => x > y);
    const yr = med(s.cells.map(yearRain));
    return {
      en: `${s.name} (${s.places} places, ${s.cells.length} grid cells): warmest in ${M(wi)} at a median high of ${t(highs[wi])}, wettest in ${M(ri)} (about ${n(rain[ri])} mm), about ${n(yr)} mm a year.`,
      de: `${s.name} (${s.places} Orte, ${s.cells.length} Rasterzellen): am wärmsten im ${M(wi)} mit einem mittleren Höchstwert von ${t(highs[wi])}, am nassesten im ${M(ri)} (etwa ${n(rain[ri])} mm), etwa ${n(yr)} mm im Jahr.`,
      fr: `${s.name} (${s.places} lieux, ${s.cells.length} cellules) : le plus chaud en ${M(wi)} avec une maximale médiane de ${t(highs[wi])}, le plus arrosé en ${M(ri)} (environ ${n(rain[ri])} mm), environ ${n(yr)} mm par an.`,
    }[locale];
  });

  // 5. Daylight by latitude and grid elevation.
  const lats = cells.map((c) => c.lat);
  const north = Math.max(...lats), south = Math.min(...lats);
  const dn = monthlyDaylight(north), ds = monthlyDaylight(south);
  const elev = cells.map((c) => c.gridElevationM ?? 0);
  const high = elev.filter((e) => e >= 1200).length;
  const light = {
    en: [`At the northernmost grid cell (latitude ${n(north, 1)}°) daylight averages ${n(dn[5], 1)} hours in June and ${n(dn[11], 1)} hours in December; at the southernmost (${n(south, 1)}°) it averages ${n(ds[5], 1)} and ${n(ds[11], 1)} hours.`,
      `${high} of the ${N} grid cells average 1,200 m or more in elevation; the median grid elevation is ${n(med(elev))} m.`],
    de: [`In der nördlichsten Rasterzelle (Breite ${n(north, 1)}°) beträgt das Tageslicht im Juni durchschnittlich ${n(dn[5], 1)} Stunden und im Dezember ${n(dn[11], 1)} Stunden; in der südlichsten (${n(south, 1)}°) ${n(ds[5], 1)} und ${n(ds[11], 1)} Stunden.`,
      `${high} der ${N} Rasterzellen liegen im Mittel auf 1.200 m oder höher; die mittlere Rasterhöhe beträgt ${n(med(elev))} m.`],
    fr: [`Dans la cellule la plus au nord (latitude ${n(north, 1)}°), la durée du jour est en moyenne de ${n(dn[5], 1)} heures en juin et de ${n(dn[11], 1)} heures en décembre ; dans la plus au sud (${n(south, 1)}°), de ${n(ds[5], 1)} et ${n(ds[11], 1)} heures.`,
      `${high} des ${N} cellules de grille se situent en moyenne à 1 200 m ou plus ; l'altitude médiane des cellules est de ${n(med(elev))} m.`],
  }[locale];

  const L10 = {
    en: { months: "Month by month", spread: "How much places differ", sub: input.subAreaKind === "regions" ? "By region" : "North and south", light: "Daylight and elevation" },
    de: { months: "Monat für Monat", spread: "Wie stark sich die Orte unterscheiden", sub: input.subAreaKind === "regions" ? "Nach Region" : "Norden und Süden", light: "Tageslicht und Höhe" },
    fr: { months: "Mois par mois", spread: "Écarts entre les lieux", sub: input.subAreaKind === "regions" ? "Par région" : "Nord et sud", light: "Durée du jour et altitude" },
  }[locale];
  const note = {
    en: ["These are climate averages, not a recommendation of when to travel and not a forecast. Each value is a NASA POWER grid-cell average for the surrounding area, so nearby places can share the same numbers, and conditions at a summit, coast or valley can differ from the cell average."],
    de: ["Dies sind Klimamittelwerte, keine Empfehlung für einen Reisezeitpunkt und keine Vorhersage. Jeder Wert ist ein NASA-POWER-Mittelwert für eine Rasterzelle der Umgebung; benachbarte Orte können daher dieselben Werte haben, und an Gipfeln, Küsten oder in Tälern kann es anders sein als im Zellenmittel."],
    fr: ["Il s'agit de moyennes climatiques, pas d'une recommandation de période de voyage ni d'une prévision. Chaque valeur est une moyenne NASA POWER pour une cellule de grille de la zone : des lieux voisins peuvent partager les mêmes chiffres, et les conditions au sommet, sur la côte ou en vallée peuvent différer de la moyenne."],
  }[locale];
  const sections = [
    { heading: L10.months, lines: groups },
    { heading: L10.spread, lines: spread },
    ...(sub.length >= 2 ? [{ heading: L10.sub, lines: sub }] : []),
    { heading: L10.light, lines: light },
  ];
  return { h1: H1, lead, sections, note, uniqueWords: words([...lead, ...sections.flatMap((s) => s.lines)]) };
}

/** Northern and southern halves of a region's distinct cells (median latitude split), when both have ≥ 3 cells. */
export function halves(cells: ClimatePlace[], slugsByCell: Map<ClimatePlace, number>, locale: L): SubArea[] {
  if (cells.length < 6) return [];
  const m = med(cells.map((c) => c.lat));
  const n = cells.filter((c) => c.lat >= m), s = cells.filter((c) => c.lat < m);
  if (n.length < 3 || s.length < 3) return [];
  const label = { en: ["Northern half", "Southern half"], de: ["Nördliche Hälfte", "Südliche Hälfte"], fr: ["Moitié nord", "Moitié sud"] }[locale];
  const count = (xs: ClimatePlace[]) => xs.reduce((a, c) => a + (slugsByCell.get(c) ?? 1), 0);
  return [{ name: label[0], cells: n, places: count(n) }, { name: label[1], cells: s, places: count(s) }];
}
