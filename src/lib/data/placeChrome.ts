// Access-aware page chrome and above-the-fold facts for place pages, built only from stored/computed facts.
// The access decision is the single one in destinationAccess.ts (also used by the page-family rules).
import { isFerryDestination, isNonRoadDestination } from "./destinationAccess";
import { formatDriveShort } from "@/lib/seo/flyDrive";
import { fmtNumber, monthName, toF, type PlaceClimate } from "@/lib/climate/placeClimate";
import { corridorPartnerLinks } from "@/lib/affiliates/corridorPartners";

type L = "en" | "de" | "fr";
export type AccessKind = "road" | "ferry" | "fly-in";

/** One access kind per place, from the same decision the family eligibility uses. */
export function accessKind(slug: string, accessType?: string | null): AccessKind {
  if (isFerryDestination(slug, accessType)) return "ferry";
  return isNonRoadDestination(slug, accessType) ? "fly-in" : "road";
}

/**
 * Which vehicle blocks a place page renders: the vitrin's RV row and car rows (and their chips) use exactly this,
 * so the hero subtitle can never promise a block that is not on the page. Non-road places render none.
 */
export function vehicleBlocks(slug: string, accessType?: string | null, links: { car?: string | null; motorhome?: string | null } = corridorPartnerLinks(slug)) {
  const road = accessKind(slug, accessType) === "road";
  return { rv: road && Boolean(links.motorhome), car: road && Boolean(links.car) };
}

export type SubtitleKind = AccessKind | "road-car" | "road-plain";
const SUBTITLE: Record<SubtitleKind, Record<L, string>> = {
  road: { en: "Trip planner: map, stays & RV rentals", de: "Reiseplaner: Karte, Unterkünfte & Wohnmobile", fr: "Planificateur de voyage : carte, hébergements et camping-cars" },
  "road-car": { en: "Trip planner: map, stays & car rentals", de: "Reiseplaner: Karte, Unterkünfte & Mietwagen", fr: "Planificateur de voyage : carte, hébergements et voitures de location" },
  "road-plain": { en: "Trip planner: map & stays", de: "Reiseplaner: Karte & Unterkünfte", fr: "Planificateur de voyage : carte et hébergements" },
  ferry: { en: "Trip planner: map, ferry & stays", de: "Reiseplaner: Karte, Fähre & Unterkünfte", fr: "Planificateur de voyage : carte, ferry et hébergements" },
  "fly-in": { en: "Trip planner: map, transfers & stays", de: "Reiseplaner: Karte, Transfers & Unterkünfte", fr: "Planificateur de voyage : carte, transferts et hébergements" },
};
/** Hero subtitle under the place name (visible H1 only; titles and descriptions are unchanged). Road places say
 *  "RV rentals" only when the RV block renders, "car rentals" when only the car block renders, else "map & stays". */
export function heroSubtitle(kind: AccessKind, locale: L = "en", blocks?: { rv: boolean; car: boolean }): string {
  if (kind !== "road" || !blocks) return SUBTITLE[kind][locale];
  return SUBTITLE[blocks.rv ? "road" : blocks.car ? "road-car" : "road-plain"][locale];
}

/** Warmest month (highest mean high) and driest month (lowest precipitation) from the climate averages. */
export function climateHighlights(c: PlaceClimate | null | undefined) {
  if (!c || c.months.length !== 12) return null;
  const hi = c.months.map((m) => m.high), pr = c.months.map((m) => m.precipMm), lo = c.months.map((m) => m.low);
  const warm = hi.reduce((b, v, i) => (v > hi[b] ? i : b), 0);
  const dry = pr.reduce((b, v, i) => (v < pr[b] ? i : b), 0);
  return {
    warmest: { month: warm, high: hi[warm] },
    driest: { month: dry, precipMm: pr[dry] },
    maxHigh: hi[warm], minLow: Math.min(...lo), maxPrecipMm: Math.max(...pr),
  };
}

const LABEL: Record<string, Record<L, string>> = {
  airport: { en: "Arrival airport", de: "Ankunftsflughafen", fr: "Aéroport d'arrivée" },
  drive: { en: "Airport drive", de: "Fahrt ab Flughafen", fr: "Trajet depuis l'aéroport" },
  days: { en: "Suggested stay", de: "Empfohlene Dauer", fr: "Durée suggérée" },
  warmest: { en: "Warmest month", de: "Wärmster Monat", fr: "Mois le plus chaud" },
  driest: { en: "Driest month", de: "Trockenster Monat", fr: "Mois le plus sec" },
};
export const chipLabel = (key: keyof typeof LABEL, locale: L) => LABEL[key][locale];

export type FactChip = { key: "airport" | "drive" | "days" | "warmest" | "driest"; label: string; value: string; translate?: boolean };

