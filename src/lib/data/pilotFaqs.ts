/**
 * pilot-wave-1: generates the trust-pilot place page's data-only FAQs -- exactly the three kinds of
 * question this task allows (entry rules, which airport, entrance fee source), each shown only when its
 * backing data exists. Replaces the old hand-written per-park paragraphs in destinationAnswers.ts (which
 * named Yellowstone's own airport and campground figures in prose) with one generic function any
 * trust-pilot park can use. No invented wording beyond the stored facts; a question whose data is missing
 * is simply not included.
 *
 * pilot-wave-1-fix:
 * - Returns already-localized {question, answer} for en/de/fr: the question is one whole-string pattern
 *   (the English text, run through tp() -- see the DE_PATTERNS/FR_PATTERNS entries in phrases.de.ts /
 *   phrases.fr.ts), and the answer is built from small translatable pieces (also tp()'d) around the
 *   park's actual data. The quoted NPS sentence itself is never translated -- translating an official
 *   quote would mean claiming NPS said something it did not say in that language, the same rule
 *   AccessTableDE.tsx already follows for the /no-reservation table.
 * - Skips a category outright when this park already has an editorial Q&A on the same topic (Yellowstone,
 *   Grand Canyon), so a visitor never sees the same question twice with two different answers.
 * - The entrance-fee question separates "no entrance fee, a parking tag is required instead" (Great Smoky
 *   Mountains) from an actual entrance fee, using the access rule's own rule_type rather than guessing
 *   from the fee row labels.
 * - A conflict row (Glacier) carries both NPS pages' source links (sourceUrl2), never collapsing two
 *   disagreeing pages into one link.
 */
import type { AnswerLink, TravelAnswer } from "./destinationAnswers";
import { yearSuffixFor, type AccessRow, type AccessRule } from "./accessRules";
import { driveBand, formatDriveBand } from "./airportPark";
import { feesOneLine, quoted, FEE_FREE_LEAD, NPS_STATES, type ParkFactsView } from "./parkFacts";
import type { PilotAirportFact, PilotFeeKind } from "./pilotFacts";
import { tp, type Locale } from "@/lib/i18n";

// ---- topic dedupe against editorial Q&As (destinationAnswers.ts) -----------------------------------

type FaqTopic = "entry" | "airport" | "fee";
const TOPIC_PATTERN: Record<FaqTopic, RegExp> = {
  entry: /reservation.*(enter|entry)|(enter|entry).*reservation/,
  airport: /airport/,
  fee: /\bcost\b|\bfee\b|\bentrance fee\b/,
};

