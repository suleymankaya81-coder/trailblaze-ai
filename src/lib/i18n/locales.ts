// Central language registry. Adding a language = one entry here + a dictionary
// file in ./dict + a one-time content translation run.
export const DEFAULT_LOCALE = "en" as const;

export const LOCALES = [
  { code: "en", label: "English", short: "EN", hreflang: "en", prefix: "" },
  { code: "de", label: "Deutsch", short: "DE", hreflang: "de", prefix: "/de" },
  { code: "fr", label: "Français", short: "FR", hreflang: "fr", prefix: "/fr" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export const LOCALE_CODES = LOCALES.map((l) => l.code) as Locale[];

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALE_CODES as string[]).includes(value);
}

/** Locale from a URL path: "/de/..." → "de", everything else → "en". */
export function localeFromPath(pathname: string): Locale {
  const first = pathname.split("/")[1];
  return isLocale(first) && first !== DEFAULT_LOCALE ? first : DEFAULT_LOCALE;
}

/** Pages whose localized address is not just the prefixed English path (English path → localized path). */
const RENAMED_PATHS: Partial<Record<Locale, Record<string, string>>> = {
  de: { "/legal-notice": "/rechtliche-hinweise" },
};

/** "/destinations/zion" + "de" → "/de/destinations/zion". English paths stay unprefixed. */
export function localizePath(path: string, locale: Locale): string {
  const prefix = LOCALES.find((l) => l.code === locale)?.prefix ?? "";
  if (!prefix) return path;
  const renamed = RENAMED_PATHS[locale]?.[path] ?? path;
  return renamed === "/" ? prefix : `${prefix}${renamed}`;
}

/** Inverse of localizePath: "/de/destinations" → "/destinations". */
export function stripLocale(pathname: string): string {
  const loc = localeFromPath(pathname);
  if (loc === DEFAULT_LOCALE) return pathname;
  const rest = pathname.slice(loc.length + 1);
  const english = Object.entries(RENAMED_PATHS[loc] ?? {}).find(([, local]) => local === rest)?.[0];
  return english ?? (rest === "" ? "/" : rest);
}
