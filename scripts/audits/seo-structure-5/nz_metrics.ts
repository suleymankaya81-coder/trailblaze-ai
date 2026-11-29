// NZ/AU metrics from repo data only (run before and after the NZ import). Usage:
//   npx tsx scripts/audits/seo-structure-5/nz_metrics.ts <out.json> <plans.json>  (plans.json from collect_plans.py)
import { readFileSync, writeFileSync } from "node:fs";
import { repoRows } from "../../../src/test/repoRows";
import { guideDestFromRow } from "../../../src/lib/seo/guides";
import { areaBestTimeFamily, flyDriveFamily, noReservationFamily, rvCampingFamily } from "../../../src/lib/seo/families";
import { knownFactsOnly } from "../../../src/lib/seo/unknownFacts";
import { itineraryIndexing } from "../../../src/lib/seo/itinerary";
import { placeClimate } from "../../../src/lib/climate/placeClimate";
import { nearbyPlaces } from "../../../src/lib/data/nearby";
import areas from "../../../src/data/best-time-areas.json";

const climate = JSON.parse(readFileSync("src/data/climate.json", "utf8"));
const routes = JSON.parse(readFileSync("src/data/routes.json", "utf8"));
const plans = JSON.parse(readFileSync(process.argv[3], "utf8")) as Record<string, { days?: unknown[] }>;
const out: Record<string, Record<string, number>> = {};
for (const cc of ["nz", "au"]) {
  const rows = repoRows().filter((r) => r.country_code === cc);
  const m: Record<string, number> = { places: rows.length };
  const g = rows.map((r) => [r, guideDestFromRow(r)] as const);
  m.coordinates = rows.filter((r) => r.lat != null || climate.places[r.slug]).length;
  m.route_line = rows.filter((r) => routes[r.slug]).length;
  m.airport_and_drive = rows.filter((r) => r.nearest_airport_code && r.drive_minutes != null).length;
  m.tagline = rows.filter((r) => r.tagline?.trim()).length;
  m.permit_level = rows.filter((r) => r.permit_level).length;
  m.permit_note_stored = rows.filter((r) => r.permit_note?.trim()).length;
  m.permit_note_survives_filter = rows.filter((r) => knownFactsOnly(r.permit_note)).length;
  m.fly_and_drive_exists = g.filter(([r, d]) => flyDriveFamily({ ...d, driveMiles: r.drive_miles }).exists).length;
  m.rv_camping_exists = g.filter(([, d]) => rvCampingFamily(d).exists).length;
  m.no_reservation_exists = g.filter(([, d]) => noReservationFamily(d).exists).length;
  m.no_reservation_indexable_real_note = g.filter(([, d]) => noReservationFamily(d).indexable).length;
  m.itinerary_eligible_2_real_days = rows.filter((r) => itineraryIndexing((plans[r.slug]?.days ?? []) as never).eligible).length;
  m.with_travel_plan = rows.filter((r) => plans[r.slug]?.days?.length).length;
  m.climate_section = rows.filter((r) => placeClimate(r.slug, climate.places[r.slug], climate.meta)).length;
  m.nearby = rows.filter((r) => nearbyPlaces(r.slug).length).length;
  m.best_time_country_page = areaBestTimeFamily({ country: cc }).exists ? 1 : 0;
  m.best_time_region_pages = areas.regions.filter((x) => x.startsWith(`${cc}/`)).length;
  out[cc] = m;
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
