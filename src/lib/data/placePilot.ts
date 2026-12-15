/**
 * Place pages running the "trust" rules: sourced fees/campgrounds/in-park lodging on the place page, one stay length,
 * a cost box built only from stored facts, no unsourced scores or daily budget, membership wording for Harvest Hosts.
 * Extend PLACE_TRUST_PILOT to roll the rules out further; every pilot behaviour reads this one gate.
 *
 * pilot-wave-1: title/description used to be a hand-written PLACE_SEARCH_TEXT entry per park (Yellowstone
 * only). Generalized: pilotSearchText() now builds the same style of title/description from this park's
 * own stored data (airport-park.json, park-facts campgrounds, the real route day count) instead of prose
 * written per park, so the same function works for every pilot park without new hand-written text.
 *
 * pilot-wave-1-fix: every part of the title/description is now conditioned on real, rendered data --
 * "car"/"RV" rental wording only when the place page's own vehicle-decision card renders that option
 * (PilotContentFlags.hasCarRental/hasRvRental, from pilotFacts.ts's pilotContentFlags()), "in-park lodges"
 * only when park-facts has sourced lodging (the same condition InsideThePark.tsx renders on), and
 * "entrance fees" vs "parking tag fees" vs nothing from the access rule's own rule_type (pilotFeeKind) --
 * never assumed true for every park the way the first draft did (only Yellowstone has sourced lodging;
 * Great Smoky Mountains has a parking tag, not an entrance fee). The title/description are now built from
 * small, separately translated pieces (tp()) rather than one whole-sentence phrase-table lookup, so a
 * German/French reader sees German/French wording for every pilot park, not just an untranslated English
 * fallback -- see phrases.de.ts / phrases.fr.ts for the template patterns this relies on.
 */
import { tp, type Locale } from "@/lib/i18n";
import { fitText, TITLE_MAX, DESCRIPTION_MAX } from "@/lib/seo/routeSeo";
import type { PilotFeeKind } from "./pilotFacts";

export const PLACE_TRUST_PILOT: readonly string[] = [
  "yellowstone",
  // wave 1 (pilot-wave-1): all 9 pass the completeness gate's four checkable criteria (airport-park.json
  // row, access-rules.json row, sourced fees, sourced campground) -- see pilotGate.ts and
  // scripts/audits/pilot-wave-1/report.md for the gate table and the one criterion (an official photo)
  // this sandbox could not verify live.
  "yosemite",
  "zion",
  "grand-canyon",
  "glacier",
  "acadia",
  "rocky-mountain",
  "grand-teton",
  "arches-national-park",
  "great-smoky-mountains",
  // wave 2 (pilot-wave-2): the 14 parks park-facts-wave2-data and park-facts-crla added park-facts for,
  // in the task's priority order -- all 14 pass the same four gate criteria as wave 1 (see
  // scripts/audits/pilot-wave-2/report.md for the 61-slug gate table and the title/description/campground/
  // fee-display audit every one of them was checked against before being added here).
  "olympic",
  "joshua-tree",
  "bryce-canyon",
  "mount-rainier",
  "shenandoah",
  "haleakala-national-park",
  "death-valley-national-park",
  "canyonlands-national-park",
  "capitol-reef-national-park",
  "sequoia-national-park",
  "kings-canyon-national-park",
  "badlands-national-park",
  "big-bend-national-park",
  "crater-lake-national-park",
  // wave 3 (pilot-wave-3): 8 of the 11 parks park-facts-wave3 added park-facts for, given by the task in
  // this order -- all 8 pass the same four gate criteria as waves 1-2 (see
  // scripts/audits/pilot-wave-3/report.md for the 61-slug gate table and the title/description/render
  // audit every one of them was checked against first).
  "black-canyon-of-the-gunnison",
  "congaree-national-park",
  "great-sand-dunes-national-park",
  "guadalupe-mountains-national-park",
  "indiana-dunes-national-park",
  "lassen-volcanic-national-park",
  "pinnacles-national-park",
  "theodore-roosevelt-national-park",
  // Held back (pilot-wave-3): hot-springs-national-park, mammoth-cave-national-park and
  // wind-cave-national-park pass the gate and keep their park-facts data, but are intentionally NOT
  // enabled yet -- their fees.no_entrance_pass fact makes the page say "Free"/"no entrance fee" with
  // nothing on the page stating that Mammoth Cave's and Wind Cave's ranger-led cave tours, and Hot
  // Springs' historic bathhouse/spa services, are paid separately. That would read as "the whole visit is
  // free," which the site has no sourced fact to actually support. Enable them once a real sourced tour/
  // bathhouse fee fact exists (same path as every other fact: extracted, never hand-written) or the owner
  // decides how to phrase the caveat without overstating what "free entrance" means.
];

