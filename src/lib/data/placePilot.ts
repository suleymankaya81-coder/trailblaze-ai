/**
 * Place pages running the "trust" rules: sourced fees/campgrounds/in-park lodging on the place page, one stay length,
 * a cost box built only from stored facts, no unsourced scores or daily budget, membership wording for Harvest Hosts.
 * Extend the list to roll the rules out; every pilot behaviour reads this one gate.
 */
export const PLACE_TRUST_PILOT: readonly string[] = ["yellowstone"];
export const isTrustPilot = (slug: string): boolean => PLACE_TRUST_PILOT.includes(slug);

/**
 * Reviewed search-result text for pilot places (owner request 2026-12-11): the title leads with the arrival airport
 * and car/RV rental, the page's real strengths, instead of the generic "Trip Planner" wording every large site ranks for.
 * Titles ≤ 60 and descriptions 70–160 characters (seoInvariants limits).
 */
const PLACE_SEARCH_TEXT: Record<string, Record<"en" | "de" | "fr", { title: string; description: string }>> = {
  yellowstone: {
    en: { title: "Yellowstone Trip Planner: BZN Airport, Car & RV, Map", description: "Fly into Bozeman (BZN) for Yellowstone: 3-day core route map, car and RV rental from the airport, park campgrounds, in-park lodges and entrance fees." },
    de: { title: "Yellowstone: Anreise ab BZN, Mietwagen & Wohnmobil, Karte", description: "Über Bozeman (BZN) in den Yellowstone: 3-Tage-Kernroute mit Karte, Mietwagen und Wohnmobil ab Flughafen, Campingplätze im Park, Lodges und Eintrittspreise." },
    fr: { title: "Yellowstone : arrivée à BZN, voiture, camping-car, carte", description: "Arrivez à Bozeman (BZN) pour Yellowstone : itinéraire de 3 jours avec carte, voiture ou camping-car dès l'aéroport, campings du parc, lodges et tarifs d'entrée." },
  },
};
export function pilotSearchText(slug: string, locale: "en" | "de" | "fr" = "en"): { title: string; description: string } | null {
  return isTrustPilot(slug) ? PLACE_SEARCH_TEXT[slug]?.[locale] ?? null : null;
}
