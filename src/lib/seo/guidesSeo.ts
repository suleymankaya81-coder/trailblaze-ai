// Search-phrase titles/descriptions for the per-destination RV & camping and
// no-reservation guides. Keywords from Semrush US data (Oct 2026):
// "{name} rv camping" (e.g. "yellowstone rv camping", 590/mo) and
// "{name} reservations" (e.g. "yellowstone reservations", 1,600/mo; top
// question "do you need a reservation for {name}"). Distinct phrase families
// from the destination guide ("{name} travel guide") and the four search pages.
import { BRAND, DESCRIPTION_MAX, TITLE_MAX, fitText, titleName } from "./routeSeo";
import { formatDriveShort } from "./flyDrive";
import { genuineSeason } from "./season";

export type GuideSeoInput = {
  name: string;
  slug?: string;
  airportCode: string | null;
  driveMinutes: number | null;
  permitLevel?: string | null;
};

export function rvCampingTitle(input: GuideSeoInput): string {
  const d = { ...input, name: titleName(input.name, input.slug) };
  return fitText(
    [
      // Stored fact first: the pickup airport and drive time.
      ...(d.airportCode && d.driveMinutes != null ? [`${d.name} RV Camping: ${d.airportCode} Pickup, ${formatDriveShort(d.driveMinutes)} Drive${BRAND}`, `${d.name} RV Camping: Pick Up at ${d.airportCode}${BRAND}`] : []),
      `${d.name} RV Camping: RV Parks, Campgrounds & Route${BRAND}`,
      `${d.name} RV Camping: Parks & Campgrounds${BRAND}`,
      `${d.name} RV Camping Guide${BRAND}`,
      `${d.name} RV Camping${BRAND}`,
      `${d.name} RV Camping`,
    ],
    TITLE_MAX,
  );
}

export function rvCampingDescription(d: GuideSeoInput): string {
  const drive =
    d.airportCode && d.driveMinutes != null
      ? `the ${formatDriveShort(d.driveMinutes)} drive from ${d.airportCode}, `
      : "";
  return fitText(
    [
      `Plan an RV or camping trip to ${d.name}: RV parks and campgrounds near ${d.name}, ${drive}motorhome rentals and overnight stops.`,
      `Plan an RV or camping trip to ${d.name}: RV parks and campgrounds near ${d.name}, motorhome rentals and overnight stops.`,
      `RV camping near ${d.name}: RV parks, campgrounds, motorhome rentals and overnight stops.`,
      `RV camping near ${d.name}: RV parks, campgrounds and motorhome rentals.`,
    ],
    DESCRIPTION_MAX,
  );
}

export function noReservationTitle(input: GuideSeoInput): string {
  const d = { ...input, name: titleName(input.name, input.slug) };
  return fitText(
    [
      // Stored permit level as the fact in the title.
      ...(d.permitLevel === "high" ? [`${d.name} Reservations: High Demand, Entry Rules${BRAND}`] : d.permitLevel === "moderate" ? [`${d.name} Reservations: Entry Rules & Backup Plans${BRAND}`] : []),
      `${d.name} Reservations: Entry Rules & Backup Plans${BRAND}`,
      `${d.name} Reservations & Entry Rules${BRAND}`,
      `Visit ${d.name} Without a Reservation${BRAND}`,
      `${d.name} Reservations${BRAND}`,
      `${d.name} Reservations`,
    ],
    TITLE_MAX,
  );
}

export function noReservationDescription(d: GuideSeoInput): string {
  return fitText(
    [
      `Do you need a reservation for ${d.name}? Current entry rules, timing tips to get in without one, nearby no-booking alternatives, plus flights and car rental.`,
      `Do you need a reservation for ${d.name}? Entry rules, timing tips to get in without one and nearby no-booking alternatives.`,
      `${d.name} reservations: entry rules, timing tips to get in without one and nearby places with no booking.`,
      `${d.name} reservations: entry rules and how to visit without one.`,
    ],
    DESCRIPTION_MAX,
  );
}

// ---- Search snippets of the three guide families ----
// The snippet opens with the phrase people search ("RV camping near …", "Do you need a reservation for …",
// "Closest airport to …") and ends with the place's stored facts. Unknown facts are left out; the season is
// used only when genuineSeason() accepts it.
export type GuideSnippetFacts = GuideSeoInput & { region?: string | null; tripDurationDays?: string | null; bestSeason?: string | null; airportName?: string | null };
export type GuideSnippetFamily = "rv-camping" | "no-reservation" | "fly-and-drive";

function leads(f: GuideSnippetFacts, family: GuideSnippetFamily): string[] {
  const drive = f.airportCode && f.driveMinutes != null ? formatDriveShort(f.driveMinutes) : null;
  const place = f.region && !f.name.includes(f.region) ? `${f.name} (${f.region})` : f.name;
  if (family === "rv-camping") {
    return [
      ...(drive ? [`RV camping near ${place}: RV parks, campgrounds and motorhome rental, ${drive} drive from ${f.airportCode}.`, `RV camping near ${f.name}: RV parks, campgrounds and motorhome rental, ${drive} drive from ${f.airportCode}.`] : []),
      `RV camping near ${place}: RV parks, campgrounds, motorhome rental and overnight stops.`,
      `RV camping near ${f.name}: RV parks, campgrounds, motorhome rental and overnight stops.`,
      `RV camping near ${f.name}: RV parks, campgrounds and motorhome rental.`,
    ];
  }
  if (family === "no-reservation") {
    return [
      `Do you need a reservation for ${f.name}? Entry rules, timing tips to get in without one and nearby no-booking alternatives.`,
      `Do you need a reservation for ${f.name}? Entry rules, how to visit without one and backup plans.`,
      `${f.name} reservations: entry rules and how to visit without one.`,
    ];
  }
  return drive
    ? [
        ...(f.airportName ? [`Closest airport to ${f.name}: ${f.airportName} (${f.airportCode}), about ${drive} by car. Flights, car rental and first-night stays.`] : []),
        `Fly into ${f.airportCode} for ${f.name}: ${drive} drive, flights, airport car rental and first-night stays.`,
        `Fly into ${f.airportCode} for ${f.name}: ${drive} drive, car rental and first night.`,
      ]
    : [];
}

export function guideSearchDescription(f: GuideSnippetFacts, family: GuideSnippetFamily): string {
  const season = genuineSeason(f.bestSeason);
  const days = f.tripDurationDays?.trim() || null;
  const tails = [
    season && days ? ` Best season: ${season}; typical stay ${days}.` : null,
    season ? ` Best season: ${season}.` : null,
    days ? ` Typical stay: ${days}.` : null,
  ].filter((t): t is string => t !== null);
  const all = leads(f, family);
  // The richest stored-fact ending that fits a full lead wins (season before region detail); the shortest
  // lead and a lead without facts are last resorts.
  const full = all.length > 1 ? all.slice(0, -1) : all;
  for (const tail of tails) for (const lead of full) if ((lead + tail).length <= DESCRIPTION_MAX) return lead + tail;
  for (const tail of tails) for (const lead of all) if ((lead + tail).length <= DESCRIPTION_MAX) return lead + tail;
  for (const lead of all) if (lead.length <= DESCRIPTION_MAX) return lead;
  return fitText(all.length ? all : [`${f.name}.`], DESCRIPTION_MAX);
}
