import { createServerFn } from "@tanstack/react-start";
import { loadPublishedRows } from "@/lib/data/publishedRows.server";
import { loadAirportParkFile } from "@/lib/data/airportPark.server";
import { buildAirportParkRows, type AirportParkRow } from "@/lib/data/airportPark";

// airport-guide-1: the /airport-to-park hub's "which airport to fly into" table.
export const getAirportParkRows = createServerFn({ method: "GET" }).handler(async (): Promise<AirportParkRow[]> => {
  const rows = await loadPublishedRows();
  const names: Record<string, string> = {};
  for (const r of rows) names[r.slug] = r.name;
  return buildAirportParkRows(names, loadAirportParkFile());
});
