import library from "@/data/servicePhotos.json";
import type { Photo } from "./destinationCardPhotos";
import { destinationGeo } from "@/lib/routes/paths";
import { canadaEstimateFor } from "./canadaPricing";
import { vehicleBenchmark, type VehicleKind } from "./vehiclePricing";
import { formatPrice, type PriceInput, type PriceUnit } from "@/lib/format/price";

export type ServicePhotoCategory = "flight" | "car" | "bike" | "rv" | "campervan" | "tour" | "attraction" | "tent" | "rvpark" | "cabin" | "hotel" | "glamping" | "tinyhouse" | "kayak" | "bottle" | "headlamp" | "jacket" | "firstaid" | "layers" | "power" | "parkentry";
const pools = library as Partial<Record<ServicePhotoCategory, Photo[]>>;

export function photoHash(value: string): number {
  let h = 0;
  for (const c of value) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function servicePhoto(category: ServicePhotoCategory, seed: string, offset = 0): Photo | undefined {
  const pool = pools[category];
  if (!pool?.length) return undefined;
  return pool[(photoHash(seed) + offset) % pool.length];
}

export function airportRentalPhoto(kind: "car" | "suv", seed: string): Photo | undefined {
  const matching = pools.car?.filter((photo) => kind === "suv"
    ? /suv/i.test(photo.subject)
    : /sedan/i.test(photo.subject));
  if (!matching?.length) return servicePhoto("car", seed, kind === "suv" ? 1 : 0);
  return matching[photoHash(seed) % matching.length];
}

// Choose by the offered service, never by its position in a filtered grid.
export function serviceCategory(text: string, category: "stay" | "rental" | "gear"): ServicePhotoCategory | undefined {
  const t = text.toLowerCase();
  if (category === "rental") {
    if (/bike|bicycle|cycling/.test(t)) return "bike";
    if (/kayak|canoe/.test(t)) return "kayak";
    if (/car rental|airport rentals|rentcars|sedan|suv|economybookings|qeeq/.test(t)) return "car";
    if (/campervan|sprinter|\bvan\b/.test(t)) return "campervan";
    if (/motorhome|class [abc]|\brv\b/.test(t)) return "rv";
    if (/tent/.test(t)) return "tent";
  }
  if (category === "stay") {
    if (/glamp|yurt|safari tent/.test(t)) return "glamping";
    if (/tiny/.test(t)) return "tinyhouse";
    if (/cabin|vacation rental|whole.home/.test(t)) return "cabin";
    if (/hotel|lodge|inn|resort/.test(t)) return "hotel";
    if (/rv|roverpass|harvest|farm|winery/.test(t)) return "rvpark";
    return "tent";
  }
  if (category === "gear") {
    if (/bottle|water|hydration/.test(t)) return "bottle";
    if (/lamp|light/.test(t)) return "headlamp";
    if (/first.?aid|medical/.test(t)) return "firstaid";
    if (/jacket|rain|shell/.test(t)) return "jacket";
    if (/wool|layer|thermal/.test(t)) return "layers";
    if (/jackery|power|solar/.test(t)) return "power";
    if (/tent/.test(t)) return "tent";
    if (/kayak/.test(t)) return "kayak";
    if (/bike|bicycle/.test(t)) return "bike";
  }
  return undefined;
}
// Typical entry-level prices shown only when a partner gives no price; always labelled as estimates (US$).
// The last column marks rental vehicles: outside the US these come only from the country's sourced benchmark.
const ESTIMATES: Array<[RegExp, number, PriceUnit, (VehicleKind | "towable")?]> = [
  [/glamp|yurt/, 90, "night"],
  [/cabin|vacation|tiny|home/, 120, "night"],
  [/hotel|lodge|inn|resort/, 110, "night"],
  [/trailer|towable/, 95, "day", "towable"],
  [/small camper|sleeps 2|2-berth/, 95, "day", "rv"],
  [/motorhome|\brv\b|class [abc]|campervan|\bvan\b/, 150, "day", "rv"],
  [/\bsuv\b/, 55, "day", "suv"],
  [/car|sedan/, 45, "day", "car"],
  [/bike|bicycle|kayak|canoe/, 35, "day"],
  [/camp|tent|site|harvest|roverpass/, 35, "night"],
];
/** The stored estimate for a service at a place (US$), or the "unknown" price when no reviewed benchmark exists. */
export function estimateFor(text: string, destinationSlug?: string): PriceInput {
  const country = destinationSlug ? destinationGeo(destinationSlug)?.country : undefined;
  if (country === "ca") return canadaEstimateFor(text);
  const t = text.toLowerCase();
  const hit = ESTIMATES.find(([re]) => re.test(t));
  // Vehicles outside the US: only the country's own sourced benchmark, never the US rate.
  if (country && country !== "us" && hit?.[3]) return hit[3] === "towable" ? { kind: "unknown" } : vehicleBenchmark(country, hit[3]);
  // No reviewed UK stay benchmark yet: never show US-based estimates on UK pages.
  if (country === "gb") return { kind: "unknown" };
  return hit ? { kind: "estimate", amount: hit[1], currency: "USD", unit: hit[2] } : { kind: "unknown" };
}
/** True when a typical rate exists for the service at the place (the "typical rate" label is shown only then). */
export const hasEstimate = (text: string, destinationSlug?: string): boolean => estimateFor(text, destinationSlug).kind !== "unknown";
/** English label in the shared price format ("Est. from US$45 / day"); pages pass it through <T> or call formatPrice. */
export function estimatedFrom(text: string, destinationSlug?: string): string {
  return formatPrice(estimateFor(text, destinationSlug), "en");
}
