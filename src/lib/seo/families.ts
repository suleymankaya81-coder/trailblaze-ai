// ONE eligibility decision per page family. Every consumer (route loader, robots meta, sitemap, hub and A–Z
// lists, PlanDeeper, breadcrumbs, JSON-LD, hreflang) calls these functions; none keeps its own copy of a rule.
// A source-scan test (familyConsumers.test.ts) fails if a consumer calls the underlying primitives directly.
import { flyDriveSlug, type FlyDriveInput } from "./flyDrive";
import { isRvEligible, noReservationIndexing, type GuideDest } from "./guides";
import { guideTypeAllowed } from "./guidePolicy";
import { canonicalPath, destinationPath, guideByPageType, guidePath } from "@/lib/routes/paths";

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
