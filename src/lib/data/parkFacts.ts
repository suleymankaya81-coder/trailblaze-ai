/**
 * Official park facts (pilot: 10 US national parks), extracted once from nps.gov / recreation.gov by
 * scripts/park-facts/{fetch,extract}.py and stored in src/data/park-facts/<slug>.json (server-only, see
 * parkFacts.server.ts). This module is browser-safe: types, validation and the small view helpers the pages use.
 *
 * Rule: a fact without an official source URL and an ISO retrieval date is never shown. validateParkFacts drops any
 * such fact (and any item whose required facts are gone) before a page sees it.
 */

import { tp, type Locale } from "@/lib/i18n";

export type Extraction = "parsed" | "verbatim" | "manual-from-source";
export type Fact<T> = { value: T; source_url: string; retrieved_on: string; extraction: Extraction };

export type ParkReservation = {
  id: string;
  name?: Fact<string>;
  covers?: Fact<string>;
  season?: Fact<string>;
  price?: Fact<string>;
  price_note?: Fact<string>;
  release?: Fact<string[]>;
  where_to_book?: Fact<string>;
  booking_note?: Fact<string>;
  official_url?: Fact<string>;
  without_reservation?: Fact<string>;
  vehicle_limit?: Fact<string>;
};

export type ParkCampground = {
  id: string;
  name: Fact<string>;
  season?: Fact<string>;
  reservation_system?: Fact<string>;
  reservation_window?: Fact<string>;
  rv_limit?: Fact<string>;
  hookups?: Fact<string>;
  dump_station?: Fact<string>;
  sites?: Fact<number>;
  official_url?: Fact<string>;
};

export type ParkFeeEntry = { label: Fact<string>; price: Fact<string>; detail?: Fact<string> };
export type ParkFees = {
  official_url: Fact<string>;
  entries: ParkFeeEntry[];
  annual_pass?: { price: Fact<string>; detail?: Fact<string> };
  nonresident?: Fact<string>;
  requirement?: Fact<string>;
  pass_note?: Fact<string>;
  /** park-facts-wave3: set when the fees page states outright that no entrance pass is needed at all (the
   *  verbatim NPS sentence, e.g. "An entrance pass is not required to access Congaree National Park.").
   *  `entries` is [] for these parks -- valid only together with this fact, never on its own (see
   *  validateParkFacts). Never shown as "$0" or alongside the words "entrance fees". */
  no_entrance_pass?: Fact<string>;
  /** pilot-wave-3 update B: a verbatim NPS sentence stating that some part of the visit (a cave tour, a
   *  guided activity) is paid separately even though entrance itself is free (Mammoth Cave, Wind Cave).
   *  Kept only alongside `no_entrance_pass` or a non-empty `entries` (see validateParkFacts) -- it
   *  qualifies a free-entrance or paid-entrance statement, never stands alone. */
  paid_extra?: Fact<string>;
};

/** Lodging inside the park, as listed on the park's own lodging page (names only; no prices or availability). */
export type ParkLodging = { official_url: Fact<string>; statement?: Fact<string>; advice?: Fact<string>; items: { name: Fact<string> }[] };

export type ParkAccess = { topic: "road" | "shuttle" | "hours"; text: Fact<string>; official_url: Fact<string> };

export type ParkFacts = {
  schema_version: 1;
  slug: string;
  park: { code: string; name: string; nps_url: string };
  slugs: string[];
  fees?: ParkFees;
  entry?: { statement: Fact<string> };
  reservations: ParkReservation[];
  campgrounds: ParkCampground[];
  /** pilot-wave-4: the park's own verbatim NPS sentence about camping where there is no campground a
   *  visitor can drive to (boat-in or hike-in sites only), or no campground at all ("... offers no overnight
   *  lodging or campgrounds."). Shown as a quote with its source, never reworded; may sit next to a listed
   *  walk-in campground (Kenai Fjords, Glacier Bay). */
  camping_statement?: Fact<string>;
  access: ParkAccess[];
  lodging?: ParkLodging;
  retrieved_on: string;
};

/** What a page receives: only this place's facts, plus the freshness decision made on the server. */
export type ParkFactsView = ParkFacts & {
  /** Oldest retrieval date among the shown facts (ISO). */
  checkedOn: string;
  /** checkedOn is more than STALE_AFTER_DAYS before the render date. */
  stale: boolean;
};

