import type * as React from "react";
import { deAlternates } from "@/lib/i18n/deTemplate";
import { createFileRoute, useLoaderData } from "@tanstack/react-router";

import { GuideHub } from "@/components/guides/GuideHub";
import { AccessTable } from "@/components/guides/AccessTable";
import { getHubEntries, type HubEntry } from "@/lib/data/guideHubs.functions";
import { getAccessTable } from "@/lib/data/accessRules.functions";
import type { AccessSections } from "@/lib/data/accessRules";
import { SITE } from "@/lib/seo/flyDrive";
import { HUB_SEO } from "@/lib/seo/hubSeo";
import { breadcrumbScript, hubCrumbs } from "@/lib/seo/breadcrumbs";

const title = HUB_SEO.noReservation.title;
const description = HUB_SEO.noReservation.description;

export type NoReservationLoaderData = { entries: HubEntry[]; accessTable: AccessSections };

const loadPage = async (): Promise<NoReservationLoaderData> => {
  const [entries, accessTable] = await Promise.all([
    getHubEntries({ data: { family: "no-reservation" } }),
    getAccessTable(),
  ]);
  return { entries, accessTable };
};

export const Route = createFileRoute("/no-reservation/")({
  loader: loadPage,
  head: ({ loaderData }) => ({
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      ...((image => image?.startsWith("https://") ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : [])(loaderData?.entries.find(e => e.heroImage)?.heroImage)),
      { property: "og:url", content: `${SITE}/no-reservation` },
    ],
    links: [{ rel: "canonical", href: `${SITE}/no-reservation` }, ...deAlternates(`${SITE}/no-reservation`)],
    scripts: [breadcrumbScript(hubCrumbs("No reservation? Entry rules & backup plans", "/no-reservation"))],
  }),
  component: HubPage,
});

export function HubPage(): React.ReactElement {
  const { entries, accessTable } = useLoaderData({ strict: false }) as NoReservationLoaderData;
  return (
    <GuideHub
      family="no-reservation"
      kicker="No Reservation"
      title="No reservation? Entry rules & backup plans"
      intro="Places where booking matters — what the rules are, how to get in without a reservation, and where to go instead."
      entries={entries}
      extra={<AccessTable sections={accessTable} />}
    />
  );
}
