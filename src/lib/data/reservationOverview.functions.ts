import { createServerFn } from "@tanstack/react-start";
import { loadPublishedRows } from "@/lib/data/publishedRows.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { buildReservationOverview, type ReservationOverview } from "@/lib/data/reservationOverview";

// de-asset-1: the German no-reservation hub's "Reservierung in US-Nationalparks" table.
export const getReservationOverview = createServerFn({ method: "GET" }).handler(async (): Promise<ReservationOverview> => {
  const rows = await loadPublishedRows();
  const names: Record<string, string> = {};
  for (const r of rows) names[r.slug] = r.name;
  return buildReservationOverview(names, (slug) => parkFactsFor(slug));
});