const temp = (c: number, locale: L, us: boolean) => `${fmtNumber(c, locale, 0)} °C${us ? ` (${toF(c)} °F)` : ""}`;

/** The warmest/driest month chips (also used in the hero when no verified season exists). Never a "best time". */
export function climateChips(c: PlaceClimate | null | undefined, locale: L, us = false): FactChip[] {
  const h = climateHighlights(c);
  if (!h) return [];
  return [
    { key: "warmest", label: chipLabel("warmest", locale), value: `${monthName(h.warmest.month, locale)} · ${temp(h.warmest.high, locale, us)}` },
    { key: "driest", label: chipLabel("driest", locale), value: `${monthName(h.driest.month, locale)} · ${Math.round(h.driest.precipMm)} mm` },
  ];
}

type ChipInput = { slug: string; accessType?: string | null; airportCode: string | null; airportName?: string | null; driveMinutes: number | null; tripDurationDays: string | null; climate: PlaceClimate | null; countryCode?: string | null };
/** Up to four answer-card chips; a chip is omitted when its fact is missing. Drive time only for road access. */
export function answerChips(d: ChipInput, locale: L): FactChip[] {
  const chips: FactChip[] = [];
  if (d.airportCode) chips.push({ key: "airport", label: chipLabel("airport", locale), value: d.airportCode });
  if (accessKind(d.slug, d.accessType) === "road" && d.driveMinutes != null && d.driveMinutes > 0) chips.push({ key: "drive", label: chipLabel("drive", locale), value: formatDriveShort(d.driveMinutes) });
  if (d.tripDurationDays?.trim()) chips.push({ key: "days", label: chipLabel("days", locale), value: d.tripDurationDays.trim(), translate: true });
  // °F only when the place is known to be in the US (a missing country never defaults to US units).
  chips.push(...climateChips(d.climate, locale, d.countryCode === "us"));
  return chips.slice(0, 4);
}

const CTA: Record<L, string> = { en: "Plan & book this trip", de: "Diese Reise planen & buchen", fr: "Planifier et réserver ce voyage" };
export const planAndBookLabel = (locale: L) => CTA[locale];