/** Documented placeholder for the next rollout wave. Add a slug here only after it passes
 * pilotGateStatus() -- waves 2 and 3's candidates all passed cleanly and are listed directly in
 * PLACE_TRUST_PILOT above, so this placeholder is retired empty rather than reused. */
export const PLACE_TRUST_PILOT_WAVE2: readonly string[] = [];
export const PLACE_TRUST_PILOT_WAVE3: readonly string[] = [];

export const isTrustPilot = (slug: string): boolean => PLACE_TRUST_PILOT.includes(slug);

export type PilotSearchTextInput = {
  /** This place's display name (dest.name), e.g. "Yellowstone", "Great Smoky Mountains". */
  parkName: string;
  airportIata: string | null;
  airportName: string | null;
  /** The real route's day count (dest.travelPlan?.days.length), or null when there is no stored plan. */
  dayCount: number | null;
  /** Whether the place page's own vehicle-decision card actually renders a car/SUV option. */
  hasCarRental: boolean;
  /** Whether it renders an RV option AND park-facts has a sourced RV/campground-length fact. */
  hasRvRental: boolean;
  /** Whether park-facts has at least one sourced campground. */
  hasCampgrounds: boolean;
  /** Whether park-facts has at least one sourced in-park lodging name (InsideThePark's own condition). */
  hasLodging: boolean;
  feeKind: PilotFeeKind;
};

const AND_WORD: Record<Locale, string> = { en: "and", de: "und", fr: "et" };

/** "X, Y and Z" / "X, Y und Z" / "X, Y et Z" -- the last item joined with the localized word for "and". */
function localizedJoin(locale: Locale, parts: (string | null | undefined | false)[]): string {
  const clean = parts.filter((p): p is string => !!p);
  if (clean.length === 0) return "";
  if (clean.length === 1) return clean[0];
  return `${clean.slice(0, -1).join(", ")} ${AND_WORD[locale]} ${clean[clean.length - 1]}`;
}

/** Title-case vehicle phrase for the title only ("Car & RV" / "Car"); "&" is a symbol, not a word, so it
 *  does not need a per-locale joiner. */
function titleVehiclePhrase(locale: Locale, input: PilotSearchTextInput): string | null {
  if (input.hasRvRental) return `${tp(locale, "Car")} & ${tp(locale, "RV")}`;
  if (input.hasCarRental) return tp(locale, "Car");
  return null;
}

/** Lower-case (English-style) rental clause for the description body -- its own fixed phrases per locale,
 *  never derived from the title's capitalized words, since German/French common nouns keep their own
 *  capitalization rules mid-sentence. */
function bodyVehicleClause(locale: Locale, input: PilotSearchTextInput): string | null {
  if (input.hasRvRental) return tp(locale, "car and RV rental");
  if (input.hasCarRental) return tp(locale, "car rental");
  return null;
}

