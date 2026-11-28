import { destinationPath } from "@/lib/routes/paths";
// Pure helpers for the Phase B guide families:
//   /no-reservation/{destination}, /road-trips/{loop}, /rv-camping/{destination}
// Built only from stored destination data and the reviewed loops file — no AI per page.
import { HOME, ROAD_TRIPS, breadcrumbJsonLd, placeGuideCrumbs } from "./breadcrumbs";
import loops from "@/data/loops.json";
import { getDestinationAnswers } from "@/lib/data/destinationAnswers";
import { SITE, formatDriveShort, type Faq } from "@/lib/seo/flyDrive";
import { isNonRoadDestination } from "@/lib/data/destinationAccess";
import { ORGANIZATION_REF } from "@/lib/seo/siteJsonLd";
import { genuineSeason } from "./season";
import { knownFactsOnly, knownHeadline } from "./unknownFacts";

export type GuideDest = {
  slug: string;
  name: string;
  airportCode: string | null;
  airportName: string | null;
  driveMinutes: number | null;
  permitLevel: "high" | "moderate" | "none" | null;
  permitNote: string | null;
  /** A permit note is stored, even if it only says the facts are unknown (kept for the existing eligibility rule). */
  hasStoredPermitNote?: boolean;
  permitHeadline: string | null;
  campingScore: number | null;
  bestSeason: string | null;
  /** Required: non-road (ferry/fly-in) places have no driving guides; omitting it caused the 2026-11 hub 404s. */
  accessType: string | null;
};

export const RV_MIN_CAMPING_SCORE = 7;
/** Straight-line cap between consecutive loop stops (~5 h of driving). */
export const LOOP_MAX_LEG_MILES = 250;

export function reservationNote(d: GuideDest): string | null {
  return getDestinationAnswers(d.slug)?.reservation.note ?? d.permitNote ?? null;
}

/**
 * Destinations whose stored permit level says booking matters and that have a stored note.
 * Unchanged rule: a stored note that only states unknown facts still qualifies (it is not shown);
 * see scripts/audits/seo-structure-1/report.md for the count and the pending owner decision.
 */
export function isNoReservationEligible(d: GuideDest): boolean {
  return (d.permitLevel === "high" || d.permitLevel === "moderate") && (!!reservationNote(d) || !!d.hasStoredPermitNote);
}

export function isRvEligible(d: GuideDest): boolean {
  if (isNonRoadDestination(d.slug, d.accessType)) return false;
  return (d.campingScore ?? 0) >= RV_MIN_CAMPING_SCORE && !!d.airportCode && !!d.airportName && d.driveMinutes != null;
}

/** Stored destination columns used by the guide families (sitemaps, hubs). */
export type GuideRow = {
  slug: string; name: string; nearest_airport_code: string | null; nearest_airport_name: string | null; drive_minutes: number | null;
  permit_level: "high" | "moderate" | "none" | null; permit_note: string | null; permit_headline: string | null;
  camping_score: number | null; best_season: string | null; access_type: string | null;
};

/** One mapping from stored columns to GuideDest, with the cleaned (non-boilerplate) note and headline. */
export function guideDestFromRow(r: GuideRow): GuideDest {
  return {
    slug: r.slug, name: r.name, airportCode: r.nearest_airport_code, airportName: r.nearest_airport_name, driveMinutes: r.drive_minutes,
    permitLevel: r.permit_level, permitNote: knownFactsOnly(r.permit_note), hasStoredPermitNote: !!r.permit_note?.trim(),
    permitHeadline: knownHeadline(r.permit_headline), campingScore: r.camping_score, bestSeason: genuineSeason(r.best_season), accessType: r.access_type ?? null,
  };
}

export type GuideIndexing = { exists: boolean; indexable: boolean; robots: string | null; reason: string | null };

/**
 * The single decision for a no-reservation page: does it exist (HTTP 200), is it indexable, and its robots meta.
 * Sitemap, robots meta and the hub lead all read this. A page whose only stored note is boilerplate
 * ("not established / check official") stays reachable with its content but is "noindex, follow" and left out of the sitemap.
 */