/* ---------- "How to get there" (non-road places): steps only from stored facts ---------- */
type AccessFacts = {
  slug: string; name?: string | null; aliases?: string[] | null; accessType?: string | null; airportCode: string | null; airportName: string | null; permitSourceUrl?: string | null;
  travelPlan?: { vehicle?: string | null; intel: { kind: string; text: string }[]; days: { start?: string | null; driving?: string | null; note?: string | null }[] } | null;
};
// "daily ferries from Naples" / "Fähren ab Neapel" / "ferries au départ de Naples" → the named port, only when the
// stored text names one. Boat words and "from" in en/de/fr; the place itself is never its own departure point.
const BOAT = "[Ff]err(?:y|ies)|[Bb]oats?|[Hh]ydrofoils?|[Ww]ater ?taxis?|[Ss]ailings?|[Cc]rossings?|[Ff]ähre[n]?|[Bb]oote?|[Ss]chiffe?|[Tt]ragflügelboote?|[Ww]assertaxis?|[Üü]berfahrt(?:en)?|[Bb]ateaux?|[Nn]avettes?|[Hh]ydroglisseurs?|[Tt]raversées?|[Vv]edettes?";
const FROM = "from|ab|von|aus|depuis|au départ de|de";
const PLACE = "((?:[A-Z\\u00C0-\\u00DE][\\p{L}'’.-]+)(?: (?:[A-Z\\u00C0-\\u00DE][\\p{L}'’.-]+|de|di|la|le|del)){0,3})";
const DEPARTURE = new RegExp(`(?<![\\p{L}])(?:${BOAT})(?![\\p{L}])[^.;"]{0,40}?(?<![\\p{L}])(?:${FROM}) ${PLACE}`, "gu");
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
/** The place's own names: its name, its aliases and the parts of a combined name ("Capri and the Blue Grotto" → "Capri"). */
export function ownNames(name?: string | null, aliases?: string[] | null): Set<string> {
  const out = new Set<string>();
  for (const n of [name ?? "", ...(aliases ?? [])]) {
    if (!n.trim()) continue;
    out.add(fold(n));
    for (const part of n.split(/\s+(?:and|und|et|&)\s+|\s+[–-]\s+|\s*[/(),]\s*/)) if (part.trim()) out.add(fold(part.replace(/^the\s+/i, "")));
  }
  return out;
}
export function departurePoint(texts: (string | null | undefined)[], own: Set<string> = new Set()): string | null {
  for (const t of texts) {
    if (!t) continue;
    for (const m of t.matchAll(DEPARTURE)) {
      const point = m[1].replace(/[.'’-]+$/, "");
      if (!own.has(fold(point))) return point;
    }
  }
  return null;
}
/** A note may sit under "Cross by boat" / "Arrange the final transfer" only when it is about a boat or transfer. */
const CROSSING_WORD = /(?<![\p{L}])(?:boats?|ferr(?:y|ies)|hydrofoils?|crossings?|sailings?|transfers?|water[- ]?taxis?|boote?|fähren?|tragflügelboote?|überfahrt(?:en)?|transfers?|wassertaxis?|schiffe?|bateaux?|ferrys?|hydroglisseurs?|traversées?|transferts?|navettes?|bateaux?-taxis?|vedettes?)(?![\p{L}])/iu;
export const isCrossingNote = (text: string | null | undefined): boolean => !!text && CROSSING_WORD.test(text);
export type AccessStep = { n: number; title: string; detail?: string };
const AT = {
  title: { en: "How to get there", de: "So kommen Sie hin", fr: "Comment s'y rendre" },
  ferryLead: { en: "No road route: the island is reached by scheduled boat.", de: "Keine Straßenverbindung: Die Insel erreichen Sie mit dem Linienboot.", fr: "Pas d'accès routier : l'île se rejoint en bateau régulier." },
  flyLead: { en: "No airport-to-park road route: the last leg is a flight, boat or guided transfer.", de: "Keine Straße vom Flughafen zum Park: Die letzte Etappe ist ein Flug, Boot oder geführter Transfer.", fr: "Pas de route de l'aéroport au parc : la dernière étape se fait en avion, en bateau ou en transfert guidé." },
  fly: { en: "Fly to", de: "Flug nach", fr: "Vol vers" },
  port: { en: "Get to the departure port:", de: "Weiter zum Abfahrtshafen:", fr: "Rejoindre le port de départ :" },
  point: { en: "Get to the departure point:", de: "Weiter zum Ausgangspunkt:", fr: "Rejoindre le point de départ :" },
  boat: { en: "Cross by boat", de: "Überfahrt mit dem Boot", fr: "Traversée en bateau" },
  transfer: { en: "Arrange the final transfer", de: "Letzten Transfer organisieren", fr: "Organiser le dernier transfert" },
  official: { en: "Check access info", de: "Zugangsinfos prüfen", fr: "Voir les infos d'accès" },
  notes: { en: "Check access notes", de: "Zugangshinweise prüfen", fr: "Voir les notes d'accès" },
  tour: { en: "Easiest way in: a guided boat tour", de: "Am einfachsten: eine geführte Bootstour", fr: "Le plus simple : une excursion guidée en bateau" },
  after: { en: "After the island: car on the mainland at", de: "Nach der Insel: Mietwagen auf dem Festland in", fr: "Après l'île : voiture sur le continent à" },
} as const;
export const accessText = (k: keyof typeof AT, locale: L) => AT[k][locale];

/** Steps for the "How to get there" card: 1 fly in (stored airport), 2 departure point (only if stored), 3 crossing/transfer (stored note). */
export function accessCard(d: AccessFacts, locale: L) {
  const kind = accessKind(d.slug, d.accessType);
  const plan = d.travelPlan;
  const accessNote = plan?.intel.find((i) => i.kind === "access")?.text?.trim() || null;
  const firstDay = plan?.days[0];
  // The first stored note that is actually about the crossing/transfer; a plain driving note is never shown here.
  const note = [accessNote, plan?.vehicle?.trim(), firstDay?.driving?.trim()].find((t) => isCrossingNote(t)) ?? null;
  const steps: AccessStep[] = [];
  if (d.airportCode) steps.push({ n: 0, title: `${AT.fly[locale]} ${d.airportName ? `${d.airportName} (${d.airportCode})` : d.airportCode}` });
  const dep = departurePoint([accessNote, firstDay?.note, firstDay?.driving, firstDay?.start], ownNames(d.name, d.aliases));
  if (dep) steps.push({ n: 0, title: `${(kind === "ferry" ? AT.port : AT.point)[locale]} ${dep}` });
  if (note) steps.push({ n: 0, title: (kind === "ferry" ? AT.boat : AT.transfer)[locale], detail: note });
  steps.forEach((s, i) => (s.n = i + 1));
  let host: string | null = null;
  try { host = d.permitSourceUrl ? new URL(d.permitSourceUrl).hostname.replace(/^www\./, "") : null; } catch { host = null; }
  return {
    kind, title: AT.title[locale], lead: (kind === "ferry" ? AT.ferryLead : AT.flyLead)[locale], steps,
    official: host ? { href: d.permitSourceUrl as string, label: `${AT.official[locale]} · ${host}` } : null,
    // Thin facts (fewer than two steps) render the short card: no empty step list, no reserved space.
    short: steps.length < 2,
  };
}
export { oddLastSpan } from "@/lib/ui/oddLastSpan";
