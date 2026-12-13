/**
 * access-table-1: entry/reservation rules for 60 NPS-reviewed US national parks, built once a month from
 * nps.gov pages by scripts/nps-access/{fetch,links,spec,build}.py into src/data/access-rules.json (never
 * hand-edited; see scripts/nps-access/README.md). This module is browser-safe: types, label text and the
 * pure builder that turns the raw file plus a slug->published-name map into the four table sections the
 * `/no-reservation` hub renders. The raw JSON itself is read only by accessRules.server.ts.
 *
 * Every rule here traces to one verbatim NPS sentence with its own source_url; a rule with
 * status "none_listed" has no quote because build.py found no matching statement on the pages it read --
 * it is rendered as "not stated", never as "no reservation needed".
 */

export const KNOWN_RULE_TYPES = [
  "advance_booking_campground",
  "none_listed",
  "parking_tag",
  "permit",
  "shuttle_required",
  "stated_not_required",
  "timed_entry",
  "tour_ticket",
  "vehicle_reservation",
] as const;
export type AccessRuleType = (typeof KNOWN_RULE_TYPES)[number];

export const KNOWN_STATUSES = ["conflict", "none_listed", "not_required", "recommended", "required"] as const;
export type AccessStatus = (typeof KNOWN_STATUSES)[number];

export type AccessScope = "backcountry" | "camping" | "park_entry" | "specific_feature" | "transport";

export type AccessRule = {
  scope: AccessScope;
  rule_type: AccessRuleType;
  status: AccessStatus;
  conflict: boolean;
  applies_to: string;
  season_year: number | null;
  quote: string | null;
  source_url: string | null;
};

export type AccessPark = {
  nps_code: string;
  slugs: string[];
  designation: "national_park" | "national_seashore";
  checked_at: string;
  rules: AccessRule[];
};

export type AccessRulesFile = { generated: string; source: string; parks: AccessPark[] };

/**
 * The raw file's own `slugs` field is missing one of its two Sequoia/Kings Canyon place pages (both are
 * the same NPS unit, "seki") -- see scripts/audits/access-table-1/report.md. Rather than hand-edit the
 * generated JSON, the second slug is added here, where the mapping decision is reviewable and tested.
 */
const EXTRA_SLUGS: Record<string, string[]> = { seki: ["kings-canyon-national-park", "sequoia-national-park"] };

export function slugsFor(park: AccessPark): string[] {
  return EXTRA_SLUGS[park.nps_code] ?? park.slugs;
}

// ---- Short labels (from rule_type/status only -- never a new claim beyond the two fields) -----------------

const REQUIRED_LABEL: Partial<Record<AccessRuleType, string>> = {
  timed_entry: "Timed entry reservation",
  vehicle_reservation: "Vehicle reservation",
  parking_tag: "Parking tag",
  permit: "Permit",
  tour_ticket: "Ticket",
  shuttle_required: "Shuttle",
  advance_booking_campground: "Advance booking",
};

/** The park_entry (or other scope) rule's short status label, shown in the Entry rule / activity columns. */
export function statusLabel(rule: Pick<AccessRule, "status" | "rule_type">): string {
  if (rule.status === "not_required") return "Not required";
  if (rule.status === "recommended") return "Recommended";
  if (rule.status === "none_listed") return "Not stated";
  if (rule.status === "required") return REQUIRED_LABEL[rule.rule_type] ?? "Required";
  return "NPS pages disagree"; // status === "conflict"; callers render both quotes instead of this alone
}

/**
 * "Half Dome: permit required" / "Hiking and backcountry camping: none needed" -- for the compact columns.
 * Deliberately never says "not required" here (unlike the Entry rule column's own status label): a
 * none_listed park_entry row can still have a genuinely sourced not_required activity/camping rule (e.g.
 * Wrangell-St Elias backcountry permits), and that row's section must never read as if its own park-entry
 * rule were "not required" rather than "not stated".
 */
export function activityLine(rule: AccessRule): string {
  const verb = rule.status === "not_required" ? "none needed" : rule.status === "recommended" ? "recommended" : statusLabel(rule).toLowerCase();
  return `${rule.applies_to}: ${verb}`;
}

// ---- Season-year footnotes (per quote, never a new claim beyond season_year and the quote's own wording) --

const SEASON_WORD = /\b(season|seasonal|summer|winter|spring|fall|autumn)\b/i;
const MONTH = "(january|february|march|april|may|june|july|august|september|october|november|december)";
const MONTH_RANGE = new RegExp(`${MONTH}.{0,25}?\\b(through|to|[-–])\\b.{0,25}?${MONTH}`, "i");

/** A quote names a recurring calendar period (not just a daily time-of-day window). */
export function isSeasonalQuote(quote: string | null): boolean {
  return !!quote && (SEASON_WORD.test(quote) || MONTH_RANGE.test(quote));
}

export type SeasonNote = "named" | "year-not-stated" | null;

/** Which of the two season footnotes (if any) applies to one rule's own quote. */
export function seasonNoteFor(rule: AccessRule): SeasonNote {
  if (rule.season_year != null) return "named";
  if (isSeasonalQuote(rule.quote)) return "year-not-stated";
  return null;
}

