// Rule-based trip-essentials picks from the place's stored climate averages and access facts.
// Deterministic (no randomness): the same place always gets the same five picks. Only products that exist in the
// trip-essentials selection are used, with their existing links; a band whose category the catalog lacks falls
// back to the place's current generic pick for that slot.
import type { PlaceClimate } from "@/lib/climate/placeClimate";
import { climateHighlights, type AccessKind } from "./placeChrome";
import { selectTripEssentials, type EssentialsContext } from "./tripEssentials";
import { climateEssentialsCatalog, tripEssentialsCatalog } from "./tripEssentials.catalog";
import type { GearProduct } from "./rockbrosGear";
import type { WildguarderProduct } from "./gearCategories";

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
  gloves: null,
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

export type GearPick =
  | { kind: "rockbros"; product: GearProduct; band: GearBand | null; category: GearCategory | null }
  | { kind: "wildguarder"; product: WildguarderProduct; band: null; category: null };

const CATALOG = new Map([...tripEssentialsCatalog, ...climateEssentialsCatalog].map((p) => [p.id, p]));

/**
 * Five picks: rule picks in band order (warm, wet, cold, boat), then the place's current generic picks fill the
 * remaining slots (four ROCKBROS products, then the WILDGUARDER binocular). `extra` is the binocular when it did
 * not make the five, so the page can keep it as a small text link (partner coverage never drops).
 */
export function pickClimateGear(context: EssentialsContext, climate: PlaceClimate | null | undefined, access: AccessKind) {
  const generic = selectTripEssentials(context);
  const bands = gearBands(climate, access);
  const picks: GearPick[] = [];
  const used = new Set<string>();
  const missing: GearCategory[] = [];
  for (const band of bands) {
    for (const category of BAND_CATEGORIES[band]) {
      const id = CATEGORY_PRODUCT[category];
      if (!id) { if (!missing.includes(category)) missing.push(category); continue; }
      if (used.has(id) || picks.length >= 5) continue;
      const product = CATALOG.get(id);
      if (!product) throw new Error(`Missing climate gear ${id}`);
      used.add(id);
      picks.push({ kind: "rockbros", product, band, category });
    }
  }
  for (const product of generic.products) {
    if (picks.length >= 5) break;
    if (used.has(product.id)) continue;
    used.add(product.id);
    picks.push({ kind: "rockbros", product, band: null, category: null });
  }
  const binocularIn = picks.length < 5;
  if (binocularIn) picks.push({ kind: "wildguarder", product: generic.binocular, band: null, category: null });
  return { bands, picks, missing, extra: binocularIn ? null : generic.binocular, profile: generic.profile };
}
