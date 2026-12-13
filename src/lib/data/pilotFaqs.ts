/**
 * pilot-wave-1: generates the trust-pilot place page's data-only FAQs -- exactly the three kinds of
 * question this task allows (entry rules, which airport, entrance fee source), each shown only when its
 * backing data exists. Replaces the old hand-written per-park paragraphs in destinationAnswers.ts (which
 * named Yellowstone's own airport and campground figures in prose) with one generic function any
 * trust-pilot park can use. No invented wording beyond the stored facts; a question whose data is missing
 * is simply not included.
 */
import type { TravelAnswer } from "./destinationAnswers";
import { yearSuffixFor, type AccessRow, type AccessRule } from "./accessRules";
import { driveBand, formatDriveBand } from "./airportPark";
import { feesOneLine, type ParkFactsView } from "./parkFacts";
import type { PilotAirportFact } from "./pilotFacts";

function yearPhrase(rule: Pick<AccessRule, "status" | "season_year">): string {
  const suffix = yearSuffixFor(rule);
  if (!suffix) return "";
  return suffix.mode === "in" ? ` in ${suffix.year}` : ` (${suffix.year} season)`;
}

function entryRuleFaq(parkName: string, row: AccessRow, fallbackSourceUrl: string): TravelAnswer {
  const question = `Do I need a reservation to enter ${parkName}?`;
  if (row.conflictRules) {
    const [r1, r2] = row.conflictRules;
    return {
      question,
      answer: `NPS pages disagree on this. One page states: "${r1.quote}". Another states: "${r2.quote}". Check the official NPS page before you go.`,
      sourceUrl: r1.source_url ?? r2.source_url ?? fallbackSourceUrl,
    };
  }
  const rule = row.entryRule;
  const sourceUrl = row.sourceUrl ?? fallbackSourceUrl;
  if (!rule || rule.status === "none_listed" || !rule.quote) {
    return { question, answer: `Not stated on the NPS pages we read for ${parkName} — check before you go.`, sourceUrl };
  }
  const year = yearPhrase(rule);
  if (rule.status === "not_required") return { question, answer: `No — NPS states no reservation is required to enter${year}: "${rule.quote}"`, sourceUrl };
  if (rule.status === "recommended") return { question, answer: `Not required, but recommended${year}. NPS states: "${rule.quote}"`, sourceUrl };
  return { question, answer: `Yes — a reservation is required${year}. NPS states: "${rule.quote}"`, sourceUrl };
}

function airportFaq(parkName: string, airport: PilotAirportFact, fallbackSourceUrl: string): TravelAnswer {
  const band = formatDriveBand(driveBand(airport.minutes), "en");
  return {
    question: `Which airport should I fly into for ${parkName}?`,
    answer: `${airport.name} (${airport.iata}) is about ${band} away by car (estimate — times vary with traffic, season and the entrance you use).`,
    sourceUrl: fallbackSourceUrl,
  };
}

function feeFaq(parkName: string, parkFacts: ParkFactsView): TravelAnswer | null {
  const fees = feesOneLine(parkFacts);
  if (!fees) return null;
  const annual = fees.annual ? ` An annual park pass costs ${fees.annual}.` : "";
  return { question: `What does it cost to enter ${parkName}?`, answer: `${fees.text}.${annual}`, sourceUrl: fees.source };
}

export function pilotGeneratedFaqs(input: {
  parkName: string;
  npsUrl: string;
  accessRow: AccessRow | null;
  airport: PilotAirportFact | null;
  parkFacts: ParkFactsView | null;
}): TravelAnswer[] {
  const out: TravelAnswer[] = [];
  if (input.accessRow) out.push(entryRuleFaq(input.parkName, input.accessRow, input.npsUrl));
  if (input.airport) out.push(airportFaq(input.parkName, input.airport, input.npsUrl));
  if (input.parkFacts) {
    const fee = feeFaq(input.parkName, input.parkFacts);
    if (fee) out.push(fee);
  }
  return out;
}
