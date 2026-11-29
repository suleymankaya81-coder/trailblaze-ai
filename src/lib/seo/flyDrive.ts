import { destinationPath } from "@/lib/routes/paths";
import { SITE_ORIGIN } from "@/config/site";
// Pure helpers for /fly-and-drive/{airport-city}-{iata}-{destination} pages.
// Built only from stored destination data — no AI generation per page.
import { getDestinationAnswers } from "@/lib/data/destinationAnswers";
import { breadcrumbJsonLd, placeGuideCrumbs } from "./breadcrumbs";
import { BRAND, DESCRIPTION_MAX, TITLE_MAX, fitText, titleName } from "./routeSeo";
import { isNonRoadDestination } from "@/lib/data/destinationAccess";

export const SITE = SITE_ORIGIN;

export type FlyDriveInput = {
  slug: string;
  name: string;
  airportCode: string | null;
  airportName: string | null;
  driveMinutes: number | null;
  driveMiles: number | null;
  accessType: string | null;
};

const TRANSLIT: Record<string, string> = { "ø": "o", "æ": "ae", "å": "a", "ð": "d", "þ": "th", "ß": "ss", "œ": "oe", "ł": "l", "đ": "d", "ı": "i" };
const slugify = (s: string) =>
  s.toLowerCase().replace(/[øæåðþßœłđı]/g, (c) => TRANSLIT[c] ?? c).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** City part of the URL: a parenthetical city wins ("… (Knoxville)"), else the first word. */
export function airportCity(airportName: string): string {
  const paren = airportName.match(/\(([^)]+)\)/);
  const words = airportName.split(/[\s–-]+/);
  // "St. George" / "Ft. Myers": keep the abbreviation with the next word.
  const base = paren ? paren[1] : /\.$/.test(words[0]) ? `${words[0]} ${words[1] ?? ""}` : words[0];
  return slugify(base);
}

/** Canonical slug, or null when the data needed for a useful page is missing. */
export function flyDriveSlug(d: FlyDriveInput): string | null {
  if (isNonRoadDestination(d.slug, d.accessType)) return null;
  if (!d.airportCode || !d.airportName || d.driveMinutes == null) return null;
  return `${airportCity(d.airportName)}-${d.airportCode.toLowerCase()}-${d.slug}`;
}

/**
 * Every possible (iata, destination) split of "{city}-{iata}-{destination}", left to right. Old URLs built
 * with an earlier slugify ("r-ros-rrs-femundsmarka-…" for Røros) put a 3-letter city fragment first, so the
 * route tries each candidate until one names a published place, then 301s once to the canonical slug.
 */
export function parseFlyDriveCandidates(raw: string): { iata: string; destinationSlug: string }[] {
  const parts = raw.toLowerCase().split("-");
  const out: { iata: string; destinationSlug: string }[] = [];
  for (let i = 1; i < parts.length - 1; i++) if (/^[a-z]{3}$/.test(parts[i])) out.push({ iata: parts[i], destinationSlug: parts.slice(i + 1).join("-") });
  return out;
}

/** Extracts the destination slug from "{city}-{iata}-{destination}". */
export function parseFlyDriveSlug(raw: string): { iata: string; destinationSlug: string } | null {
  const m = raw.toLowerCase().match(/^(?:[a-z0-9]+-)*?([a-z]{3})-([a-z0-9-]+)$/);
  if (!m) return null;
  // Try every 3-letter segment from the left so city names with dashes still parse.
  const parts = raw.toLowerCase().split("-");
  for (let i = 1; i < parts.length - 1; i++) {
    if (/^[a-z]{3}$/.test(parts[i])) return { iata: parts[i], destinationSlug: parts.slice(i + 1).join("-") };
  }
  return null;
}

// Search metadata: these pages target "closest airport to {name}" / "fly into {code}",
// a distinct phrase family from the destination guide and the four search pages.
export function flyDriveTitle(d: FlyDriveInput): string {
  const kw = `Closest Airport to ${titleName(d.name, d.slug)}`;
  return fitText(
    [
      ...(d.driveMinutes != null ? [`${kw}: ${d.airportCode}, ${formatDriveShort(d.driveMinutes)} Drive${BRAND}`, `${kw}: ${d.airportCode}, ${formatDriveShort(d.driveMinutes)} Drive`] : []),
      `${kw}: Fly into ${d.airportCode}${BRAND}`,
      `${kw} (${d.airportCode})${BRAND}`,
      `Fly into ${d.airportCode} for ${d.name}${BRAND}`,
      `Fly into ${d.airportCode} for ${d.name}`,
      `${kw} (${d.airportCode})`,
      kw,
    ],
    TITLE_MAX,
  );
}

export function flyDriveDescription(d: FlyDriveInput): string {
  if (!d.airportCode || !d.airportName || d.driveMinutes == null) return "";
  const drive = formatDriveShort(d.driveMinutes);
  return fitText(
    [
      `The closest airport to ${d.name} is ${d.airportName} (${d.airportCode}), about ${drive} away by car. Flights, airport car rental, luggage storage and first-night stays.`,
      `The closest airport to ${d.name} is ${d.airportName} (${d.airportCode}), about ${drive} away. Flights, airport car rental and first-night stays.`,
      `Fly into ${d.airportCode} for ${d.name}: ${drive} drive, airport car rental and first-night stays.`,
    ],
    DESCRIPTION_MAX,
  );
}

export function formatDriveShort(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

export type Faq = { q: string; a: string };

export function flyDriveFaqs(d: FlyDriveInput & { permitHeadline: string | null; permitLevel: string | null; permitNote?: string | null }): Faq[] {
  if (!d.airportCode || !d.airportName || d.driveMinutes == null) return [];
  const miles = d.driveMiles != null ? ` (about ${Math.round(d.driveMiles)} miles)` : "";
  // Only a stored (reviewed or cleaned) note answers the reservation question; no generic "check official" answer.
  const permit = getDestinationAnswers(d.slug)?.reservation.note ?? d.permitNote ?? null;
  return [
    { q: `What is the closest airport to ${d.name}?`, a: `${d.airportName} (${d.airportCode}) is the nearest commercial airport we route from.` },
    { q: `How long is the drive from ${d.airportCode} to ${d.name}?`, a: `Roughly ${formatDriveShort(d.driveMinutes)}${miles} by car, without stops. Times are estimates.` },
    ...(permit ? [{ q: `Do I need a reservation to visit ${d.name}?`, a: permit }] : []),
  ];
}

export function flyDriveJsonLd(d: FlyDriveInput & { heroImage: string; faqs: Faq[] }, url: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        name: `Fly into ${d.airportCode}, drive to ${d.name}`,
        url,
        ...(d.heroImage.startsWith("https://") ? { image: d.heroImage } : {}),
        itinerary: {
          "@type": "ItemList",
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          itemListElement: [
            { "@type": "ListItem", position: 1, item: { "@type": "Airport", name: d.airportName, iataCode: d.airportCode } },
            { "@type": "ListItem", position: 2, item: { "@type": "TouristDestination", name: d.name, url: `${SITE}${destinationPath(d.slug)}` } },
          ],
        },
      },
      breadcrumbJsonLd(placeGuideCrumbs(d, "Fly & Drive", url.replace(SITE, ""))),
      {
        "@type": "FAQPage",
        mainEntity: d.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}
