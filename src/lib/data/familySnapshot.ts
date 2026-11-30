// Snapshot strip items per page family, from stored/computed facts only (traveler-1 D2). The place page keeps the
// default strip; each guide family leads with the facts its reader needs, so five families never show the same five.
import { formatDriveShort } from "@/lib/seo/flyDrive";
import { genuineSeason } from "@/lib/seo/season";
import { climateChips } from "./placeChrome";
import type { PlaceClimate } from "@/lib/climate/placeClimate";

export type SnapshotIcon = "flight" | "road" | "plan" | "map" | "car";
export type SnapshotItem = { icon: SnapshotIcon; label: string; value: string };
export type SnapshotFamily = "rv_camping" | "no_reservation" | "fly_and_drive" | "itinerary" | "best_time";

type Facts = {
  airportCode?: string | null; driveMinutes?: number | null; tripDurationDays?: string | null; bestSeason?: string | null;
  permitLevel?: "high" | "moderate" | "none" | null; permitHeadline?: string | null; campingScore?: number | null;
  climate?: PlaceClimate | null; countryCode?: string | null;
  travelPlan?: { days: { stops: unknown[] }[] } | null;
  arrival?: { scheduled: boolean | null; alternatives: { code: string }[] } | null;
  campgrounds?: number; rvRentals?: number;
};

const DEMAND = { high: "High · book ahead", moderate: "Moderate · check entry notes", none: "No entry permit" } as const;

export function familySnapshot(family: SnapshotFamily, f: Facts): SnapshotItem[] {
  const airport = f.airportCode ? { icon: "flight" as const, label: "Arrival airport", value: f.driveMinutes != null ? `${f.airportCode} · ${formatDriveShort(f.driveMinutes)} drive` : f.airportCode } : null;
  const season = genuineSeason(f.bestSeason);
  const items: (SnapshotItem | null)[] = (() => {
    switch (family) {
      case "rv_camping": return [
        f.campingScore != null ? { icon: "map", label: "Camping score", value: `${f.campingScore} / 10` } : null,
        f.campgrounds ? { icon: "plan", label: "Campgrounds & RV parks listed", value: String(f.campgrounds) } : null,
        f.rvRentals ? { icon: "car", label: "RV & campervan offers", value: String(f.rvRentals) } : null,
        airport,
        f.tripDurationDays ? { icon: "road", label: "Suggested stay", value: f.tripDurationDays } : null,
      ];
      case "no_reservation": return [
        f.permitLevel ? { icon: "map", label: "Reservation demand", value: DEMAND[f.permitLevel] } : null,
        f.permitHeadline ? { icon: "plan", label: "What needs booking", value: f.permitHeadline } : null,
        season ? { icon: "road", label: "Season", value: season } : null,
        airport,
      ];
      case "fly_and_drive": return [
        f.airportCode ? { icon: "flight", label: "Closest airport", value: f.airportCode } : null,
        f.driveMinutes != null ? { icon: "road", label: "Airport drive", value: `${formatDriveShort(f.driveMinutes)} · estimate` } : null,
        f.arrival?.scheduled === false && f.arrival.alternatives.length ? { icon: "flight", label: "Alternatives with scheduled flights", value: f.arrival.alternatives.map((a) => a.code).join(", ") } : null,
        f.tripDurationDays ? { icon: "plan", label: "Suggested stay", value: f.tripDurationDays } : null,
      ];
      case "itinerary": {
        const days = f.travelPlan?.days.length ?? 0;
        const stops = f.travelPlan?.days.reduce((n, d) => n + d.stops.length, 0) ?? 0;
        return [
          days ? { icon: "plan", label: "Days", value: String(days) } : null,
          stops ? { icon: "map", label: "Stops in the plan", value: String(stops) } : null,
          airport,
        ];
      }
      case "best_time": return [
        ...climateChips(f.climate, "en", f.countryCode === "us").map((c) => ({ icon: "plan" as const, label: c.label, value: c.value })),
        season ? { icon: "road", label: "Season", value: season } : null,
        airport,
      ];
    }
  })();
  return items.filter((x): x is SnapshotItem => !!x && !!x.value);
}