export function noReservationIndexing(d: GuideDest): GuideIndexing {
  if (!isNoReservationEligible(d)) return { exists: false, indexable: false, robots: "noindex", reason: "not eligible" };
  if (!reservationNote(d)) return { exists: true, indexable: false, robots: "noindex, follow", reason: "stored note is boilerplate only" };
  return { exists: true, indexable: true, robots: null, reason: null };
}

export function noReservationFaqs(d: GuideDest): Faq[] {
  const note = reservationNote(d);
  if (!note) return [];
  const faqs: Faq[] = [
    { q: `Do I need a reservation to visit ${d.name}?`, a: note },
    {
      q: `What if I couldn't get a reservation for ${d.name}?`,
      a: `Check the official source for entry windows outside reserved hours and last-minute releases, plan your first day around the timing tips on this page, or switch a day to a nearby place that does not require an entry booking.`,
    },
  ];
  if (d.airportCode && d.driveMinutes != null)
    faqs.push({ q: `How far is ${d.name} from the airport?`, a: `${d.airportName} (${d.airportCode}) is about ${formatDriveShort(d.driveMinutes)} away by car, without stops.` });
  return faqs;
}

// ---------- Destination page FAQs ----------
// Deterministic answers to the query shapes people actually search
// ("best time to visit X", "closest airport to X", "do you need a reservation for X").
// Built only from stored destination data; a question is skipped when its data is missing.
export function destinationFaqs(d: GuideDest & { tagline?: string | null; tripDurationDays?: string | null; avgDailyBudget?: number | null }): Faq[] {
  const faqs: Faq[] = [];
  const reviewed = getDestinationAnswers(d.slug)?.answers ?? [];
  const season = genuineSeason(d.bestSeason);
  if (season)
    faqs.push({ q: `When is the best time to visit ${d.name}?`, a: `The best window is typically ${season}. Outside that window weather and seasonal closures can limit what is open, so check current conditions before booking.` });
  if (d.airportCode && d.airportName)
    faqs.push({ q: `What is the closest airport to ${d.name}?`, a: `${d.airportName} (${d.airportCode}) is the closest airport${d.driveMinutes != null ? `, about ${formatDriveShort(d.driveMinutes)} away by car, without stops` : ""}.` });
  // Topics already covered by the reviewed "A few things worth knowing" panel stay there — no duplicate answers on the page.
  const reviewedDays = reviewed.some((a) => a.question.toLowerCase().startsWith("how many days"));
  if (!reviewedDays && d.tripDurationDays) faqs.push({ q: `How many days do you need in ${d.name}?`, a: `Plan ${d.tripDurationDays} for the main sights at a comfortable pace.` });
  const reviewedReservation = reviewed.some((a) => /reservation|timed entry|permit/i.test(a.question));
  const note = reservationNote(d);
  if (!reviewedReservation && note) faqs.push({ q: `Do you need a reservation for ${d.name}?`, a: note });
  if (d.avgDailyBudget != null)
    faqs.push({ q: `How much does a trip to ${d.name} cost?`, a: `A typical daily budget is about $${d.avgDailyBudget} per person, excluding flights. This is a typical estimate — actual prices vary by season and booking date.` });
  return faqs;
}

export function rvFaqs(d: GuideDest): Faq[] {
  if (!isRvEligible(d)) return [];
  const note = reservationNote(d);
  return [
    { q: `Can I take an RV to ${d.name}?`, a: `Yes, ${d.name} is a good fit for camping trips. Check vehicle length limits on park roads and campgrounds before you book, and plan fuel stops on remote stretches.` },
    { q: `Where do I pick up an RV for ${d.name}?`, a: `The nearest airport is ${d.airportName} (${d.airportCode}), about ${formatDriveShort(d.driveMinutes!)} away by car. Rental depots are usually in larger cities, so compare pick-up points before booking flights.` },
    { q: `Do campgrounds near ${d.name} need reservations?`, a: note ?? `Popular campgrounds fill early in peak season. Book park campgrounds on the official site and private RV parks through the partners on this page.` },
  ];
}