export type YearSuffix = { year: number; mode: "in" | "season" } | null;

/**
 * access-table-1-fix2: the short label itself (not just the footnote) must show a season_year when the
 * data has one, so the row's current-ness is visible without opening the quote -- "in <year>" for a
 * not_required rule ("Not required in 2026"), "(<year> season)" for everything else ("Timed entry
 * reservation (2026 season)"). Season_year null -> no suffix, and this never claims the following year.
 */
export function yearSuffixFor(rule: Pick<AccessRule, "status" | "season_year">): YearSuffix {
  if (rule.season_year == null) return null;
  return { year: rule.season_year, mode: rule.status === "not_required" ? "in" : "season" };
}

// ---- Row + section model ------------------------------------------------------------------------------

export type AccessPlace = { slug: string; name: string | null; fallbackLabel: string };

export type AccessRow = {
  npsCode: string;
  places: AccessPlace[];
  entryLabel: string;
  /** Set only for status "conflict" rows (currently just Glacier): both park_entry rules, shown in full. */
  conflictRules: [AccessRule, AccessRule] | null;
  /** The single park_entry rule, when the row is not a conflict row. */
  entryRule: AccessRule | null;
  activities: AccessRule[];
  camping: AccessRule[];
  sourceUrl: string | null;
  checkedAt: string;
};

export type AccessSections = {
  required: AccessRow[];
  conflicting: AccessRow[];
  notRequired: AccessRow[];
  noneListed: AccessRow[];
  /** The one National Seashore in the file (Padre Island), rendered as a note, never as a national-park row. */
  seashore: AccessRow | null;
};

/** "kings-canyon-national-park" -> "Kings Canyon National Park" (only shown when a slug has no published page). */
export function fallbackLabel(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildRow(park: AccessPark, names: Record<string, string>): AccessRow {
  const places: AccessPlace[] = slugsFor(park).map((slug) => ({ slug, name: names[slug] ?? null, fallbackLabel: fallbackLabel(slug) }));
  const entryRules = park.rules.filter((r) => r.scope === "park_entry");
  const activities = park.rules.filter((r) => r.scope === "specific_feature" || r.scope === "transport");
  const camping = park.rules.filter((r) => r.scope === "camping" || r.scope === "backcountry");
  const isConflict = entryRules.some((r) => r.status === "conflict");
  const entryRule = isConflict ? null : (entryRules[0] ?? null);
  return {
    npsCode: park.nps_code,
    places,
    entryLabel: isConflict ? statusLabel({ status: "conflict", rule_type: "none_listed" }) : statusLabel(entryRule ?? { status: "none_listed", rule_type: "none_listed" }),
    conflictRules: isConflict && entryRules.length === 2 ? [entryRules[0], entryRules[1]] : null,
    entryRule,
    activities,
    camping,
    sourceUrl: entryRule?.source_url ?? null,
    checkedAt: park.checked_at,
  };
}

/** pilot-wave-1: this one place's row (whichever national park unit it belongs to), or null if the slug
 * is not in the file at all. Reuses the exact same row-building logic the `/no-reservation` table uses, so
 * a generated per-place FAQ can never disagree with that table. `names` may be `{}` -- the place's own
 * link/name is not needed by a caller that only wants `entryRule`/`conflictRules`/`sourceUrl`. */
export function rowForSlug(slug: string, file: AccessRulesFile, names: Record<string, string> = {}): AccessRow | null {
  const park = file.parks.find((p) => slugsFor(p).includes(slug));
  return park ? buildRow(park, names) : null;
}

/**
 * `names`: slug -> published destination name, for every slug that currently has a published page (so an
 * unpublished park's name is never linked, only shown as plain text). `file`: the raw access-rules.json.
 */
export function buildAccessSections(names: Record<string, string>, file: AccessRulesFile): AccessSections {
  const required: AccessRow[] = [];
  const conflicting: AccessRow[] = [];
  const notRequired: AccessRow[] = [];
  const noneListed: AccessRow[] = [];
  let seashore: AccessRow | null = null;

  for (const park of file.parks) {
    if (park.designation !== "national_park") {
      seashore = buildRow(park, names);
      continue;
    }
    const row = buildRow(park, names);
    if (row.conflictRules) conflicting.push(row);
    else if (row.entryRule?.status === "required") required.push(row);
    else if (row.entryRule?.status === "not_required") notRequired.push(row);
    else noneListed.push(row);
  }
  const byName = (a: AccessRow, b: AccessRow) => (a.places[0].name ?? a.places[0].fallbackLabel).localeCompare(b.places[0].name ?? b.places[0].fallbackLabel);
  required.sort(byName);
  notRequired.sort(byName);
  noneListed.sort(byName);
  return { required, conflicting, notRequired, noneListed, seashore };
}

/**
 * access-table-1-fix2: the number of national parks the table covers, counted by place slug (Kings
 * Canyon and Sequoia count as 2, since both have their own place page), never the seashore. Derived from
 * the built sections every render -- never hard-coded -- so it can't drift from the data.
 */
export function totalParkSlugs(sections: AccessSections): number {
  return [...sections.required, ...sections.conflicting, ...sections.notRequired, ...sections.noneListed]
    .reduce((n, r) => n + r.places.length, 0);
}
