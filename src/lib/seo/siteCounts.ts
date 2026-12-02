// Pure: every place/guide count shown on the site, from the same published rows and the same family decisions the
// hubs use (hubEntriesFromRows). /trip-guides, the planner and the hubs must agree (siteCounts.test.ts).
import { hubEntriesFromRows, type HubRow } from "./hubEntries";

export type CountRow = HubRow & { destination_type: string | null };
export type SiteCounts = { places: number; nationalParks: number; flyDrive: number; rvCamping: number; noReservation: number };

/** The planner's inclusion rule: rows stored as destination_type = national_park. */
export const isPlannerPark = (r: { destination_type: string | null }) => r.destination_type === "national_park";

export function siteCountsFromRows(rows: CountRow[]): SiteCounts {
  return {
    places: rows.length,
    nationalParks: rows.filter(isPlannerPark).length,
    flyDrive: hubEntriesFromRows("fly-and-drive", rows).length,
    rvCamping: hubEntriesFromRows("rv-camping", rows).length,
    noReservation: hubEntriesFromRows("no-reservation", rows).length,
  };
}

/** "3,231 places" style labels for cards (English digits; the number itself is never rounded or invented). */
export const countLabel = (n: number, noun: string) => `${n.toLocaleString("en-US")} ${noun}`;
