import table from "@/data/vehicle-price-benchmarks.json";
import type { PriceInput } from "@/lib/format/price";

/**
 * Country vehicle price benchmarks (US$ per day) outside the US and Canada, built by
 * `scripts/prices/build_vehicle_prices.py` from named sources. A country or vehicle without a source has no entry
 * and reads "Check for price": another country's rates are never substituted.
 */
export type VehicleKind = "car" | "suv" | "rv";
type Entry = { car?: number; suv?: number; rv?: number; carSource?: string; rvSource?: string; rvLocal?: { amount: number; currency: string; city: string } };
const COUNTRIES = table.countries as Record<string, Entry>;
export const VEHICLE_PRICE_BASIS = { retrieved: table.retrieved, fx: table.fx } as const;

export function vehicleBenchmark(country: string, kind: VehicleKind): PriceInput {
  const amount = COUNTRIES[country]?.[kind];
  return typeof amount === "number" && amount > 0 ? { kind: "estimate", amount, currency: "USD", unit: "day" } : { kind: "unknown" };
}

/** Source links behind a country's shown vehicle prices; null when the country shows none. */
export function vehiclePriceSources(country: string | null | undefined): { car: string | null; rv: string | null } | null {
  const e = country ? COUNTRIES[country.toLowerCase()] : undefined;
  if (!e || (!e.carSource && !e.rvSource)) return null;
  return { car: e.carSource ?? null, rv: e.rvSource ?? null };
}
