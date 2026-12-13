import { Link } from "@/components/site/LocalLink";
import { areaBestTimeFamily } from "@/lib/seo/families";
import { countryLabel } from "@/lib/data/countryDirectory";
import { directoryLocales } from "@/lib/i18n/geoLocales";
import type { Locale } from "@/lib/i18n/locales";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { SITE_ORIGIN } from "@/config/site";
import { GeoDirectory } from "@/components/destination/GeoDirectory";
import { hubFacts, hubLead, type HubStats } from "@/lib/seo/hubSummary";
import { getCountryMapPlaces, getCountryRegions, getDestinationGeo, type GeoRegion, getHubStats } from "@/lib/data/geo.functions";
import type { CountryMapPlace } from "@/lib/routes/countryMap";
import { CountryExplorationMap } from "@/components/destination/CountryExplorationMap";
import { regionUnit, COUNTRIES, countryPath, isCountry, regionPath } from "@/lib/routes/paths";
import { breadcrumbScript, countryCrumbs } from "@/lib/seo/breadcrumbs";
import { hreflangLinks } from "@/lib/seo/hreflang";
import { getNationalParkIndex } from "@/lib/data/nationalParks.functions";
import { PopularNationalParks } from "@/components/shared/PopularNationalParks";
import type { FeaturedPark } from "@/lib/data/plannerData";

// /destinations/{country}: country directory. Older flat destination
// addresses (/destinations/{slug}) permanently redirect to the nested page.
export const Route = createFileRoute("/destinations/$slug/")({
  loader: async ({ params }): Promise<{ country: string; regions: GeoRegion[]; places: CountryMapPlace[]; locales: Locale[]; hub: { stats: HubStats; intro: string | null }; featuredParks: FeaturedPark[] }> => {
    if (!isCountry(params.slug)) {
      const geo = await getDestinationGeo({ data: { slug: params.slug } }).catch(() => null);
      if (geo) throw redirect({ href: `/destinations/${geo.country}/${geo.region}/${params.slug}`, statusCode: 301 });
      throw notFound();
    }
    const regions = await getCountryRegions({ data: { country: params.slug } });
    if (regions.length === 0) throw notFound(); // Enabled country, nothing published yet: no empty page.
    const places = await getCountryMapPlaces({ data: { country: params.slug } });
    const hub = await getHubStats({ data: { country: params.slug, locale: "en" } });
    // "Popular national parks" (internal-links-2) is US-only; the single FEATURED_PARKS list
    // (nationalParkPlanner.ts) is reused via the same getNationalParkIndex() the planner page already calls.
    const featuredParks = params.slug === "us" ? (await getNationalParkIndex().catch(() => ({ featured: [] }))).featured : [];
    return { country: params.slug, regions, places, locales: await directoryLocales(places.map((p) => p.slug)), hub, featuredParks };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Destination not found — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    const name = COUNTRIES[loaderData.country].name;
    const total = loaderData.regions.reduce((n, r) => n + r.count, 0);
    const ru = regionUnit(loaderData.country);
    const unit = [ru.en[0].toUpperCase() + ru.en.slice(1), ru.enPlural];
    const title = `${name} National Parks & Road Trip Destinations by ${unit[0]}`;
    const description = `Plan trips to ${total} ${name} parks and outdoor destinations across ${loaderData.regions.length} ${unit[1]}: airports, rentals, itineraries and when to go.`;
    const url = `${SITE_ORIGIN}${countryPath(loaderData.country)}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData.regions[0]?.heroImage?.startsWith("https://") ? [
          { property: "og:image", content: loaderData.regions[0].heroImage },
          { name: "twitter:image", content: loaderData.regions[0].heroImage },
        ] : []),
      ],
      links: [{ rel: "canonical", href: url }, ...hreflangLinks(countryPath(loaderData.country), loaderData.locales)],
      scripts: [breadcrumbScript(countryCrumbs(loaderData.country))],
    };
  },
  component: CountryPage,
  errorComponent: () => <p className="p-10 text-center">Something went wrong loading this page.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Destination not found.</p>,
});

function CountryPage() {
  const { country, regions, places, hub, featuredParks } = Route.useLoaderData();
  const name = COUNTRIES[country].name;
  const u = regionUnit(country);
  return (
    <GeoDirectory
      climateLink={(() => { const f = areaBestTimeFamily({ country }, "en"); return f.linkable && f.path ? { to: f.path, label: `Best time to visit ${countryLabel(country, "en")}: climate averages` } : null; })()}
      lead={hubLead(COUNTRIES[country].name, hub.stats, "en", hub.intro)}
      facts={hubFacts(hub.stats, "en")}
      factsHeading="At a glance"
      kicker="Destinations"
      title={`${name} destinations by ${u.en}`}
      intro={`Pick a ${u.en} to see its national parks, outdoor regions and road trip bases.`}
      crumbs={countryCrumbs(country)}
      heading={`Browse by ${u.en}`}
      action="See destinations"
      image={regions[0]?.heroImage}
      items={regions.map((r) => ({ to: regionPath(country, r.slug), title: r.name, image: r.heroImage, info: `${r.count} destinations` }))}
    >
      <CountryExplorationMap country={country} places={places} regions={regions} />
      {featuredParks.length > 0 && <PopularNationalParks parks={featuredParks} />}
      {country === "us" && (
        <p className="mt-6 text-sm">
          <Link to="/airport-to-park" className="font-semibold text-primary underline underline-offset-4">Which airport to fly into for each national park →</Link>
        </p>
      )}
    </GeoDirectory>
  );
}
