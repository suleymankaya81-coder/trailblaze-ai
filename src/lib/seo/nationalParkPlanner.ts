// Pure helpers for /national-park-trip-planner: grouping and the answer-first lead.
import { countryLabel } from "@/lib/data/countryDirectory";

export type PlannerPark = { slug: string; name: string; country: string };
export type PlannerCountry = { code: string; name: string; parks: PlannerPark[] };

/** Countries by number of parks (largest first), parks A–Z inside each. */
export function groupParksByCountry(parks: PlannerPark[]): PlannerCountry[] {
  const by = new Map<string, PlannerPark[]>();
  for (const p of parks) by.set(p.country, [...(by.get(p.country) ?? []), p]);
  return [...by.entries()]
    .map(([code, list]) => ({ code, name: countryLabel(code) || code.toUpperCase(), parks: [...list].sort((a, b) => a.name.localeCompare(b.name)) }))
    .sort((a, b) => b.parks.length - a.parks.length || a.name.localeCompare(b.name));
}

/** Lead sentence built only from stored counts; no counts when the list is empty. */
export function plannerLead(groups: PlannerCountry[]): string {
  const total = groups.reduce((s, g) => s + g.parks.length, 0);
  const how = "Pick a park to open its map and day-by-day plan, then book in order: flight, vehicle, stay, tours and gear.";
  if (!total) return `Plan a national park trip for free. ${how}`;
  const top = groups.slice(0, 3).map((g) => g.name).join(", ");
  return `Plan a trip to ${total} national parks in ${groups.length} countries for free, including ${top}. ${how}`;
}
