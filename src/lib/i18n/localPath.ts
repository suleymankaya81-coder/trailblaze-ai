import { STATIC_TRANSLATED_PATHS } from "@/lib/seo/hreflang";
import { localizePath, type Locale } from "./locales";
import { canonicalPath } from "@/lib/routes/paths";
import translated from "@/data/translated-places.json";
import geo from "@/data/destination-geo.json";

// Localized place/region/country pages exist only where a translation is published (they otherwise
// 302 to English). src/data/translated-places.json is rebuilt by build-translated-places.py on publish.
const GEO = geo as Record<string, string>;
type L2 = "de" | "fr";
// Compact form: {"only": [...]} lists translated slugs, {"except": [...]} lists the untranslated ones.
type Coverage = { only?: string[]; except?: string[] };
const expand = (c: Coverage): Set<string> => {
  if (c.only) return new Set(c.only);
  const out = new Set(Object.keys(GEO));
  for (const s of c.except ?? []) out.delete(s);
  return out;
};
const PLACES: Record<L2, Set<string>> = { de: expand(translated.de as Coverage), fr: expand(translated.fr as Coverage) };
/** Slugs with a published place translation in this language. */
export const translatedPlaces = (locale: L2): ReadonlySet<string> => PLACES[locale];
const AREAS: Record<L2, Set<string>> = { de: new Set(), fr: new Set() };
for (const l of ["de", "fr"] as L2[]) for (const s of PLACES[l]) {
  const g = GEO[s];
  if (!g) continue;
  AREAS[l].add(g.split("/")[0]);
  AREAS[l].add(g);
}

/** True when a localized directory page (/destinations/{country}[/{region}[/{place}]]) exists in this language. */
export function hasTranslatedDirectoryPage(parts: string[], locale: Locale): boolean {
  if (locale === "en") return true;
  const l = locale as L2;
  if (parts.length === 2) return AREAS[l].has(parts[1]);
  if (parts.length === 3) return AREAS[l].has(`${parts[1]}/${parts[2]}`);
  if (parts.length === 4) return PLACES[l].has(parts[3]) && GEO[parts[3]] === `${parts[1]}/${parts[2]}`;
  return false;
}

/** Page families that have a German route for every slug the English route serves. */
const SLUG_FAMILIES = ["destinations", "trip-builder", "road-trips", "corridors", "fly-and-drive", "no-reservation", "rv-camping"];

/** True when an English path has a version in another language (search guides and others do not). */
export function hasTranslatedPage(path: string, locale: Locale = "de"): boolean {
  const clean = path.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  // French so far covers the homepage and the destination directory (countries, regions, places).
  if (locale === "fr" && clean !== "/" && clean !== "/destinations" && !clean.startsWith("/destinations/")) return false;
  if ((STATIC_TRANSLATED_PATHS as readonly string[]).includes(clean)) return true;
  const parts = clean.split("/").filter(Boolean);
  // Country, region and destination pages (/destinations/us[/utah[/zion]]) all have German versions; guides do not.
  if (parts[0] === "destinations") return parts.length >= 2 && parts.length <= 4 && hasTranslatedDirectoryPage(parts, locale);
  return parts.length === 2 && SLUG_FAMILIES.includes(parts[0]);
}

/** Fill "$param" segments: ("/destinations/$slug", {slug:"zion"}) → "/destinations/zion". */
export function fillParams(to: string, params?: Record<string, unknown>): string {
  return to.replace(/\$([A-Za-z0-9_]+)/g, (m, k) => (params && params[k] != null ? String(params[k]) : m));
}

/** Link target for the current language: canonical address, localized only when that page exists. */
export function localTarget(rawPath: string, locale: Locale): string | null {
  const path = rawPath.includes("$") ? rawPath : canonicalPath(rawPath);
  const moved = path !== rawPath ? path : null;
  if (locale === "en" || !path.startsWith("/") || path.startsWith(`/${locale}/`) || path === `/${locale}`) return moved;
  if (path.includes("$") || !hasTranslatedPage(path, locale)) return moved;
  const [base, rest = ""] = path.split(/(?=[?#])/);
  return localizePath(base, locale) + rest;
}
