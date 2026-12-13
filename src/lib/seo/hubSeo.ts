// Search-phrase titles/descriptions for hub and high-traffic static pages.
// Keywords chosen from Semrush US data (Oct 2026); each hub targets a distinct
// phrase family so hubs never overlap loop, corridor or destination metadata.
import { BRAND, DESCRIPTION_MAX, TITLE_MAX, fitText } from "./routeSeo";

export interface HubSeo {
  /** Primary Google query family this page targets. */
  keyword: string;
  title: string;
  description: string;
}

function hub(keyword: string, titleCandidates: string[], descriptionCandidates: string[]): HubSeo {
  return {
    keyword,
    title: fitText(titleCandidates, TITLE_MAX),
    description: fitText(descriptionCandidates, DESCRIPTION_MAX),
  };
}

export const HUB_SEO = {
  // "road trip planner" 27.1k/mo; "how to plan a road trip" 135k/mo.
  // Global wording: brand targets worldwide parks, not only the USA.
  home: hub(
    "road trip planner",
    [
      `National Park Road Trip Planner${BRAND}`,
      `Worldwide Road Trip Planner${BRAND}`,
    ],
    [
      "Plan national park road trips across Europe, North America, Australia and New Zealand. Free multi-day itineraries, route maps and travel booking links.",
      "Free self-drive itineraries, national park guides, airport loops and RV routes worldwide — with maps, entry rules and booking links.",
    ],
  ),
  // "national parks usa" 9.9k/mo.
  destinations: hub(
    "national parks",
    [`National Parks & Outdoor Destinations by Country${BRAND}`, `National Parks by Country${BRAND}`],
    [
      "Explore national parks and scenic places by country across Europe, North America, Australia and New Zealand, with free itineraries, maps and entry notes.",
      "Explore national parks and scenic places worldwide by country, with free itineraries, maps and entry notes.",
    ],
  ),
  // "road trip" 60.5k/mo; loops already own "<region> road trip" phrases.
  roadTrips: hub(
    "usa road trips",
    [`USA Road Trips: Airport Loops & Park Routes${BRAND}`, `USA Road Trips${BRAND}`],
    [
      "USA road trips that loop back to your arrival airport: multi-park routes with suggested days per stop, leg distances, maps and rental tips.",
      "USA road trips: multi-park airport loops with suggested days per stop, leg distances, maps and rental tips.",
    ],
  ),
  // Gateway corridor hub; corridor pages own "<city> road trip" phrases.
  corridors: hub(
    "gateway road trips",
    [`USA Airport Road Trip Loops: Gateway Road Trips${BRAND}`, `Gateway Road Trips${BRAND}`],
    [
      "Free USA self-drive itineraries that return to your arrival airport. Compare national park and coastal loops, suggested days and notes for overseas visitors.",
      "Free USA self-drive itineraries that return to your arrival airport: national park and coastal loops with suggested days.",
    ],
  ),
  // "fly and drive" 110/mo but low difficulty; "self drive" family.
  flyAndDrive: hub(
    "fly and drive",
    [`Fly & Drive: Closest Airports to US Parks${BRAND}`, `Fly & Drive Guides${BRAND}`],
    [
      "Fly and drive guides for 500 US destinations: the closest airport to fly into, drive times to the park and where to sleep the first night.",
      "Fly and drive guides: the closest airport for every US destination, drive times and where to sleep the first night.",
    ],
  ),
  // "rv camping" 6.6k/mo; "rv parks" 33.1k/mo.
  rvCamping: hub(
    "rv camping",
    [`RV Camping & RV Parks: National Park Guides${BRAND}`, `RV Camping Guides${BRAND}`],
    [
      "RV camping guides for national parks and outdoor towns: campgrounds, RV parks, hookups and campervan or motorhome rental options across the USA.",
      "RV camping guides: campgrounds, RV parks, hookups and campervan rentals for national parks and outdoor towns.",
    ],
  ),
  // "national park reservations" 5.4k/mo.
  noReservation: hub(
    "national park reservations",
    [`National Park Reservations & Backup Plans${BRAND}`, `Park Reservations & Backup Plans${BRAND}`],
    [
      "National park reservations explained: timed-entry rules, permit lotteries, workarounds and nearby alternatives — 60 national parks, official NPS sources.",
      "National park reservations explained: timed-entry rules, permit lotteries, workarounds and nearby alternatives when you can't get a spot.",
      "National park reservations explained: timed-entry rules, workarounds and nearby alternatives when you can't get a spot.",
    ],
  ),
  // airport-guide-1: "airport to national park" ~ low but exact-match volume; a distinct phrase from
  // fly-and-drive (which targets "closest airport to <place>" per place, not a cross-park overview table).
  airportToPark: hub(
    "airport to national park",
    [`Airport to National Park: Where to Fly and Drive Times${BRAND}`, "Airport to National Park: Where to Fly and Drive Times"],
    [
      "Which airport to fly into for each US national park, with approximate drive times and links to trip guides.",
      "The nearest airport for each US national park, with approximate drive times -- estimates, not live traffic.",
    ],
  ),
  // "cycling gear" 5.4k/mo; "bike gear" 6.6k/mo.
  gear: hub(
    "cycling gear",
    [`Bike & Cycling Gear: Curated Trip Essentials${BRAND}`, `Cycling Gear: Trip Essentials${BRAND}`],
    [
      "Curated cycling gear and bike accessories for outdoor trips: helmets, lights, repair kits and apparel from handpicked partner brands.",
      "Curated cycling gear and bike accessories: helmets, lights, repair kits and apparel from handpicked partner brands.",
    ],
  ),
  tripGuides: hub(
    "trip guides",
    [`Trip Guides: Fly & Drive, RV, Permits & Loops${BRAND}`, `Trip Guides${BRAND}`],
    [
      "All WildParkRoutes trip guides in one place: road trip loops, gateway road trips, fly & drive, RV & camping and national park reservation guides.",
      "All trip guides in one place: road trip loops, fly & drive, RV & camping and national park reservation guides.",
    ],
  ),
  // "national park trip planner" 210/mo, difficulty 24 (Semrush US).
  tripPlanner: hub(
    "national park trip planner",
    [`National Park Trip Planner & Park Maps${BRAND}`, `National Park Trip Planner${BRAND}`],
    [
      "Free national park trip planner: choose a park, open its map and day-by-day plan, then book flights, a car or RV, stays, tours and gear in order.",
      "Free national park trip planner: choose a park, open its map and day plan, then book flights, vehicle, stays and tours.",
    ],
  ),
} as const satisfies Record<string, HubSeo>;

export type HubKey = keyof typeof HUB_SEO;
