// Hero photos per page family from the place's own stored, credited photos (traveler-1 D1).
// Place page: the place's hero. Each guide family: a stable gallery or activity photo of the place (rotating by family), so the guides of
// one place do not all open with the same photo. Never another place's photo; reviewed wrong-place photos are skipped.
// Named import: only the url map ships; the reviewed reasons stay in the data file.
import { photos as EXCLUDED } from "@/data/photo-exclusions.json";
import { licenseUrl, parsePhotoCredit, type ImageCredit } from "@/lib/seo/imageCredit";
import { placeActivityPhotos, type PlacePhotos } from "@/lib/data/destinationCardPhotos";
import { SITE_ORIGIN } from "@/config/site";

/** A stored photo reviewed as showing a different place. */
export const isExcludedPhoto = (slug: string, url: string | null | undefined) => !!url && (EXCLUDED as Record<string, string>)[slug] === url;

export type GuideFamily = "rv_camping" | "no_reservation" | "fly_and_drive" | "best_time" | "things_to_do" | "trip_planner" | "glamping";
const ORDER: GuideFamily[] = ["rv_camping", "no_reservation", "fly_and_drive", "best_time", "things_to_do", "trip_planner", "glamping"];

type PhotoPlace = { slug: string; heroImage: string; gallery?: string[] | null; photoCredit?: string | null; cardPhotos?: PlacePhotos | null };
export type HeroPhoto = { url: string; credit: ImageCredit | null; isPlaceHero: boolean };

const usable = (url: string | null | undefined) => !!url && (url.startsWith("https://") || url.startsWith("/"));

/**
 * [gallery…, the place's own activity photos…, hero] without excluded photos; index by family so neighbouring
 * guides differ. `avoid` lists photos already shown further down the page (offer cards): the next free photo is
 * taken instead, and only when every other photo is in use does the rotation keep its pick.
 */
export function guideHeroPhoto(place: PhotoPlace, family: GuideFamily, avoid: readonly string[] = []): HeroPhoto | null {
  const credits = parsePhotoCredit(place.photoCredit);
  const seen = new Set<string>();
  const options: HeroPhoto[] = [
    ...(place.gallery ?? []).map((url, i) => ({ url, credit: credits.gallery[i] ?? null, isPlaceHero: false })),
    ...placeActivityPhotos(place.slug, place.cardPhotos).map((p) => ({
      url: p.url,
      credit: p.credit?.trim() ? { creator: p.credit.trim(), license: p.license, licenseUrl: licenseUrl(p.license), sourceUrl: p.source } : null,
      isPlaceHero: false,
    })),
    { url: place.heroImage, credit: credits.hero, isPlaceHero: true },
  ].filter((o) => usable(o.url) && !isExcludedPhoto(place.slug, o.url) && !seen.has(o.url) && !!seen.add(o.url));
  if (!options.length) return null;
  const start = ORDER.indexOf(family) % options.length;
  for (let n = 0; n < options.length; n++) {
    const o = options[(start + n) % options.length]!;
    if (!avoid.includes(o.url)) return o;
  }
  return options[start] ?? null;
}

/** Route pages (loops, corridors): the first stop after the gateway with a usable photo of its own. */
export function routeHeroImage(stops: { slug: string; heroImage: string }[], skipFirst: boolean): string | null {
  const list = skipFirst ? [...stops.slice(1), stops[0]] : stops;
  return list.find((s) => s?.heroImage?.startsWith("https://") && !isExcludedPhoto(s.slug, s.heroImage))?.heroImage ?? null;
}

/** Share-sized absolute rendition of a displayed photo: Wikimedia thumbnails wider than 1280 px are requested at 1280 px. */
export function shareRendition(url: string | null | undefined): string | null {
  if (!url) return null;
  const abs = url.startsWith("/") ? `${SITE_ORIGIN}${url}` : url;
  if (!abs.startsWith("https://")) return null;
  return abs.replace(/(\/wikipedia\/commons\/thumb\/.+\/)(\d+)px-/, (m, path: string, w: string) => (Number(w) > 1280 ? `${path}1280px-` : m));
}

/** og:image / twitter:image of a guide: the same photo its hero shows (never a different one). */
export function guideShareImage(place: PhotoPlace, family: GuideFamily, avoid: readonly string[] = []): string | null {
  return shareRendition(guideHeroPhoto(place, family, avoid)?.url);
}
