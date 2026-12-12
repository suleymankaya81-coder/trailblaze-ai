// ONE eligibility decision per page family. Every consumer (route loader, robots meta, sitemap, hub and A–Z
// lists, PlanDeeper, breadcrumbs, JSON-LD, hreflang) calls these functions; none keeps its own copy of a rule.
// A source-scan test (familyConsumers.test.ts) fails if a consumer calls the underlying primitives directly.
import { flyDriveSlug, type FlyDriveInput } from "./flyDrive";
import { isRvEligible, noReservationIndexing, type GuideDest } from "./guides";
import { guideTypeAllowed } from "./guidePolicy";
import { canonicalPath, destinationPath, guideByPageType, guidePath } from "@/lib/routes/paths";
import { hasTranslatedDirectoryPage } from "@/lib/i18n/localPath";
import bestTimeAreas from "@/data/best-time-areas.json";

export type FamilyDecision = {
  /** The route answers 200. */
  exists: boolean;
  /** No robots noindex. */
  indexable: boolean;
  /** Listed in the family sitemap (exists && indexable). */
  inSitemap: boolean;
  /** Internal links may point here (exists; noindex,follow pages stay linkable). */
  linkable: boolean;
  /** Canonical path, or null when the page does not exist. */
  path: string | null;
  /** robots meta content, or null when indexable. */
  robots: string | null;
  reason: string | null;
};

const absent = (reason: string): FamilyDecision => ({ exists: false, indexable: false, inSitemap: false, linkable: false, path: null, robots: "noindex", reason });
const present = (path: string, indexable: boolean, reason: string | null = null): FamilyDecision =>
  ({ exists: true, indexable, inSitemap: indexable, linkable: true, path, robots: indexable ? null : "noindex, follow", reason });

/** Place pages: always exist when published; thin pages (no tagline or no hero image) are noindex and out of the sitemap. */
export function placePageFamily(d: { slug: string; tagline: string | null | undefined; heroImage: string | null | undefined }): FamilyDecision {
  const indexable = !!d.tagline?.trim() && !!d.heroImage?.trim();
  return present(destinationPath(d.slug), indexable, indexable ? null : "no tagline or hero image yet");
}

/**
 * Safety valve for the country/region "Best time to visit … : climate averages" pages. TRUE: qualifying pages are
 * indexable and in the sitemap. FALSE: they still answer 200 but are "noindex, follow", out of the sitemap and out
 * of hreflang clusters.
 */
export const COUNTRY_BEST_TIME_INDEXABLE = true;
const BEST_TIME_COUNTRIES = new Set(bestTimeAreas.countries);
const BEST_TIME_REGIONS = new Set(bestTimeAreas.regions);

/**
 * Country/region best-time pages: exist only for areas in src/data/best-time-areas.json (≥ 10 distinct grid cells
 * and ≥ 250 unique data-derived words, built by scripts/climate/build_best_time_areas.ts). German/French versions
 * exist only where the localized country (and region) hub exists.
 */
export function areaBestTimeFamily(a: { country: string; region?: string | null }, locale: "en" | "de" | "fr" = "en", indexableSwitch: boolean = COUNTRY_BEST_TIME_INDEXABLE): FamilyDecision {
  const region = a.region ?? null;
  const ok = region ? BEST_TIME_REGIONS.has(`${a.country}/${region}`) : BEST_TIME_COUNTRIES.has(a.country);
  if (!ok) return absent(region ? "region below the climate rule" : "country below the climate rule");
  const parts = region ? ["destinations", a.country, region] : ["destinations", a.country];
  if (locale !== "en" && !hasTranslatedDirectoryPage(parts, locale)) return absent("no localized hub for this area");
  const base = region ? `/destinations/${a.country}/${region}/best-time` : `/destinations/${a.country}/best-time`;
  return present(locale === "en" ? base : `/${locale}${base}`, indexableSwitch, indexableSwitch ? null : "COUNTRY_BEST_TIME_INDEXABLE is off");
}

export function flyDriveFamily(d: FlyDriveInput): FamilyDecision {
  const slug = flyDriveSlug(d);
  return slug ? present(`/fly-and-drive/${slug}`, true) : absent("non-road place or missing airport/drive data");
}

export function rvCampingFamily(d: GuideDest): FamilyDecision {
  return isRvEligible(d) ? present(`/rv-camping/${d.slug}`, true) : absent("non-road place, camping score below threshold or missing airport/drive data");
}

export function noReservationFamily(d: GuideDest): FamilyDecision {
  const ix = noReservationIndexing(d);
  return ix.exists ? present(`/no-reservation/${d.slug}`, ix.indexable, ix.reason) : absent(ix.reason ?? "not eligible");
}

/** airport-guide-1-fix: the static "/no-reservation" hub itself (EN + DE, the access-rules table). Always exists and is indexable. */
export function noReservationHubFamily(locale: "en" | "de" = "en"): FamilyDecision {
  return present(locale === "en" ? "/no-reservation" : "/de/no-reservation", true);
}

/** airport-guide-1: the static "/airport-to-park" hub (EN + DE, no FR twin). Always exists and is indexable. */
export function airportToParkFamily(locale: "en" | "de" = "en"): FamilyDecision {
  return present(locale === "en" ? "/airport-to-park" : "/de/airport-to-park", true);
}

export type PlaceGuideRow = { pageType: string; published: boolean; storedIndexable: boolean; destinationSlug: string; destinationPublished: boolean; path: string };

/**
 * Stored place guides (seo_landing_pages): best time, things to do, itinerary, glamping. The page exists when the
 * row and its destination are published; it is indexable only when the stored review said so and the guide type is
 * offered in that country (glamping: US only). New itinerary/best-time guides stay gated by their own builders.
 */
export function placeGuideFamily(g: PlaceGuideRow): FamilyDecision {
  if (!g.published || !g.destinationPublished) return absent("row or destination not published");
  const allowed = guideTypeAllowed(g.pageType, g.destinationSlug);
  // Always the final canonical address (/destinations/<country>/<region>/<place>/<guide>), never the stored legacy root path.
  const type = guideByPageType(g.pageType);
  const path = type ? guidePath(g.destinationSlug, type.segment) : canonicalPath(g.path);
  return present(path, g.storedIndexable && allowed, !allowed ? "guide type not offered in this country" : g.storedIndexable ? null : "stored review: not indexable");
}
