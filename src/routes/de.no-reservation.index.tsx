import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { Route as En } from "./no-reservation.index";
import { deHead } from "@/lib/i18n/deTemplate";
import { GuideHub } from "@/components/guides/GuideHub";
import { AccessTableDE } from "@/components/guides/AccessTableDE";
import type { NoReservationLoaderData } from "./no-reservation.index";

// German version reuses the English template; fixed wording switches via <T>/tp(). access-table-1's
// entry/reservation table (task-tracked below) is the one piece of real content that differs: everything
// else about this route -- loader-for-entries, head(), canonical, hreflang, JSON-LD -- stays exactly what
// the English route computes. The DE loader reuses en.loader() wholesale (same entries, same access
// table data; only AccessTableDE's rendering differs from AccessTable's).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const en = En.options as any;

type DeLoaderData = NoReservationLoaderData;

const loadDePage = (): Promise<DeLoaderData> => en.loader() as Promise<DeLoaderData>;

export const Route = createFileRoute("/de/no-reservation/")({
  loader: loadDePage,
  // Unchanged from the English route: passes the same loaderData shape en.head() already expects.
  head: (ctx) => deHead(en.head?.(ctx)),
  component: DeHubPage,
});

function DeHubPage() {
  const { entries, accessTable } = useLoaderData({ strict: false }) as DeLoaderData;
  return (
    <GuideHub
      family="no-reservation"
      kicker="No Reservation"
      title="No reservation? Entry rules & backup plans"
      intro="Places where booking matters — what the rules are, how to get in without a reservation, and where to go instead."
      entries={entries}
      extra={<AccessTableDE sections={accessTable} />}
    />
  );
}
