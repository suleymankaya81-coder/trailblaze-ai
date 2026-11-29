// Pure: hub/A–Z entries for a guide family from stored destination rows, via the family decisions.
import { guideDestFromRow, type GuideRow } from "./guides";
import { flyDriveFamily, noReservationFamily, rvCampingFamily } from "./families";
import { toCurrentOrigin } from "./originUrl";

export type HubFamily = "fly-and-drive" | "no-reservation" | "rv-camping";
export type HubEntry = { indexable: boolean; slug: string; name: string; state: string; heroImage: string; airportCode: string | null; driveMinutes: number | null; countryCode: string };
export type HubRow = GuideRow & { state: string | null; country_code: string | null; hero_image: string | null; drive_miles: number | null };

export function hubEntriesFromRows(family: HubFamily, rows: HubRow[]): HubEntry[] {
  const out: HubEntry[] = [];
  for (const d of rows) {
    const g = guideDestFromRow(d);
    const decision = family === "fly-and-drive" ? flyDriveFamily({ ...g, driveMiles: d.drive_miles })
      : family === "no-reservation" ? noReservationFamily(g) : rvCampingFamily(g);
    if (!decision.linkable || !decision.path) continue;
    const slug = decision.path.slice(decision.path.lastIndexOf("/") + 1);
    out.push({ indexable: decision.indexable, slug, name: d.name, state: d.state ?? "", heroImage: toCurrentOrigin(d.hero_image) ?? "", airportCode: d.nearest_airport_code, driveMinutes: d.drive_minutes, countryCode: d.country_code ?? "us" });
  }
  return out;
}
