// Optional LOCALE INDEX GATE (owner decision pending; OFF by default). When ON, a German/French place page whose
// stored translation covers less than LOCALE_MIN_COVERAGE of its translatable text is "noindex, follow", left out of
// the de/fr sitemaps and left out of every hreflang cluster (its English page stays the only indexed version).
// The thin lists live in src/data/translated-places.json ("thin"), built from stored translations
// (scripts/audits/seo-structure-3/translation_coverage*.ts); the page, sitemap and hreflang all read them here.
import translated from "@/data/translated-places.json";

/** Single switch. */
export const LOCALE_INDEX_GATE = false;
/** Coverage threshold: the 2026-11 measurement is bimodal (most pages ≥ 0.8, a cluster under 0.3); 0.5 splits them. */
export const LOCALE_MIN_COVERAGE = 0.5;

const THIN: Record<"de" | "fr", Set<string>> = {
  de: new Set(((translated as { thin?: { de?: string[] } }).thin?.de) ?? []),
  fr: new Set(((translated as { thin?: { fr?: string[] } }).thin?.fr) ?? []),
};

export const isThinTranslation = (slug: string, locale: string) => (locale === "de" || locale === "fr") && THIN[locale].has(slug);

/** Whether the localized place page is indexable, in its sitemap and in hreflang clusters. `gate` defaults to the constant. */
export function localeIndexing(slug: string, locale: string, gate: boolean = LOCALE_INDEX_GATE): { indexable: boolean; robots: string | null } {
  const off = gate && isThinTranslation(slug, locale);
  return { indexable: !off, robots: off ? "noindex, follow" : null };
}

/** The locales of a place that may appear in hreflang clusters (English always). */
export function hreflangLocales<T extends string>(slug: string, locales: T[], gate: boolean = LOCALE_INDEX_GATE): T[] {
  return locales.filter((l) => l === "en" || localeIndexing(slug, l, gate).indexable);
}
