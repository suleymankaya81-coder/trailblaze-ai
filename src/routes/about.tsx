import { CONTACT_EMAIL, SITE_ORIGIN } from "@/config/site";
import { T } from "@/lib/i18n";
import { deAlternates } from "@/lib/i18n/deTemplate";
import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { Link } from "@/components/site/LocalLink";
import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { COUNTRY_DIRECTORY } from "@/lib/data/countryDirectory";
import { countLabel } from "@/lib/seo/siteCounts";
import { getSiteCounts } from "@/lib/data/siteCounts.functions";

// trust-1: real, dated review marker for the institutional About page -- a constant, not a prop
// StaticPageLayout already uses for a different purpose ("Last updated" there means a content edit;
// "Last reviewed" here means this page's facts were checked against the repo on this date).
const ABOUT_LAST_REVIEWED = "December 9, 2026";

const description = "WildParkRoutes is an independent trip-planning guide for national parks and outdoor destinations: what we cover, where our information comes from, how the site is funded, and how to reach us.";

const loadAbout = async () => ({ counts: await getSiteCounts().catch(() => null) });

export const Route = createFileRoute("/about")({
  loader: loadAbout,
  head: () => ({
    meta: [
      { title: "About WildParkRoutes" },
      { name: "description", content: description },
      { property: "og:title", content: "About WildParkRoutes" },
      { property: "og:description", content: description },
      { property: "og:url", content: `${SITE_ORIGIN}/about` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_ORIGIN}/about` }, ...deAlternates(`${SITE_ORIGIN}/about`)],
  }),
  component: AboutPage,
});

export function AboutPage() {
  // Loose (not Route.useLoaderData): de.about.tsx reuses this exact component under its own route id.
  const { counts } = useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadAbout>>;
  const countryCount = COUNTRY_DIRECTORY.length;
  return (
    <StaticPageLayout eyebrow="About" title="About WildParkRoutes" lede="WildParkRoutes is an independent trip-planning guide for national parks and outdoor destinations.">
      <p className="text-xs text-muted-foreground"><T>Last reviewed:</T> <T>{ABOUT_LAST_REVIEWED}</T></p>

      <section>
        <h2><T>What WildParkRoutes is</T></h2>
        <p><T>WildParkRoutes is an independent trip-planning guide. We publish day-by-day route plans, maps and booking information for national parks and outdoor destinations. We do not operate tours, bookings or accommodations ourselves — purchases happen on our partners' own sites.</T></p>
      </section>

      <section>
        <h2><T>What we cover</T></h2>
        {counts ? (
          <>
            <p><T>{`WildParkRoutes currently covers ${countLabel(counts.places, "destinations")} across ${countLabel(countryCount, "countries")}, including ${countLabel(counts.nationalParks, "national parks")}.`}</T></p>
            <p><T>{`We also publish ${countLabel(counts.flyDrive, "fly-and-drive guides")}, ${countLabel(counts.rvCamping, "RV & camping guides")} and ${countLabel(counts.noReservation, "no-reservation guides")}.`}</T></p>
          </>
        ) : (
          <p><T>WildParkRoutes covers national parks and outdoor destinations worldwide, with dedicated fly-and-drive, RV &amp; camping and no-reservation guides.</T></p>
        )}
      </section>

      <section>
        <h2><T>Where our information comes from</T></h2>
        <p><T>Destination facts come from a mix of sources, including official park-service data (such as the US National Park Service and Parks Canada), NASA POWER climate data, OpenStreetMap, and OurAirports. The full list, with licence and attribution for each, is on our</T> <Link to="/data-sources"><T>Official Data Sources</T></Link> <T>page.</T></p>
        <p><T>WildParkRoutes is not affiliated with the National Park Service or any other park authority.</T></p>
      </section>

      <section>
        <h2><T>How the site is funded</T></h2>
        <p><T>WildParkRoutes is funded through affiliate links: when you book or buy through certain links on this site, we may earn a commission at no extra cost to you. See our</T> <Link to="/affiliate-disclosure"><T>Affiliate Disclosure</T></Link> <T>for details.</T></p>
      </section>

      <section>
        <h2><T>How we keep information current</T></h2>
        <p><T>We review and update guides over time, but we do not promise a fixed update schedule. Park rules, road access, seasonal services and prices can change. Always check official sources before you travel.</T></p>
      </section>

      <section>
        <h2><T>Corrections</T></h2>
        <p>
          <T>If you find something out of date or incorrect, let us know.</T>{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Correction")}`}><T>Report a correction</T></a>.
        </p>
      </section>
    </StaticPageLayout>
  );
}
