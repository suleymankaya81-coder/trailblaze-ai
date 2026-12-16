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
  // wave 3 (pilot-wave-3): all 11 parks park-facts-wave3 added park-facts for, given by the task in this
  // order -- all 11 pass the same four gate criteria as waves 1-2 (see
  // scripts/audits/pilot-wave-3/report.md for the 61-slug gate table and the title/description/render
  // audit every one of them was checked against first).
  "black-canyon-of-the-gunnison",
  "congaree-national-park",
  "great-sand-dunes-national-park",
  "guadalupe-mountains-national-park",
  // hot-springs-national-park (pilot-wave-3 update A): re-enabled -- NPS's own fees page states outright
  // "Hot Springs National Park is a fee-free park! There is no entrance fee nor are there any additional
  // charges for the park's brochure, junior ranger program, or ranger-led tours."
  // (https://www.nps.gov/hosp/planyourvisit/fees.htm), so "Free" is complete here; unlike Mammoth Cave and
  // Wind Cave, there is no paid cave tour this park's own source contradicts.
  "hot-springs-national-park",
  "indiana-dunes-national-park",
  "lassen-volcanic-national-park",
  // mammoth-cave-national-park and wind-cave-national-park (pilot-wave-3 update B): were held back because
  // their fees.no_entrance_pass fact alone would read as "the whole visit is free," with nothing on the
  // page saying their ranger-led cave tours are paid separately. Now enabled: fees.paid_extra holds each
  // park's own verbatim NPS sentence about that cave-tour cost (same sourcing rules as every other fact --
  // extracted, never hand-written), and every surface that shows the free-entrance state (fee line, budget
  // row, generated FAQ, Official Information) renders it alongside "No entrance fee."
  "mammoth-cave-national-park",
  "pinnacles-national-park",
  "theodore-roosevelt-national-park",
  "wind-cave-national-park",
  // wave 3c (pilot-wave-3c): the 3 parks park-facts-wave3c added park-facts for -- the exact 3 wave-3
  // flagged as "not delivered" for lacking a Recreation.gov campground (their campgrounds are plain
  // NPS-camping-page listings instead: name + official_url only, no sites/season/hookups). All 3 pass
  // the same four gate criteria as every earlier wave (see scripts/audits/pilot-wave-3c/report.md for the
  // 61-slug gate table and the title/description/render audit, including a specific check that no
  // generated sentence implies private-vehicle access to Denali's Park Road beyond the point most of it
  // is actually closed to non-commercial vehicles).
  "denali-national-park",
  "everglades-national-park",
  "mesa-verde-national-park",
  // wave 4 (pilot-wave-4): the remaining NPS places, park-facts built by scripts/park-facts/wave4.py from
  // each park's own nps.gov fees and camping pages (see scripts/audits/pilot-wave-4/report.md).
  // 4A -- road parks with a row in airport-park.json. Parks with no campground a visitor can drive to carry
  // the park's own verbatim sentence instead (camping_statement), which the gate accepts.
  "biscayne-national-park",
  "carlsbad-caverns-national-park",
  "cuyahoga-valley-national-park",
  "hawaii-volcanoes-national-park",
  "kenai-fjords-national-park",
  "new-river-gorge-national-park",
  "north-cascades-national-park",
  "redwood-national-and-state-parks",
  "saguaro-national-park",
  "voyageurs-national-park",
  "white-sands-national-park",
  // 4B -- NPS-verified airport/road-mile rows, kept off the time-based /airport-to-park table (page_only).
  // Great Basin, Petrified Forest and Wrangell-St. Elias have no NPS drive time, so minutes stays null.
  "great-basin-national-park",
  "petrified-forest-national-park",
  "wrangell-st-elias-national-park",
  "padre-island-national-seashore",
  // 4C -- boat/fly-in places (destination-access.json, each backed by the park's own directions page):
  // no drive estimate, no car/RV blocks, the stored "How to get there" card instead.
  "channel-islands-national-park",
  "dry-tortugas-national-park",
  "isle-royale-national-park",
  "gates-of-the-arctic-national-park",
  "katmai-national-park",
  "lake-clark-national-park",
  "glacier-bay-national-park",
  // NOT enabled: gateway-arch-national-park -- none of its fetched nps.gov pages says anything about
  // camping, so gate criterion (d) has no sourced fact to stand on.
];

/** Documented placeholder for the next rollout wave. Add a slug here only after it passes
 * pilotGateStatus() -- waves 2 and 3's candidates all passed cleanly and are listed directly in
 * PLACE_TRUST_PILOT above, so this placeholder is retired empty rather than reused. */
export const PLACE_TRUST_PILOT_WAVE2: readonly string[] = [];
export const PLACE_TRUST_PILOT_WAVE3: readonly string[] = [];

export const isTrustPilot = (slug: string): boolean => PLACE_TRUST_PILOT.includes(slug);

/**
 * Places kept on the previous layout (top tour card, gear block). Empty: the owner decided 2026-12-16 that the
 * lean layout applies to every place in every country; add a slug here only on an owner decision.
 */
export const LEAN_LAYOUT_EXCLUDED: ReadonlySet<string> = new Set<string>();

/**
 * Lean, vehicle-first page layout (owner decisions 2026-12-16): every place in every country.
 * Layout only: no gear block or gear step, vehicle decision card instead of the top tour card (road places),
 * no unsourced budget/scores, no Harvest Hosts/Campspot/RoverPass cards in the stays section (compact links under the map).
 * Sourced park blocks, generated FAQs and search text still require isTrustPilot.
 * countryCode stays in the signature so callers keep passing it; it no longer decides anything.
 */
export const isLeanLayout = (slug: string, _countryCode?: string | null): boolean =>
  isTrustPilot(slug) || !LEAN_LAYOUT_EXCLUDED.has(slug);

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
