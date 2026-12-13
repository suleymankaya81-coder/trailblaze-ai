import type * as React from "react";
import { deAlternates } from "@/lib/i18n/deTemplate";
import { Link } from "@/components/site/LocalLink";
import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { EditorialCard, SplitBand } from "@/components/ui-kit";
import { T, useLocale } from "@/lib/i18n";
import roadImg from "@/assets/thumbs/road.jpg";
import flightImg from "@/assets/thumbs/flight.jpg";
import carImg from "@/assets/thumbs/car.jpg";
import rvImg from "@/assets/thumbs/rv.jpg";
import planImg from "@/assets/thumbs/plan.jpg";
import mapImg from "@/assets/thumbs/map.jpg";
import { LOOPS } from "@/lib/seo/guides";
import { CORRIDORS } from "@/lib/seo/corridors";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PageHero } from "@/components/site/PageHero";
import { HOME, TRIP_GUIDES, breadcrumbScript } from "@/lib/seo/breadcrumbs";
import { getDestinationCovers } from "@/lib/data/destinations.functions";
import { getSiteCounts } from "@/lib/data/siteCounts.functions";
import { countLabel, type SiteCounts } from "@/lib/seo/siteCounts";
import { SITE } from "@/lib/seo/flyDrive";
import { HUB_SEO } from "@/lib/seo/hubSeo";
import { getNationalParkIndex } from "@/lib/data/nationalParks.functions";
import { PopularNationalParks } from "@/components/shared/PopularNationalParks";

const title = HUB_SEO.tripGuides.title;
const description = HUB_SEO.tripGuides.description;

// Counts are filled in from getSiteCounts (one function for every count on the site); none is hard-coded here.
const FAMILIES: { cover: string; to: string; icon: string; count: (c: SiteCounts) => string; label: string; text: string }[] = [
  { cover: "zion", to: "/road-trips", icon: roadImg, count: () => `${LOOPS.length} loops`, label: "Road Trip Loops", text: "Multi-park loops with days per stop and drive distances." },
  { cover: "big-sur", to: "/corridors", icon: flightImg, count: () => `${CORRIDORS.length} airport loops`, label: "Gateway Road Trips", text: "Fly into a major airport, drive the loop, fly home." },
  { cover: "acadia", to: "/fly-and-drive", icon: carImg, count: (c) => countLabel(c.flyDrive, "guides"), label: "Fly & Drive", text: "Closest airport, drive time, car and first night for every destination." },
  { cover: "grand-teton", to: "/rv-camping", icon: rvImg, count: (c) => countLabel(c.rvCamping, "guides"), label: "RV & Camping", text: "Campgrounds, RV parks and campervan rentals." },
  { cover: "arches-national-park", to: "/no-reservation", icon: planImg, count: (c) => countLabel(c.noReservation, "guides"), label: "No Reservation", text: "Entry rules and backup plans where booking matters." },
  { cover: "yellowstone", to: "/destinations", icon: mapImg, count: (c) => countLabel(c.places, "places"), label: "All Destinations", text: "Every place with its map, day-by-day plan and stays." },
];

const loadPage = async () => {
  const [covers, counts, parkIndex] = await Promise.all([
    getDestinationCovers({ data: { slugs: FAMILIES.map((f) => f.cover) } }),
    getSiteCounts(),
    getNationalParkIndex().catch(() => ({ featured: [] })),
  ]);
  return { covers, counts, featuredParks: parkIndex.featured };
};

export const Route = createFileRoute("/trip-guides")({
  head: ({ loaderData }) => ({
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      ...((image => image?.startsWith("https://") ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : [])(loaderData?.covers["yellowstone"] ?? Object.values(loaderData?.covers ?? {})[0])),
      { property: "og:url", content: `${SITE}/trip-guides` },
    ],
    links: [{ rel: "canonical", href: `${SITE}/trip-guides` }, ...deAlternates(`${SITE}/trip-guides`)],
    scripts: [breadcrumbScript([HOME, TRIP_GUIDES])],
  }),
  loader: loadPage,
  component: Page,
});

export function Page(): React.ReactElement {
  const { covers, counts, featuredParks } = (useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadPage>>);
  const locale = useLocale();
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHero crumbs={[HOME, TRIP_GUIDES]} image={covers["yellowstone"] ?? Object.values(covers)[0]} kicker="Trip Guides" title="Find the guide for your trip" intro="Choose how you're travelling and we'll show every matching guide." />
      <main className="container-page py-10 md:py-14">
        {/* The national park trip planner leads the guide list (planner-1 D). */}
        <div data-planner-card className="mb-8">
          <SplitBand image={covers["yellowstone"] ?? mapImg}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sage-deep"><T>Trip Planner</T></p>
            <h2 className="mt-2 text-2xl leading-tight text-foreground md:text-3xl"><T>National Park Trip Planner</T></h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground"><T>{`Featured parks by month and vehicle, then all ${countLabel(counts.nationalParks, "national parks")} by country.`}</T></p>
            <Link to="/national-park-trip-planner" className="mt-5 inline-flex min-h-12 items-center gap-1.5 rounded-md bg-forest px-4 text-sm font-semibold text-off-white"><T>Open the planner</T> →</Link>
          </SplitBand>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FAMILIES.map((f) => (
            <EditorialCard key={f.to} to={f.to} image={covers[f.cover] ?? f.icon} title={f.label} summary={f.text} action={`Browse ${f.count(counts)}`} />
          ))}
        </div>
        {featuredParks.length > 0 && (
          <div className="mt-10"><PopularNationalParks parks={featuredParks} /></div>
        )}
        {locale === "de" && (
          <p className="mt-6 text-sm">
            <Link to="/no-reservation" className="font-semibold text-primary underline underline-offset-4">
              <T>Reservierung in US-Nationalparks: Tabelle mit Quellen und Prüfdatum</T>
            </Link>
          </p>
        )}
        {locale === "en" && (
          <p className="mt-6 text-sm">
            <Link to="/airport-to-park" className="font-semibold text-primary underline underline-offset-4">Which airport to fly into for each national park →</Link>
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}
