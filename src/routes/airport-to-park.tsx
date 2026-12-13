import type * as React from "react";
import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { deAlternates } from "@/lib/i18n/deTemplate";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PageHero } from "@/components/site/PageHero";
import { AirportParkTable } from "@/components/guides/AirportParkTable";
import { getAirportParkRows } from "@/lib/data/airportPark.functions";
import type { AirportParkRow } from "@/lib/data/airportPark";
import { airportToParkFamily } from "@/lib/seo/families";
import { SITE } from "@/lib/seo/flyDrive";
import { HUB_SEO } from "@/lib/seo/hubSeo";
import { breadcrumbScript, hubCrumbs } from "@/lib/seo/breadcrumbs";

const title = HUB_SEO.airportToPark.title;
const description = HUB_SEO.airportToPark.description;
const PATH = airportToParkFamily("en").path!;
const crumbs = hubCrumbs("Airport to National Park", PATH);

export type AirportToParkLoaderData = { rows: AirportParkRow[] };

const loadPage = async (): Promise<AirportToParkLoaderData> => ({ rows: await getAirportParkRows() });

export const Route = createFileRoute("/airport-to-park")({
  loader: loadPage,
  head: ({ loaderData }) => ({
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${SITE}${PATH}` },
    ],
    links: [{ rel: "canonical", href: `${SITE}${PATH}` }, ...deAlternates(`${SITE}${PATH}`)],
    scripts: [breadcrumbScript(crumbs)],
  }),
  component: Page,
});

export function Page(): React.ReactElement {
  const { rows } = useLoaderData({ strict: false }) as AirportToParkLoaderData;
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHero crumbs={crumbs} kicker="Airports" title="Airport to National Park" intro="Which airport to fly into for each US national park, with approximate drive times." />
      <main className="container-page py-10 md:py-14">
        <p className="mb-6 max-w-3xl text-base leading-relaxed text-foreground/90">
          This table lists the nearest scheduled-service airport for {rows.length} US national parks, with an approximate drive time for each. Times are approximate estimates, not live traffic; seasonal road closures can change routes — check the NPS page for current conditions.
        </p>
        <AirportParkTable rows={rows} locale="en" />
      </main>
      <Footer />
    </div>
  );
}