function feeWord(locale: Locale, feeKind: PilotFeeKind): string | null {
  if (feeKind === "entrance") return tp(locale, "entrance fees");
  if (feeKind === "parking_tag") return tp(locale, "parking tag fees");
  // park-facts-wave3: a real, sourced fact ("no entrance fee") worth naming, never the words "entrance fees".
  if (feeKind === "no_entrance_pass") return tp(locale, "no entrance fee");
  return null;
}

// ---- title --------------------------------------------------------------------------------------------

function titleCandidates(locale: Locale, input: PilotSearchTextInput, iata: string): string[] {
  const lead = tp(locale, `${input.parkName} Trip Planner`);
  const iataAirport = tp(locale, `${iata} Airport`);
  const mapWord = tp(locale, "Map");
  const vehicle = titleVehiclePhrase(locale, input);
  return [
    `${lead}: ${[iataAirport, vehicle, mapWord].filter(Boolean).join(", ")}`,
    `${input.parkName}: ${[iataAirport, vehicle, mapWord].filter(Boolean).join(", ")}`,
    `${input.parkName}: ${iataAirport} & ${mapWord}`,
  ];
}

// ---- description ----------------------------------------------------------------------------------------

/** "Nearest airport: X (Y) for Z:" -- translated as one lead sentence (see the whole-string patterns in
 *  phrases.de.ts / phrases.fr.ts), so word order can flip correctly per language. */
function leadSentence(locale: Locale, airportName: string, iata: string, parkName: string): string {
  return tp(locale, `Nearest airport: ${airportName} (${iata}) for ${parkName}:`);
}

function routeClause(locale: Locale, dayCount: number | null): string {
  if (dayCount && dayCount > 1) return tp(locale, `${dayCount}-day core route map`);
  return tp(locale, "route map");
}

function bodyClauses(locale: Locale, input: PilotSearchTextInput, dayCount: number | null): string[] {
  return [
    routeClause(locale, dayCount),
    bodyVehicleClause(locale, input),
    input.hasCampgrounds ? tp(locale, "park campgrounds") : null,
    input.hasLodging ? tp(locale, "in-park lodges") : null,
    feeWord(locale, input.feeKind),
  ].filter((p): p is string => !!p);
}

function descriptionCandidates(locale: Locale, input: PilotSearchTextInput, iata: string, airportName: string): string[] {
  const lead = leadSentence(locale, airportName, iata, input.parkName);
  const shortLead = tp(locale, `Nearest airport ${iata} for ${input.parkName}:`);
  const fullBody = localizedJoin(locale, bodyClauses(locale, input, null));
  const minimalBody = localizedJoin(locale, [bodyVehicleClause(locale, input), feeWord(locale, input.feeKind)]);
  return [
    `${lead} ${localizedJoin(locale, bodyClauses(locale, input, input.dayCount))}.`,
    `${lead} ${fullBody}.`,
    `${shortLead} ${fullBody}.`,
    `${shortLead} ${minimalBody}.`,
  ];
}

/**
 * Generated reviewed search-result text for pilot places (owner request 2026-12-11; generalized
 * pilot-wave-1, data-backed per part pilot-wave-1-fix): the title leads with the arrival airport and
 * whichever vehicle rental the page actually offers, the description names only the parts this park's own
 * data and page actually have (campgrounds, in-park lodges, car/RV rental, entrance or parking-tag fees).
 * Titles ≤ 60 and descriptions 70–160 characters (seoInvariants limits). Returns null when there is no
 * stored airport to build a title from, or the slug is not a pilot park.
 */
export function pilotSearchText(slug: string, input: PilotSearchTextInput, locale: Locale = "en"): { title: string; description: string } | null {
  if (!isTrustPilot(slug) || !input.airportIata || !input.airportName) return null;
  const title = fitText(titleCandidates(locale, input, input.airportIata), TITLE_MAX);
  const description = fitText(descriptionCandidates(locale, input, input.airportIata, input.airportName), DESCRIPTION_MAX);
  return { title, description };
}