function normalize(q: string): string {
  return q.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

/** True when one of this park's own editorial questions already covers the same topic. */
function hasEditorialTopic(editorialQuestions: string[], topic: FaqTopic): boolean {
  return editorialQuestions.some((q) => TOPIC_PATTERN[topic].test(normalize(q)));
}

// ---- small translatable pieces (exact phrases + the few whole-string patterns that carry a quote/number) --

function localizedYearPhrase(rule: Pick<AccessRule, "status" | "season_year">, locale: Locale): string {
  const suffix = yearSuffixFor(rule);
  if (!suffix) return "";
  const phrase = suffix.mode === "in" ? `in ${suffix.year}` : `(${suffix.year} season)`;
  return ` ${tp(locale, phrase)}`;
}

const LEAD = {
  not_required: "No — a reservation is not required to enter",
  recommended: "Not required, but recommended",
  required: "Yes — a reservation is required",
} as const;
const NOT_STATED = "Not stated on the NPS pages we read — check before you go.";
const CONFLICT_LEAD = "NPS pages disagree on this.";
const CONFLICT_ONE = "One page states:";
const CONFLICT_ANOTHER = "Another states:";
const CONFLICT_CHECK = "Check the official NPS page before you go.";

function entryRuleFaq(parkName: string, row: AccessRow, fallbackSourceUrl: string, locale: Locale): TravelAnswer {
  const question = tp(locale, `Do I need a reservation to enter ${parkName}?`);
  if (row.conflictRules) {
    const [r1, r2] = row.conflictRules;
    const answer = [
      tp(locale, CONFLICT_LEAD),
      tp(locale, CONFLICT_ONE), `${quoted(r1.quote ?? "", locale)}.`,
      tp(locale, CONFLICT_ANOTHER), `${quoted(r2.quote ?? "", locale)}.`,
      tp(locale, CONFLICT_CHECK),
    ].join(" ");
    return { question, answer, sourceUrl: r1.source_url ?? fallbackSourceUrl, sourceUrl2: r2.source_url ?? undefined };
  }
  const rule = row.entryRule;
  const sourceUrl = row.sourceUrl ?? fallbackSourceUrl;
  if (!rule || rule.status === "none_listed" || !rule.quote) {
    return { question, answer: tp(locale, NOT_STATED), sourceUrl };
  }
  const year = localizedYearPhrase(rule, locale);
  const lead = rule.status === "not_required" ? LEAD.not_required : rule.status === "recommended" ? LEAD.recommended : LEAD.required;
  const answer = `${tp(locale, lead)}${year}. ${tp(locale, NPS_STATES)} ${quoted(rule.quote, locale)}`;
  return { question, answer, sourceUrl };
}

/** link-magnet-1: every airport answer on a pilot park page links to the full airport table. */
export const AIRPORT_TABLE_LINK: AnswerLink = { to: "/airport-to-park", label: "Airports and drive times for all US national parks" };

function airportFaq(parkName: string, airport: PilotAirportFact, fallbackSourceUrl: string, locale: Locale): TravelAnswer {
  const question = tp(locale, `Which airport should I fly into for ${parkName}?`);
  const sourceUrl = airport.sourceUrl ?? fallbackSourceUrl;
  if (airport.source === "nps_directions_2026-12-16" && airport.distanceMiles != null) {
    const endpoint = airport.endpoint ?? parkName;
    const answer = airport.minutes != null
      ? tp(locale, `${airport.name} (${airport.iata}): NPS states ${airport.minutes} minutes and ${airport.distanceMiles} miles from ${endpoint}.`)
      : tp(locale, `${airport.name} (${airport.iata}): NPS gives ${airport.distanceMiles} miles to ${endpoint}; no drive time is stated.`);
    return { question, answer, sourceUrl, moreLink: AIRPORT_TABLE_LINK };
  }
  if (airport.minutes == null) {
    return { question, answer: `${airport.name} (${airport.iata}).`, sourceUrl, moreLink: AIRPORT_TABLE_LINK };
  }
  const band = formatDriveBand(driveBand(airport.minutes), locale);
  const answer = tp(locale, `${airport.name} (${airport.iata}) is about ${band} away by car (estimate — times vary with traffic, season and the entrance you use).`);
  return { question, answer, sourceUrl, moreLink: AIRPORT_TABLE_LINK };
}

const FEE_ENTRANCE_LABEL = "Entrance fees:";
const FEE_ANNUAL_LABEL = "Annual park pass:";
const FEE_NO_ENTRANCE = "No per-vehicle entrance fee.";
const FEE_PARKING_TAG_WITH_PRICE = "A parking tag is required instead:";
const FEE_PARKING_TAG_NO_PRICE = "A parking tag is required instead.";

function feeFaq(parkName: string, accessRow: AccessRow | null, feeKind: PilotFeeKind, parkFacts: ParkFactsView | null, fallbackSourceUrl: string, locale: Locale): TravelAnswer | null {
  if (feeKind === "none") return null;
  const question = tp(locale, `What does it cost to enter ${parkName}?`);
  const fees = parkFacts ? feesOneLine(parkFacts) : null;
  const sourceUrl = fees?.source ?? accessRow?.sourceUrl ?? fallbackSourceUrl;
  if (feeKind === "parking_tag") {
    if (!fees) return { question, answer: `${tp(locale, FEE_NO_ENTRANCE)} ${tp(locale, FEE_PARKING_TAG_NO_PRICE)}`, sourceUrl };
    return { question, answer: `${tp(locale, FEE_NO_ENTRANCE)} ${tp(locale, FEE_PARKING_TAG_WITH_PRICE)} ${fees.text}.`, sourceUrl };
  }
  // park-facts-wave3: the fees page states outright that no pass is needed at all -- quote that sentence
  // verbatim (feesOneLine's text for this case), never "$0" and never the words "entrance fees".
  if (feeKind === "no_entrance_pass") {
    if (!fees) return null;
    return { question, answer: `${tp(locale, FEE_FREE_LEAD)} ${tp(locale, NPS_STATES)} ${quoted(fees.text, locale)}`, sourceUrl };
  }
  if (!fees) return null;
  const annual = fees.annual ? ` ${tp(locale, FEE_ANNUAL_LABEL)} ${fees.annual}.` : "";
  return { question, answer: `${tp(locale, FEE_ENTRANCE_LABEL)} ${fees.text}.${annual}`, sourceUrl };
}

export function pilotGeneratedFaqs(input: {
  parkName: string;
  npsUrl: string;
  accessRow: AccessRow | null;
  airport: PilotAirportFact | null;
  parkFacts: ParkFactsView | null;
  feeKind: PilotFeeKind;
  locale: Locale;
  /** This park's own editorial questions (raw English, destinationAnswers.ts), for topic dedupe. */
  editorialQuestions?: string[];
}): TravelAnswer[] {
  const editorial = input.editorialQuestions ?? [];
  const out: TravelAnswer[] = [];
  if (input.accessRow && !hasEditorialTopic(editorial, "entry")) out.push(entryRuleFaq(input.parkName, input.accessRow, input.npsUrl, input.locale));
  if (input.airport && !hasEditorialTopic(editorial, "airport")) out.push(airportFaq(input.parkName, input.airport, input.npsUrl, input.locale));
  if (!hasEditorialTopic(editorial, "fee")) {
    const fee = feeFaq(input.parkName, input.accessRow, input.feeKind, input.parkFacts, input.npsUrl, input.locale);
    if (fee) out.push(fee);
  }
  return out;
}
