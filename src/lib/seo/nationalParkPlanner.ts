// Pure helpers for /national-park-trip-planner: the curated featured list (resolved from stored rows by name,
// never by a guessed slug), grouping, the answer-first lead and the quick-picker filter. Browser-safe.
import { countryLabel } from "@/lib/data/countryDirectory";
import { destinationPath } from "@/lib/routes/paths";

export type PlannerPark = { slug: string; name: string; country: string };
export type PlannerCountry = { code: string; name: string; parks: PlannerPark[] };

/** Curated featured parks, in display order. `name` is matched against stored names in that country (see resolveFeatured). */
export const FEATURED_PARKS: readonly { name: string; country: string }[] = [
  { name: "Yellowstone", country: "us" },
  { name: "Yosemite", country: "us" },
  { name: "Zion", country: "us" },
  { name: "Grand Canyon", country: "us" },
  { name: "Glacier", country: "us" },
  { name: "Acadia", country: "us" },
  { name: "Rocky Mountain", country: "us" },
  { name: "Grand Teton", country: "us" },
  { name: "Arches", country: "us" },
  { name: "Great Smoky Mountains", country: "us" },
  { name: "Banff", country: "ca" },
  { name: "Jasper", country: "ca" },
  { name: "Plitvice Lakes", country: "hr" },
  { name: "Lake District", country: "gb" },
  { name: "Fiordland", country: "nz" },
  { name: "Uluru-Kata Tjuta", country: "au" },
];

/** Countries first in the browse list, then the rest by park count. */
export const LEAD_COUNTRIES = ["us", "ca"] as const;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Resolves each featured name to one published row in its country: an exact stored name wins, otherwise
 * "<name> National Park". Several exact matches, or none, leave the entry unresolved (logged by the caller).
 */
export function resolveFeatured<R extends { slug: string; name: string; country_code: string | null }>(rows: R[], list = FEATURED_PARKS): { resolved: R[]; missing: string[] } {
  const resolved: R[] = [];
  const missing: string[] = [];
  for (const f of list) {
    const inCountry = rows.filter((r) => (r.country_code ?? "").toLowerCase() === f.country);
    const exact = inCountry.filter((r) => norm(r.name) === norm(f.name));
    const withSuffix = inCountry.filter((r) => norm(r.name) === norm(`${f.name} National Park`));
    const pick = exact.length === 1 ? exact[0] : exact.length === 0 && withSuffix.length === 1 ? withSuffix[0] : null;
    if (pick) resolved.push(pick); else missing.push(`${f.name} (${f.country})`);
  }
  return { resolved, missing };
}

const MONTH_INDEX: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5, july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};
export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/**
 * Months covered by a stored season text such as "March – May, September – November" or "Late June – September"
 * (early/mid/late qualifiers keep the month). Ranges may wrap the year ("December – March"). No month names → [].
 */
export function seasonMonths(text: string | null | undefined): number[] {
  if (!text) return [];
  const out = new Set<number>();
  for (const part of text.split(/[,;]| and /i)) {
    const names = [...part.toLowerCase().matchAll(/january|february|march|april|may|june|july|august|september|october|november|december/g)].map((m) => MONTH_INDEX[m[0]]);
    if (!names.length) continue;
    if (names.length === 1 || !/[–—-]|\bto\b|through/.test(part)) { names.forEach((n) => out.add(n)); continue; }
    const [a, b] = [names[0], names[names.length - 1]];
    for (let m = a; ; m = (m + 1) % 12) { out.add(m); if (m === b) break; }
  }
  return [...out].sort((x, y) => x - y);
}

/** United States, Canada, then the rest by number of parks (ties A–Z); parks A–Z inside each country. */
export function groupParksByCountry(parks: PlannerPark[]): PlannerCountry[] {
  const by = new Map<string, PlannerPark[]>();
  for (const p of parks) by.set(p.country, [...(by.get(p.country) ?? []), p]);
  const lead = (c: string) => { const i = (LEAD_COUNTRIES as readonly string[]).indexOf(c); return i < 0 ? LEAD_COUNTRIES.length : i; };
  return [...by.entries()]
    .map(([code, list]) => ({ code, name: countryLabel(code) || code.toUpperCase(), parks: [...list].sort((a, b) => a.name.localeCompare(b.name)) }))
    .sort((a, b) => lead(a.code) - lead(b.code) || b.parks.length - a.parks.length || a.name.localeCompare(b.name));
}

/** Featured countries in featured order (United States, Canada, …), without duplicates. */
export function featuredCountries(featured: { country: string }[]): string[] {
  return [...new Set(featured.map((f) => f.country))];
}

/** Country names that take "the" in running English text. */
const THE = new Set(["us", "gb", "nl", "cz", "ph"]);
const joinNames = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Lead built from the featured list order and stored totals only; no counts when the list is empty. */
export function plannerLead(groups: PlannerCountry[], featured: { country: string }[]): string {
  const total = groups.reduce((s, g) => s + g.parks.length, 0);
  const how = "Pick a park to open its map and day-by-day plan, then book in order: flight, vehicle, stay, tours and gear.";
  const names = featuredCountries(featured).map((c) => `${THE.has(c) ? "the " : ""}${countryLabel(c) || c.toUpperCase()}`);
  const start = names.length ? `Start with featured parks in ${joinNames(names)}` : "Start with a park below";
  if (!total) return `Plan a national park trip for free. ${start}. ${how}`;
  return `Plan a national park trip for free. ${start}, or browse all ${total.toLocaleString("en-US")} national parks in ${groups.length} countries below. ${how}`;
}

// ---- Quick picker (filters only the featured cards; all values come from the loader) ------------------------

export type Vehicle = "any" | "car" | "rv";
export type PickerState = { month: number | null; vehicle: Vehicle; country: string | null };
export type FeaturedFilterable = { country: string; bestMonths: number[]; access: "road" | "ferry" | "fly-in"; rv: boolean };
export const EMPTY_PICKER: PickerState = { month: null, vehicle: "any", country: null };

/**
 * Month: the park's stored season covers it (parks without a stored season never match a month).
 * Car: road access. RV/camper: road access and the RV & camping guide exists for the park.
 */
export function filterFeatured<T extends FeaturedFilterable>(cards: T[], s: PickerState): T[] {
  return cards.filter((c) =>
    (s.month == null || c.bestMonths.includes(s.month)) &&
    (s.country == null || c.country === s.country) &&
    (s.vehicle === "any" || (s.vehicle === "car" ? c.access === "road" : c.access === "road" && c.rv)));
}

/** ItemList of the featured parks with absolute URLs (the only structured data besides the breadcrumb). */
export function featuredItemList(featured: { slug: string; name: string }[], site: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Featured national parks",
    itemListElement: featured.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${site}${destinationPath(p.slug)}` })),
  };
}