export const STALE_AFTER_DAYS = 180;
export const OFFICIAL_HOSTS = ["www.nps.gov", "www.recreation.gov"] as const;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** An http(s) URL on an official host. */
export function isOfficialUrl(u: unknown): u is string {
  if (typeof u !== "string") return false;
  try {
    const url = new URL(u);
    return url.protocol === "https:" && (OFFICIAL_HOSTS as readonly string[]).includes(url.host);
  } catch {
    return false;
  }
}

/** A complete fact: a non-empty value, an official source URL and an ISO retrieval date. */
export function isFact(f: unknown): f is Fact<unknown> {
  if (!f || typeof f !== "object") return false;
  const x = f as Record<string, unknown>;
  const v = x.value;
  const hasValue = typeof v === "number" ? Number.isFinite(v) : typeof v === "string" ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 && v.every((s) => typeof s === "string" && s.trim()) : false;
  return hasValue && isOfficialUrl(x.source_url) && typeof x.retrieved_on === "string" && ISO_DATE.test(x.retrieved_on) && !Number.isNaN(Date.parse(x.retrieved_on))
    && (x.extraction === "parsed" || x.extraction === "verbatim" || x.extraction === "manual-from-source");
}

function keepFacts<T extends Record<string, unknown>>(obj: T, keys: readonly string[]): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!keys.includes(k)) out[k] = v;
    else if (isFact(v)) out[k] = v;
  }
  return out as T;
}

const RES_KEYS = ["name", "covers", "season", "price", "price_note", "release", "where_to_book", "booking_note", "official_url", "without_reservation", "vehicle_limit"] as const;
const CG_KEYS = ["name", "season", "reservation_system", "reservation_window", "rv_limit", "hookups", "dump_station", "sites", "official_url"] as const;

/** Drops every fact without source URL + retrieval date, items that lose their identifying facts, and URLs that are not official. */
export function validateParkFacts(raw: unknown): ParkFacts | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as ParkFacts;
  if (r.schema_version !== 1 || typeof r.slug !== "string" || !r.park?.name) return null;
  const reservations = (Array.isArray(r.reservations) ? r.reservations : [])
    .map((x) => keepFacts(x, RES_KEYS))
    // A reservation is shown only with what it covers and an official link to act on.
    .filter((x) => x.name && x.covers && (x.official_url || x.where_to_book))
    .filter((x) => (!x.where_to_book || isOfficialUrl(x.where_to_book.value)) && (!x.official_url || isOfficialUrl(x.official_url.value)));
  const campgrounds = (Array.isArray(r.campgrounds) ? r.campgrounds : [])
    .map((x) => keepFacts(x, CG_KEYS))
    .filter((x) => x.name && (!x.official_url || isOfficialUrl(x.official_url.value)))
    // park-facts-wave3c: a row needs at least one fact beyond its bare name -- a sourced official_url link
    // counts (Denali/Everglades/Mesa Verde's NPS camping-page campgrounds have nothing else: no sites,
    // season, hookups or Recreation.gov fields, since these are plain NPS text pages, not Recreation.gov
    // listings). A name with no link and nothing else is still dropped as pointless to show.
    .filter((x) => CG_KEYS.some((k) => k !== "name" && x[k]));
  let fees: ParkFees | undefined;
  if (r.fees && isFact(r.fees.official_url)) {
    const entries = (r.fees.entries ?? []).filter((e) => isFact(e.label) && isFact(e.price)).map((e) => keepFacts(e, ["detail"]));
    // park-facts-wave3: entries may be empty ONLY when a sourced no_entrance_pass fact is present -- a fees
    // block with neither (no fee items and no "no entrance pass" sentence) is dropped, same as before.
    const noEntrancePass = isFact(r.fees.no_entrance_pass) ? r.fees.no_entrance_pass : undefined;
    // pilot-wave-3 update B: paid_extra is dropped unless entries or no_entrance_pass is also present --
    // automatic here since the whole fees block already requires one of those (see the `if` just below).
    const paidExtra = isFact(r.fees.paid_extra) ? r.fees.paid_extra : undefined;
    if (entries.length || noEntrancePass) {
      fees = {
        official_url: r.fees.official_url,
        entries,
        ...(r.fees.annual_pass && isFact(r.fees.annual_pass.price) ? { annual_pass: keepFacts(r.fees.annual_pass, ["detail"]) } : {}),
        ...(isFact(r.fees.nonresident) ? { nonresident: r.fees.nonresident } : {}),
        ...(isFact(r.fees.requirement) ? { requirement: r.fees.requirement } : {}),
        ...(isFact(r.fees.pass_note) ? { pass_note: r.fees.pass_note } : {}),
        ...(noEntrancePass ? { no_entrance_pass: noEntrancePass } : {}),
        ...(paidExtra ? { paid_extra: paidExtra } : {}),
      };
    }
  }
  const access = (Array.isArray(r.access) ? r.access : []).filter((a) => isFact(a.text) && isFact(a.official_url) && isOfficialUrl(a.official_url.value));
  const entry = r.entry && isFact(r.entry.statement) ? { statement: r.entry.statement } : undefined;
  const campingStatement = isFact(r.camping_statement) && typeof r.camping_statement.value === "string" ? r.camping_statement : undefined;
  let lodging: ParkLodging | undefined;
  if (r.lodging && isFact(r.lodging.official_url) && isOfficialUrl(r.lodging.official_url.value)) {
    const items = (Array.isArray(r.lodging.items) ? r.lodging.items : []).filter((x) => isFact(x.name));
    if (items.length) lodging = { official_url: r.lodging.official_url, items, ...(isFact(r.lodging.statement) ? { statement: r.lodging.statement } : {}), ...(isFact(r.lodging.advice) ? { advice: r.lodging.advice } : {}) };
  }
  return {
    schema_version: 1, slug: r.slug, park: r.park, slugs: r.slugs ?? [r.slug], retrieved_on: r.retrieved_on,
    reservations, campgrounds, access, ...(fees ? { fees } : {}), ...(entry ? { entry } : {}), ...(lodging ? { lodging } : {}),
    ...(campingStatement ? { camping_statement: campingStatement } : {}),
  };
}