// ---------- Loops ----------
export type Loop = (typeof loops)[number];
export const LOOPS: Loop[] = loops;
export const loopsForDestination = (slug: string) => LOOPS.filter((l) => l.stops.includes(slug));
export const getLoop = (slug: string) => LOOPS.find((l) => l.slug === slug) ?? null;

export function haversineMiles(a: [number, number], b: [number, number]): number {
  const R = 3958.8;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type LoopStop = { slug: string; name: string; lat: number; lng: number; heroImage: string; tripDurationDays: string | null; bestSeason?: string | null; region?: string | null; permitLevel: GuideDest["permitLevel"]; permitHeadline: string | null; airportCode?: string | null; airportName?: string | null };

/** Loop gateway airport: the first stop that has airport data; null means no booking block. */
export function loopGatewayAirport(stops: LoopStop[]): { code: string; name: string } | null {
  const s = stops.find((x) => x.airportCode && x.airportName);
  return s ? { code: s.airportCode!, name: s.airportName! } : null;
}

/** Valid only with 3+ stops, all coordinates present and no leg over the cap. */
export function validateLoop(stops: LoopStop[]): boolean {
  if (stops.length < 3) return false;
  for (let i = 1; i < stops.length; i++)
    if (haversineMiles([stops[i - 1].lng, stops[i - 1].lat], [stops[i].lng, stops[i].lat]) > LOOP_MAX_LEG_MILES) return false;
  return true;
}

/** Suggested days per stop: the lower bound of a stored "3–5 days" range, default 2. */
export function suggestedDays(raw: string | null): number {
  const n = raw?.match(/\d+/)?.[0];
  return n ? Math.max(1, Number(n)) : 2;
}

export function loopFaqs(loop: Loop, stops: LoopStop[]): Faq[] {
  const days = stops.reduce((s, x) => s + suggestedDays(x.tripDurationDays), 0);
  const booking = stops.filter((s) => s.permitLevel === "high" || s.permitLevel === "moderate").map((s) => s.name);
  return [
    { q: `How many days do I need for the ${loop.title}?`, a: `Plan about ${days} days to give each of the ${stops.length} stops its suggested minimum time, plus extra if you add rest days.` },
    { q: `Which order should I visit the stops in?`, a: `${stops.map((s) => s.name).join(", then ")}. The order keeps each leg as short as possible.` },
    {
      q: `Do any stops on this loop need reservations?`,
      a: booking.length ? `Check booking rules early for ${booking.join(", ")}. Each stop's guide links to the official source.` : `None of the stops is marked as needing an entry reservation, but campgrounds and lodges still fill early in peak season.`,
    },
  ];
}

// ---------- JSON-LD ----------
// FAQPage only when there are visible answers; an empty FAQPage is invalid structured data.
const faqPage = (faqs: Faq[]) => faqs.length ? [{
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
}] : [];

export function destGuideJsonLd(opts: { name: string; slug: string; heroImage: string; faqs: Faq[]; url: string; label: string; title: string }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: opts.title, url: opts.url, publisher: ORGANIZATION_REF, author: ORGANIZATION_REF, about: { "@type": "TouristDestination", name: opts.name, url: `${SITE}${destinationPath(opts.slug)}` }, ...(opts.heroImage.startsWith("https://") ? { image: opts.heroImage } : {}) },
      breadcrumbJsonLd(placeGuideCrumbs(opts, opts.label, opts.url.replace(SITE, ""))),
      ...faqPage(opts.faqs),
    ],
  };
}

export function loopJsonLd(loop: Loop, stops: LoopStop[], faqs: Faq[], url: string) {
  const img = stops[0]?.heroImage;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        name: loop.title,
        description: loop.intro,
        url,
        ...(img?.startsWith("https://") ? { image: img } : {}),
        itinerary: {
          "@type": "ItemList",
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          itemListElement: stops.map((s, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "TouristDestination", name: s.name, url: `${SITE}${destinationPath(s.slug)}` } })),
        },
      },
      breadcrumbJsonLd([HOME, ROAD_TRIPS, { name: loop.title, path: `/road-trips/${loop.slug}` }]),
      ...faqPage(faqs),
    ],
  };
}

export const jsonLdScript = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
