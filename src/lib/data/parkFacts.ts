/**
 * Official park facts (pilot: 10 US national parks), extracted once from nps.gov / recreation.gov by
 * scripts/park-facts/{fetch,extract}.py and stored in src/data/park-facts/<slug>.json (server-only, see
 * parkFacts.server.ts). This module is browser-safe: types, validation and the small view helpers the pages use.
 *
 * Rule: a fact without an official source URL and an ISO retrieval date is never shown. validateParkFacts drops any
 * such fact (and any item whose required facts are gone) before a page sees it.
 */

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
    // A row needs at least one traveler fact beyond its name.
    .filter((x) => CG_KEYS.some((k) => k !== "name" && k !== "official_url" && x[k]));
  let fees: ParkFees | undefined;
  if (r.fees && isFact(r.fees.official_url)) {
    const entries = (r.fees.entries ?? []).filter((e) => isFact(e.label) && isFact(e.price)).map((e) => keepFacts(e, ["detail"]));
    if (entries.length) {
      fees = {
        official_url: r.fees.official_url,
        entries,
        ...(r.fees.annual_pass && isFact(r.fees.annual_pass.price) ? { annual_pass: keepFacts(r.fees.annual_pass, ["detail"]) } : {}),
        ...(isFact(r.fees.nonresident) ? { nonresident: r.fees.nonresident } : {}),
        ...(isFact(r.fees.requirement) ? { requirement: r.fees.requirement } : {}),
        ...(isFact(r.fees.pass_note) ? { pass_note: r.fees.pass_note } : {}),
      };
    }
  }
  const access = (Array.isArray(r.access) ? r.access : []).filter((a) => isFact(a.text) && isFact(a.official_url) && isOfficialUrl(a.official_url.value));
  const entry = r.entry && isFact(r.entry.statement) ? { statement: r.entry.statement } : undefined;
  let lodging: ParkLodging | undefined;
  if (r.lodging && isFact(r.lodging.official_url) && isOfficialUrl(r.lodging.official_url.value)) {
    const items = (Array.isArray(r.lodging.items) ? r.lodging.items : []).filter((x) => isFact(x.name));
    if (items.length) lodging = { official_url: r.lodging.official_url, items, ...(isFact(r.lodging.statement) ? { statement: r.lodging.statement } : {}), ...(isFact(r.lodging.advice) ? { advice: r.lodging.advice } : {}) };
  }
  return {
    schema_version: 1, slug: r.slug, park: r.park, slugs: r.slugs ?? [r.slug], retrieved_on: r.retrieved_on,
    reservations, campgrounds, access, ...(fees ? { fees } : {}), ...(entry ? { entry } : {}), ...(lodging ? { lodging } : {}),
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
  walk({ fees: f.fees, entry: f.entry, reservations: f.reservations, campgrounds: f.campgrounds, access: f.access, lodging: f.lodging });
  return out;
}

export function hasAnyFacts(f: ParkFacts | null | undefined): f is ParkFacts {
  return !!f && (f.reservations.length > 0 || f.campgrounds.length > 0 || !!f.fees || f.access.length > 0 || !!f.entry);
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

// ---- One-line summaries for other guide families (no new wording beyond the stored facts) -------------------

/** "Cadillac Summit Road Vehicle Reservations: Required to drive Cadillac Summit Road" for each reservation. */
export function reservationOneLine(f: ParkFactsView): { text: string; source: string } | null {
  const r = f.reservations.filter((x) => x.name && x.covers);
  if (!r.length) return null;
  return { text: r.map((x) => `${x.name!.value}: ${x.covers!.value}`).join(" · "), source: r[0].covers!.source_url };
}

/** "Private Vehicle $35.00 · Motorcycle $30.00 · Per Person $20.00" (+ park annual pass). */
export function feesOneLine(f: ParkFactsView): { text: string; annual: string | null; source: string } | null {
  if (!f.fees) return null;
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

// Trailing "(City, ST)" / "(ST)" tags that recreation.gov appends to disambiguate a campground across its whole
// site (e.g. "Chisos Basin Campground (Big Bend, TX)", "Cold Springs Campground (CA)"), and a trailing
// "- Park Name"/"-Park Name(s) National Park(s)" qualifier some campground rows carry when two parks share one
// park-facts file (e.g. "Dorst Creek Campground-Sequoia and Kings Canyon National Park").
const TRAILING_STATE_TAG = /\s*\((?:[A-Z]{2}|[^(),]+,\s*[A-Z]{2})\)\s*$/;
const TRAILING_PARK_QUALIFIER = /\s*-\s*[A-Z][A-Za-z' ]+$/;

/** pilot-wave-2: display-only cleanup of a stored campground name -- the stored Fact<string> value (and its
 * source_url) are never changed, only what the page renders. Strips a trailing recreation.gov state/city-state
 * tag and a trailing park-name qualifier, never a name's own interior words. */
export function campgroundDisplayName(name: string): string {
  return name.replace(TRAILING_STATE_TAG, "").replace(TRAILING_PARK_QUALIFIER, "").trim();
}

/** pilot-wave-2: the trip-costs box's "Park entrance" row. `fees.entries[0]` alone can be only one season's
 * price (e.g. Crater Lake's "Private Vehicle (May 22-Oct 31) $30.00" vs "(Nov 1-May 21) $20.00") -- this groups
 * every entry that shares the same label once its own trailing "(...)" date range is stripped, and shows the
 * full season-to-season range instead of silently picking the first season alone. Single-season parks (every
 * other park-facts file today) get back exactly `entries[0]`, unchanged. */
export function entranceFeeLine(fees: ParkFees): { label: string; value: string; detail?: string } | null {
  if (!fees.entries.length) return null;
  const baseLabel = (l: string) => l.replace(/\s*\([^()]*\)\s*$/, "").trim();
  const first = fees.entries[0];
  const group = fees.entries.filter((e) => baseLabel(e.label.value) === baseLabel(first.label.value));
  if (group.length <= 1) return { label: first.label.value, value: first.price.value, detail: first.detail?.value };
  const toNum = (p: string) => Number(p.replace(/[^0-9.]/g, "")) || 0;
  const sorted = [...group].sort((a, b) => toNum(a.price.value) - toNum(b.price.value));
  return {
    label: baseLabel(first.label.value),
    value: `${sorted[0].price.value}–${sorted[sorted.length - 1].price.value}`,
    detail: `Price depends on season: ${group.map((e) => `${e.label.value} ${e.price.value}`).join(", ")}.`,
  };
}
