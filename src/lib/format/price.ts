// One price label format for every partner card. Currency is always shown.
//  - estimate:   "Est. from US$45 / day"       (stored benchmark, never a quote)
//  - live:       "From US$45 / day"            (only a price the partner API returned)
//  - stay-total: "about US$240 for 2 nights"   (only when the base price AND the night count are stored)
//  - unknown:    "Check for price"
type L = "en" | "de" | "fr";
export type PriceUnit = "day" | "night" | "person" | "item";
export type PriceInput =
  | { kind: "estimate"; amount: number; currency?: string; unit?: PriceUnit | null }
  | { kind: "live"; amount: number; currency?: string; unit?: PriceUnit | null }
  | { kind: "stay-total"; amount: number; currency?: string; nights: number }
  | { kind: "approx"; amount: number; currency?: string; unit?: PriceUnit | null }
  | { kind: "unknown" };

const TAG: Record<L, string> = { en: "en-US", de: "de-DE", fr: "fr-FR" };
// Symbols that keep the currency unambiguous on every market page.
const SYMBOL: Record<string, string> = { USD: "US$", CAD: "C$", AUD: "A$", NZD: "NZ$", EUR: "€", GBP: "£", CHF: "CHF" };
const UNIT: Record<PriceUnit, Record<L, string>> = {
  day: { en: "day", de: "Tag", fr: "jour" },
  night: { en: "night", de: "Nacht", fr: "nuit" },
  person: { en: "person", de: "Person", fr: "personne" },
  item: { en: "item", de: "Stück", fr: "article" },
};
const WORDS = {
  estimate: { en: "Est. from", de: "Geschätzt ab", fr: "Estimation dès" },
  live: { en: "From", de: "Ab", fr: "Dès" },
  about: { en: "about", de: "ca.", fr: "environ" },
  approx: { en: "about", de: "ca.", fr: "environ" },
  unknown: { en: "Check for price", de: "Preis prüfen", fr: "Voir le prix" },
} as const;
const NIGHTS: Record<L, (n: number) => string> = {
  en: (n) => `for ${n} ${n === 1 ? "night" : "nights"}`,
  de: (n) => `für ${n} ${n === 1 ? "Nacht" : "Nächte"}`,
  fr: (n) => `pour ${n} ${n === 1 ? "nuit" : "nuits"}`,
};
const NUM = new Map<L, Intl.NumberFormat>();
function money(amount: number, currency: string, locale: L): string {
  let f = NUM.get(locale);
  if (!f) NUM.set(locale, (f = new Intl.NumberFormat(TAG[locale], { maximumFractionDigits: 0 })));
  const sym = SYMBOL[currency.toUpperCase()] ?? currency.toUpperCase();
  const n = f.format(Math.round(amount));
  // English puts the symbol first; German and French write the amount first.
  return locale === "en" ? `${sym}${n}` : `${n}\u00a0${sym}`;
}

export function formatPrice(p: PriceInput, locale: L = "en"): string {
  if (p.kind === "unknown" || !Number.isFinite((p as { amount?: number }).amount) || (p as { amount: number }).amount <= 0) return WORDS.unknown[locale];
  const cur = p.currency ?? "USD";
  if (p.kind === "stay-total") {
    if (!Number.isInteger(p.nights) || p.nights < 1) return WORDS.unknown[locale];
    return `${WORDS.about[locale]} ${money(p.amount, cur, locale)} ${NIGHTS[locale](p.nights)}`;
  }
  const unit = p.unit ? ` / ${UNIT[p.unit][locale]}` : "";
  return `${WORDS[p.kind][locale]} ${money(p.amount, cur, locale)}${unit}`;
}

/** A stay total only from a stored base price per night and a stored night count; otherwise null (never invented). */
export function stayTotal(base: { priceValue: number | null; priceUnit: string | null }, storedNights: number | null | undefined): PriceInput | null {
  if (base.priceValue == null || base.priceUnit !== "night" || storedNights == null || !Number.isInteger(storedNights) || storedNights < 1) return null;
  return { kind: "stay-total", amount: base.priceValue * storedNights, nights: storedNights };
}

const unitOf = (u: string | null | undefined): PriceUnit | null => (u && ["day", "night", "person", "item"].includes(u) ? (u as PriceUnit) : null);
export { unitOf as priceUnit };

/**
 * A stored display price ("$245/day", "$38", "From $120/night") in the shared format: stored prices are not live
 * quotes, so they read "Est. from US$245 / day". Wording without a number ("Free", "View plans") is returned as
 * stored; nothing returns null when there is no price.
 */
export function formatStoredPrice(display: string | null | undefined, locale: L = "en", fallbackUnit?: PriceUnit): string | null {
  if (!display?.trim()) return null;
  const m = display.match(/^\s*(?:from\s+|ab\s+|dès\s+)?(?:US)?\$\s?(\d+(?:[.,]\d+)?)\s*(?:\/\s*(day|night|person|item))?\s*$/i);
  if (m) return formatPrice({ kind: "estimate", amount: Number(m[1].replace(",", ".")), unit: (m[2]?.toLowerCase() as PriceUnit) ?? fallbackUnit ?? null }, locale);
  return /\d/.test(display) ? null : display.trim();
}