/** Every fact in a facts object (for the oldest-date and source tests). */
export function allFacts(f: ParkFacts): Fact<unknown>[] {
  const out: Fact<unknown>[] = [];
  const walk = (v: unknown) => {
    if (isFact(v)) { out.push(v); return; }
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk({ fees: f.fees, entry: f.entry, reservations: f.reservations, campgrounds: f.campgrounds, access: f.access, lodging: f.lodging, camping_statement: f.camping_statement });
  return out;
}

export function hasAnyFacts(f: ParkFacts | null | undefined): f is ParkFacts {
  return !!f && (f.reservations.length > 0 || f.campgrounds.length > 0 || !!f.fees || f.access.length > 0 || !!f.entry || !!f.camping_statement);
}

/** Freshness decision for a render date (server side, so SSR and hydration agree). */
export function toView(f: ParkFacts, today: Date): ParkFactsView | null {
  const facts = allFacts(f);
  if (!facts.length) return null;
  const checkedOn = facts.map((x) => x.retrieved_on).sort()[0];
  const ageDays = (today.getTime() - Date.parse(checkedOn)) / 86_400_000;
  return { ...f, checkedOn, stale: ageDays > STALE_AFTER_DAYS };
}

/** "Nov 30, 2026" (fixed English month names; the date itself is not translated). */
export function factDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[m - 1]} ${d}, ${y}`;
}

/** Host label for the source line ("nps.gov", "recreation.gov"). */
export function sourceHosts(urls: string[]): string {
  const hosts = [...new Set(urls.map((u) => new URL(u).host.replace(/^www\./, "")))];
  return hosts.sort((a, b) => (a === "nps.gov" ? -1 : b === "nps.gov" ? 1 : a.localeCompare(b))).join(" / ");
}

// ---- source-aware campground heading (park-facts-wave3c) -----------------------------------------------------

/** Which official source every listed campground's own name fact (always present) comes from -- never a
 *  mix of what the page says and a guess. "recreation": every campground's name.source_url is on
 *  recreation.gov (the original shape, Recreation.gov gateway listings). "nps": every one is on nps.gov
 *  (Denali/Everglades/Mesa Verde's plain NPS camping-page campgrounds, which have no Recreation.gov
 *  listing at all). "mixed": the two are combined for this park -- callers show a neutral heading and let
 *  each row's own link carry its real source. */
export type CampgroundSourceKind = "recreation" | "nps" | "mixed";
export function campgroundSourceKind(campgrounds: ParkCampground[]): CampgroundSourceKind | null {
  if (!campgrounds.length) return null;
  const hosts = new Set(campgrounds.map((c) => new URL(c.name.source_url).host));
  if (hosts.size === 1) {
    const [host] = hosts;
    if (host === "www.recreation.gov") return "recreation";
    if (host === "www.nps.gov") return "nps";
  }
  return "mixed";
}

const CAMPGROUND_HEADING: Record<CampgroundSourceKind, string> = {
  recreation: "Campgrounds listed on Recreation.gov",
  nps: "Campgrounds listed by the National Park Service",
  mixed: "Campgrounds",
};

/** The section heading / intro sentence for a park's campground list, chosen from where its campgrounds are
 *  actually sourced -- never assumes Recreation.gov. Callers wrap the result in `<T>` (or `tp()`) as usual;
 *  it is always one of the three fixed English phrases above, so every phrase table carries exactly those. */
export function campgroundHeading(campgrounds: ParkCampground[]): string {
  return CAMPGROUND_HEADING[campgroundSourceKind(campgrounds) ?? "recreation"];
}

// ---- shared official-quote formatting (fee line, budget row, generated FAQs, Official Information) ---------

const QUOTE_SOURCE_LABEL = "(NPS, English)";

/** The quote stays verbatim in every locale; only the "(NPS, English)" label is added for de/fr -- pilotFaqs.ts
 *  reuses this for entry-rule and conflict quotes too, so there is exactly one quoting format sitewide. */
export function quoted(quote: string, locale: Locale): string {
  return locale === "en" ? `"${quote}"` : `"${quote}" ${tp(locale, QUOTE_SOURCE_LABEL)}`;
}

export const FEE_FREE_LEAD = "No entrance fee.";
export const NPS_STATES = "NPS states:";

/** pilot-wave-3 update B: "No entrance fee. NPS states: '<paid_extra sentence>'" -- used wherever the
 *  free-entrance state is shown once a paid_extra fact exists (fee line, budget row, FAQ answer, Official
 *  Information). Returns null when there is nothing to add beyond the plain no_entrance_pass sentence. */
export function paidExtraNote(fees: ParkFees | undefined, locale: Locale): string | null {
  if (!fees?.paid_extra) return null;
  return `${tp(locale, FEE_FREE_LEAD)} ${tp(locale, NPS_STATES)} ${quoted(fees.paid_extra.value, locale)}`;
}

// ---- One-line summaries for other guide families (no new wording beyond the stored facts) -------------------

/** "Cadillac Summit Road Vehicle Reservations: Required to drive Cadillac Summit Road" for each reservation. */
export function reservationOneLine(f: ParkFactsView): { text: string; source: string } | null {
  const r = f.reservations.filter((x) => x.name && x.covers);
  if (!r.length) return null;
  return { text: r.map((x) => `${x.name!.value}: ${x.covers!.value}`).join(" · "), source: r[0].covers!.source_url };
}

/** "Private Vehicle $35.00 · Motorcycle $30.00 · Per Person $20.00" (+ park annual pass). park-facts-wave3:
 *  for a no-entrance-pass park (entries always []), `text` is the verbatim NPS "no entrance pass" sentence
 *  instead -- never an empty string, never "$0". pilot-wave-3 update B: when that park's fees page also
 *  states that some part of the visit (a cave tour) is paid separately, `text` is that paid_extra sentence
 *  instead -- callers that prefix it with "No entrance fee." (feeFaq) then say exactly what is still paid
 *  for, rather than repeating "an entrance pass is not required" a second time. */
export function feesOneLine(f: ParkFactsView): { text: string; annual: string | null; source: string } | null {
  if (!f.fees) return null;
  if (f.fees.entries.length === 0) {
    if (!f.fees.no_entrance_pass) return null;
    return { text: f.fees.paid_extra ? f.fees.paid_extra.value : f.fees.no_entrance_pass.value, annual: f.fees.annual_pass ? f.fees.annual_pass.price.value : null, source: f.fees.official_url.value };
  }
  return {
    text: f.fees.entries.map((e) => `${e.label.value} ${e.price.value}`).join(" · "),
    annual: f.fees.annual_pass ? f.fees.annual_pass.price.value : null,
    source: f.fees.official_url.value,
  };
}

/** The stated seasonal road/shuttle sentences (verbatim). */
export function seasonalAccess(f: ParkFactsView): ParkAccess[] {
  return f.access.filter((a) => a.topic === "road" || a.topic === "shuttle");
}

/** pilot-wave-1: true only when at least one sourced campground names an RV/vehicle length fact -- the
 * signal pilotSearchText() uses to decide whether "& RV" belongs in the generated title. */
export function hasSourcedRvData(f: ParkFactsView | null | undefined): boolean {
  return !!f?.campgrounds.some((c) => !!c.rv_limit);
}

/** Removes a trailing "(May 22-Oct 31)"-style season qualifier from a fee label, for grouping entries that
 * are the same fee category priced differently by season (e.g. Crater Lake's two "Private Vehicle" rows). */
function stripSeasonSuffix(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

function parsePriceNumber(price: string): number | null {
  const m = price.match(/[\d.]+/);
  return m ? Number(m[0]) : null;
}

/**
 * pilot-wave-2: strips a recreation.gov-style location suffix from a campground name for DISPLAY only --
 * the stored sourced name (name.value) is never changed. Covers the two shapes seen in park-facts data:
 * a trailing "(City, ST)" / "(ST)" location tag ("Chisos Basin Campground (Big Bend, TX)", "Cottonwood
 * Campground (CA)"), and a trailing "-<NPS unit name>" clause that repeats the park's own name ("Dorst
 * Creek Campground-Sequoia and Kings Canyon National Park", shared by the Kings Canyon and Sequoia pages).
 * The narrower trailing "- <Place>" cleanup only runs once a location tag was actually found and removed
 * (e.g. "Big Meadows Campground - Shenandoah (VA)"), so it never touches an unrelated hyphenated name that
 * never had recreation.gov noise to begin with.
 */
export function displayCampgroundName(raw: string): string {
  let s = raw;
  const beforeParen = s;
  s = s.replace(/\s*\(([A-Za-z][A-Za-z.\s]*,\s*)?[A-Z]{2}\)\s*$/, "");
  const parenStripped = s !== beforeParen;
  const beforeUnit = s;
  s = s.replace(/\s*[-–]\s*[A-Za-z][A-Za-z&.\s]*national\s+parks?\s*$/i, "");
  const unitStripped = s !== beforeUnit;
  if (parenStripped && !unitStripped) {
    s = s.replace(/\s*[-–]\s*[A-Z][a-zA-Z]*(?:\s+[A-Z][a-zA-Z]*){0,2}\s*$/, "");
  }
  return s.trim();
}

/**
 * pilot-wave-2: the one fee row the trip-budget card shows as "Park entrance" -- the park's "Private
 * Vehicle" fee category when nps.gov lists one (the fee almost every pilot visitor actually pays, driving
 * in by rental car or RV), falling back to the first entry only when no such category exists (Great Smoky
 * Mountains' parking tag). Never a raw entries[0] read, which for Haleakala would show the motorcycle fee
 * ahead of the car fee purely because extraction happened to list it first. When nps.gov lists that same
 * category at two different season prices (Crater Lake: summer vs. winter), both season rows are grouped
 * by their shared base label and shown as a price range plus a note breaking out each season's own label
 * and price verbatim, instead of silently picking whichever season happens to be first and hiding the other.
 *
 * park-facts-wave3: for a no-entrance-pass park (entries always []), shows the localized word for "Free"
 * as the value and the verbatim NPS sentence as the note -- never omitted (that would read as missing
 * data) and never "$0" (no price was ever charged to begin with).
 *
 * pilot-wave-3 update B: when that park's fees page also states a part of the visit is paid separately
 * (a cave tour), the note becomes "No entrance fee. NPS states: '<that sentence>'" instead, so the budget
 * card's "Free" row still makes clear what visitors do still pay for.
 */
export function entranceFeeDisplay(fees: ParkFees | undefined, locale: Locale = "en"): { value: string; note?: string } | null {
  if (!fees) return null;
  if (fees.entries.length === 0) {
    if (!fees.no_entrance_pass) return null;
    return { value: tp(locale, "Free"), note: paidExtraNote(fees, locale) ?? fees.no_entrance_pass.value };
  }
  const first = fees.entries.find((e) => /^private vehicle/i.test(e.label.value)) ?? fees.entries[0];
  const base = stripSeasonSuffix(first.label.value);
  const group = fees.entries.filter((e) => stripSeasonSuffix(e.label.value) === base);
  if (group.length < 2) {
    return { value: `${first.label.value} ${first.price.value}`, ...(first.detail ? { note: first.detail.value } : {}) };
  }
  const parsed = group.map((e) => ({ e, n: parsePriceNumber(e.price.value) }));
  const allParsed = parsed.every((p) => p.n !== null);
  const sorted = allParsed ? [...parsed].sort((a, b) => a.n! - b.n!) : parsed;
  const low = sorted[0].e;
  const high = sorted[sorted.length - 1].e;
  const value = allParsed && low.price.value !== high.price.value ? `${low.price.value}–${high.price.value}` : first.price.value;
  const note = group.map((e) => `${e.label.value}: ${e.price.value}`).join(" · ");
  return { value, note };
}
