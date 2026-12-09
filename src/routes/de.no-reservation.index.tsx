import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { Route as En } from "./no-reservation.index";
import { deHead } from "@/lib/i18n/deTemplate";
import { GuideHub } from "@/components/guides/GuideHub";
import { ReservationOverviewDE } from "@/components/guides/ReservationOverviewDE";
import { getReservationOverview } from "@/lib/data/reservationOverview.functions";
import type { HubEntry } from "@/lib/data/guideHubs.functions";
import type { ReservationOverview } from "@/lib/data/reservationOverview";

// German version reuses the English template; fixed wording switches via <T>/tp(). de-asset-1 adds the
// "Reservierung in US-Nationalparks" table (task-tracked below): everything else about this route --
// loader-for-entries, head(), canonical, hreflang, JSON-LD -- stays exactly what the English route computes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const en = En.options as any;

type DeLoaderData = { entries: HubEntry[]; reservations: ReservationOverview };

const loadDePage = async (): Promise<DeLoaderData> => {
  const [entries, reservations] = await Promise.all([en.loader() as Promise<HubEntry[]>, getReservationOverview()]);
  return { entries, reservations };
};

export const Route = createFileRoute("/de/no-reservation/")({
  loader: loadDePage,
  // Unchanged from the English route: passes only the entries array, the shape en.head() already expects.
  head: (ctx) => deHead(en.head?.({ ...ctx, loaderData: (ctx.loaderData as DeLoaderData | undefined)?.entries })),
  component: DeHubPage,
});

function DeHubPage() {
  const { entries, reservations } = useLoaderData({ strict: false }) as DeLoaderData;
  return (
    <GuideHub
      family="no-reservation"
      kicker="No Reservation"
      title="No reservation? Entry rules & backup plans"
      intro="Places where booking matters — what the rules are, how to get in without a reservation, and where to go instead."
      entries={entries}
      extra={<ReservationOverviewDE rows={reservations.rows} />}
    />
  );
}
