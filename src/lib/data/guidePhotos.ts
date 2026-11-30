// Hero photos per page family from the place's own stored, credited photos (traveler-1 D1).
// Place page: the place's hero. Each guide family: a stable gallery image (rotating by family), so the guides of
// one place do not all open with the same photo. Never another place's photo; reviewed wrong-place photos are skipped.
// Named import: only the url map ships; the reviewed reasons stay in the data file.
import { photos as EXCLUDED } from "@/data/photo-exclusions.json";
import { parsePhotoCredit, type ImageCredit } from "@/lib/seo/imageCredit";

/** A stored photo reviewed as showing a different place. */
export const isExcludedPhoto = (slug: string, url: string | null | undefined) => !!url && (EXCLUDED as Record<string, string>)[slug] === url;

export type GuideFamily = "rv_camping" | "no_reservation" | "fly_and_drive" | "best_time" | "things_to_do" | "trip_planner" | "glamping";
const ORDER: GuideFamily[] = ["rv_camping", "no_reservation", "fly_and_drive", "best_time", "things_to_do", "trip_planner", "glamping"];

type PhotoPlace = { slug: string; heroImage: string; gallery?: string[] | null; photoCredit?: string | null };
export type HeroPhoto = { url: string; credit: ImageCredit | null; isPlaceHero: boolean };

/** [gallery…, hero] without excluded photos; index by family so neighbouring guides differ. */
export function guideHeroPhoto(place: PhotoPlace, family: GuideFamily): HeroPhoto | null {
  const credits = parsePhotoCredit(place.photoCredit);
  const options: HeroPhoto[] = [
    ...(place.gallery ?? []).map((url, i) => ({ url, credit: credits.gallery[i] ?? null, isPlaceHero: false })),
    { url: place.heroImage, credit: credits.hero, isPlaceHero: true },
  ].filter((o) => o.url?.startsWith("https://") && !isExcludedPhoto(place.slug, o.url));
  if (!options.length) return null;
  return options[ORDER.indexOf(family) % options.length];
}

/** Route pages (loops, corridors): the first stop after the gateway with a usable photo of its own. */
export function routeHeroImage(stops: { slug: string; heroImage: string }[], skipFirst: boolean): string | null {
  const list = skipFirst ? [...stops.slice(1), stops[0]] : stops;
  return list.find((s) => s?.heroImage?.startsWith("https://") && !isExcludedPhoto(s.slug, s.heroImage))?.heroImage ?? null;
}
