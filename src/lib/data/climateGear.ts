// Rule-based trip-essentials picks from the place's stored climate averages and access facts.
// Bands and reason lines used by the trip-gear picker (src/lib/data/tripGear.ts). Only products that exist in the
// trip-essentials selection are used, with their existing links; a band whose category the catalog lacks falls
// back to the place's current generic pick for that slot.
import type { PlaceClimate } from "@/lib/climate/placeClimate";
import { climateHighlights, type AccessKind } from "./placeChrome";

type L = "en" | "de" | "fr";
export type GearBand = "warm" | "wet" | "cold" | "boat";
export type GearCategory = "sun-hat" | "hydration" | "light-shirt" | "rain-jacket" | "dry-bag" | "thermal-layers" | "gloves" | "motion-sickness";

/** Thresholds from the request: warm = warmest high ≥ 24 °C and no month with a low ≤ 0 °C; wet = any month > 150 mm; cold = coldest low ≤ 0 °C. */
export const WARM_HIGH_C = 24, WET_MONTH_MM = 150, COLD_LOW_C = 0;

export const BAND_CATEGORIES: Record<GearBand, GearCategory[]> = {
  warm: ["sun-hat", "hydration", "light-shirt"],
  wet: ["rain-jacket", "dry-bag"],
  cold: ["thermal-layers", "gloves"],
  boat: ["dry-bag", "motion-sickness"],
};
/** Catalog product per category; null = the current catalog has no such product (reported, generic fallback). */
export const CATEGORY_PRODUCT: Record<GearCategory, string | null> = {
  "sun-hat": "45034451435572",
  hydration: "45045768945716",
  "light-shirt": null,
  "rain-jacket": "47136178143284",
  "dry-bag": "44641382826036",
  "thermal-layers": "47327361368116",
  gloves: "48300691324980",
  "motion-sickness": null,
};
export const MISSING_CATEGORIES = (Object.keys(CATEGORY_PRODUCT) as GearCategory[]).filter((c) => !CATEGORY_PRODUCT[c]);

export function gearBands(climate: PlaceClimate | null | undefined, access: AccessKind): GearBand[] {
  const h = climateHighlights(climate);
  const bands: GearBand[] = [];
  if (h && h.maxHigh >= WARM_HIGH_C && h.minLow > COLD_LOW_C) bands.push("warm");
  if (h && h.maxPrecipMm > WET_MONTH_MM) bands.push("wet");
  if (h && h.minLow <= COLD_LOW_C) bands.push("cold");
  if (access === "ferry") bands.push("boat");
  return bands;
}

const n0 = (x: number, locale: L) => new Intl.NumberFormat({ en: "en-US", de: "de-DE", fr: "fr-FR" }[locale], { maximumFractionDigits: 0 }).format(Math.round(x)).replace("-", "−");
/** One short reason line per band; every number comes from the climate averages. */
export function bandReason(band: GearBand, climate: PlaceClimate | null | undefined, locale: L): string {
  const h = climateHighlights(climate);
  const R = {
    warm: { en: `Warm climate: highs around ${n0(h?.maxHigh ?? 0, locale)} °C`, de: `Warmes Klima: Höchstwerte um ${n0(h?.maxHigh ?? 0, locale)} °C`, fr: `Climat chaud : maximales autour de ${n0(h?.maxHigh ?? 0, locale)} °C` },
    wet: { en: `Wet months: up to ${n0(h?.maxPrecipMm ?? 0, locale)} mm of rain`, de: `Nasse Monate: bis zu ${n0(h?.maxPrecipMm ?? 0, locale)} mm Niederschlag`, fr: `Mois humides : jusqu'à ${n0(h?.maxPrecipMm ?? 0, locale)} mm de pluie` },
    cold: { en: `Cold nights: lows down to ${n0(h?.minLow ?? 0, locale)} °C`, de: `Kalte Nächte: Tiefstwerte bis ${n0(h?.minLow ?? 0, locale)} °C`, fr: `Nuits froides : minimales jusqu'à ${n0(h?.minLow ?? 0, locale)} °C` },
    boat: { en: "Boat crossing to reach the place", de: "Bootsüberfahrt zur Anreise", fr: "Traversée en bateau pour l'accès" },
  } as const;
  return R[band][locale];
}
