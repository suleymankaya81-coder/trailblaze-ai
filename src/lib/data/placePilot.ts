/**
 * Place pages running the "trust" rules: sourced fees/campgrounds/in-park lodging on the place page, one stay length,
 * a cost box built only from stored facts, no unsourced scores or daily budget, membership wording for Harvest Hosts.
 * Extend PLACE_TRUST_PILOT to roll the rules out further; every pilot behaviour reads this one gate.
 *
 * pilot-wave-1: title/description used to be a hand-written PLACE_SEARCH_TEXT entry per park (Yellowstone
 * only). Generalized: pilotSearchText() now builds the same style of title/description from this park's
 * own stored data (airport-park.json, park-facts campgrounds, the real route day count) instead of prose
 * written per park, so the same function works for every pilot park without new hand-written text. DE/FR
 * variants go through the site's normal phrase-table lookup (tp()); a park without a translated phrase
 * entry shows the English text, same as any other untranslated generated string on the site.
 */
import { tp, type Locale } from "@/lib/i18n";
import { fitText, TITLE_MAX, DESCRIPTION_MAX } from "@/lib/seo/routeSeo";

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
];

/** Documented placeholders for the next rollout waves. Add a slug here only after it passes pilotGateStatus(). */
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
  /** True only when park-facts has at least one campground with a sourced RV/vehicle length fact. */
  hasRvData: boolean;
};

/** "Yellowstone Trip Planner: BZN Airport, Car & RV, Map" -- generated, not written per park. */
function titleCandidates(input: PilotSearchTextInput, iata: string): string[] {
  const rv = input.hasRvData ? " & RV" : "";
  return [
    `${input.parkName} Trip Planner: ${iata} Airport, Car${rv}, Map`,
    `${input.parkName}: ${iata} Airport, Car${rv}, Map`,
    `${input.parkName}: ${iata} Airport & Map`,
  ];
}

function descriptionCandidates(input: PilotSearchTextInput, iata: string, airportName: string): string[] {
  const rv = input.hasRvData ? " and RV" : "";
  const days = input.dayCount && input.dayCount > 1 ? `${input.dayCount}-day core route map, car${rv} rental from the airport` : `route map, car${rv} rental`;
  return [
    `Fly into ${airportName} (${iata}) for ${input.parkName}: ${days}, park campgrounds, in-park lodges and entrance fees.`,
    `Fly into ${airportName} (${iata}) for ${input.parkName}: route map, car${rv} rental, park campgrounds, in-park lodges and entrance fees.`,
    `Fly into ${iata} for ${input.parkName}: car${rv} rental, campgrounds and entrance fees.`,
  ];
}

/**
 * Generated reviewed search-result text for pilot places (owner request 2026-12-11; generalized
 * pilot-wave-1): the title leads with the arrival airport and car/RV rental, the page's real strengths,
 * instead of the generic "Trip Planner" wording every large site ranks for. Titles ≤ 60 and descriptions
 * 70–160 characters (seoInvariants limits). Returns null when there is no stored airport to build a title
 * from, or the slug is not a pilot park.
 */
export function pilotSearchText(slug: string, input: PilotSearchTextInput, locale: Locale = "en"): { title: string; description: string } | null {
  if (!isTrustPilot(slug) || !input.airportIata || !input.airportName) return null;
  const title = fitText(titleCandidates(input, input.airportIata), TITLE_MAX);
  const description = fitText(descriptionCandidates(input, input.airportIata, input.airportName), DESCRIPTION_MAX);
  return { title: tp(locale, title), description: tp(locale, description) };
}
