/**
 * de-asset-1: "Reservierung in US-Nationalparks" overview on the German no-reservation hub.
 * Pure, browser-safe: merges the official NPS-sourced `entry` statement from src/data/park-facts/<slug>.json
 * (src/lib/data/parkFacts.ts) with the published destination name for each slug in US_PARK_SLUGS (the same
 * 61-park scope official-ui-1 already uses for US park pages, src/lib/official/usParks.ts).
 *
 * A park appears in `rows` only when park-facts has a dated `entry.statement` fact for it AND that statement's
 * wording can be classified without guessing (see classify()). Every other US_PARK_SLUGS park is explained in
 * `omitted`, never silently dropped -- used to write scripts/audits/de-asset-1/report.md and asserted by tests.
 *
 * official_facts (the separate NPS-ingestion DB table, see officialPlace.server.ts) has no "entry" or
 * reservation-requirement kind at all -- only park/fee/campground/visitor_center (see npsIngest.server.ts's
 * `add(code, kind, ...)` call sites) -- so there is no second source to disagree with here; that is reported
 * explicitly rather than left unstated.
 */
import { US_PARK_SLUGS } from "@/lib/official/usParks";
import type { ParkFactsView } from "@/lib/data/parkFacts";

export type ReservationStatus = "timed-entry" | "vehicle-reservation" | "shuttle" | "none";

export type ReservationRow = {
  slug: string;
  name: string;
  status: ReservationStatus;
  /** A year the statement itself scopes to (e.g. "will not be required in 2026"), or null when unscoped. */
  period: string | null;
  /** The exact dated statement, for a transparency tooltip -- never paraphrased. */
  statementEn: string;
  sourceUrl: string;
  /** ISO retrieved_on date. */
  checkedOn: string;
};

export type OmittedPark = { slug: string; reason: string };
export type ReservationOverview = { rows: ReservationRow[]; omitted: OmittedPark[] };

/**
 * Classifies an official entry statement into one of the task's four categories from its own wording.
 * Returns null (never a guess) when the statement doesn't clearly affirm or deny a current requirement --
 * such a park is reported as omitted rather than shown with an invented status.
 */
export function classifyEntryStatement(text: string): ReservationStatus | null {
  const t = text.toLowerCase();
  const deniesRequirement =
    /will not be required|not (?:be )?needed|does not require|not offer (?:entrance reservations|a reservation)|no longer (?:use|require|offer)|no tickets, permits, or reservations needed|not required|not currently require/.test(t);
  if (deniesRequirement) return "none";
  if (/vehicle reservation/.test(t)) return "vehicle-reservation";
  if (/timed[- ]entry|timed reservation/.test(t)) return "timed-entry";
  if (/\bshuttle\b/.test(t)) return "shuttle";
  return null;
}

/** A 4-digit year the statement itself names (e.g. "...in 2026."), or null when the statement is unscoped. */
export function statementYear(text: string): string | null {
  return text.match(/\b(20\d{2})\b/)?.[1] ?? null;
}

/**
 * `names`: slug -> published destination name, for every slug that currently has a published page (so a park
 * without a live page is never linked). `factsFor`: the server-side park-facts lookup (parkFacts.server.ts).
 */
export function buildReservationOverview(
  names: Record<string, string>,
  factsFor: (slug: string) => ParkFactsView | null,
): ReservationOverview {
  const rows: ReservationRow[] = [];
  const omitted: OmittedPark[] = [];
  for (const slug of US_PARK_SLUGS) {
    const name = names[slug];
    if (!name) {
      omitted.push({ slug, reason: "no published destination page for this slug" });
      continue;
    }
    const facts = factsFor(slug);
    if (!facts?.entry) {
      omitted.push({
        slug,
        reason: facts
          ? "park-facts has dated data for this park (fees/campgrounds) but no dated entry/reservation-requirement statement"
          : "no park-facts file for this park (outside the current pilot's coverage)",
      });
      continue;
    }
    const statement = facts.entry.statement.value;
    const status = classifyEntryStatement(statement);
    if (!status) {
      omitted.push({ slug, reason: `entry statement could not be classified from its own wording: "${statement}"` });
      continue;
    }
    rows.push({
      slug,
      name,
      status,
      period: statementYear(statement),
      statementEn: statement,
      sourceUrl: facts.entry.statement.source_url,
      checkedOn: facts.entry.statement.retrieved_on,
    });
  }
  rows.sort((a, b) => a.name.localeCompare(b.name));
  return { rows, omitted };
}
