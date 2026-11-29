import { areaBestTimeFamily } from "@/lib/seo/families";
import { countryLabel } from "@/lib/data/countryDirectory";
import { directoryLocales } from "@/lib/i18n/geoLocales";
import { genuineSeason } from "@/lib/seo/season";
import type { Locale } from "@/lib/i18n/locales";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { SITE_ORIGIN } from "@/config/site";
import { GeoDirectory } from "@/components/destination/GeoDirectory";
import { hubFacts, hubLead, type HubStats } from "@/lib/seo/hubSummary";
import { getRegionPlaces, type GeoPlace, getHubStats } from "@/lib/data/geo.functions";
import { getTranslatedDestinationSlugs } from "@/lib/data/geo.de.functions";
import { COUNTRIES, destinationPath, isCountry, regionPath } from "@/lib/routes/paths";
import { breadcrumbScript } from "@/lib/seo/breadcrumbs";
import { deGeoCrumbs, deMeta } from "@/lib/i18n/deSeo";
import { hreflangLinks } from "@/lib/seo/hreflang";

// /de/destinations/{country}/{region}: German state directory (only places with a published German page).
export const Route = createFileRoute("/de/destinations/$slug/$region/")({
  loader: async ({ params }): Promise<{ country: string; region: string; name: string; places: GeoPlace[]; locales: Locale[]; hub: { stats: HubStats; intro: string | null } }> => {
    if (!isCountry(params.slug)) throw notFound();
    const [data, translated] = await Promise.all([
      getRegionPlaces({ data: { country: params.slug, region: params.region } }),
      getTranslatedDestinationSlugs({ data: { locale: "de" } }),
    ]);
    if (!data) throw notFound();
    const places = data.places.filter((p) => translated.includes(p.slug));
    if (!places.length) throw redirect({ href: regionPath(params.slug, params.region), statusCode: 302 });
    const hub = await getHubStats({ data: { country: params.slug, region: params.region, locale: "de" } });
    return { country: params.slug, region: params.region, name: data.name, places, locales: await directoryLocales(data.places.map((p) => p.slug)), hub };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Nicht verfügbar — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    const { name, places, country, region, locales } = loaderData;
    const title = `${name}: Nationalparks & Outdoor-Reisen – ${places.length} Reiseziele`;
    const description = `Roadtrip- und Parkführer für ${name} (${COUNTRIES[country].nameDe}): ${places.slice(0, 4).map((p) => p.name).join(", ")} und mehr.`.slice(0, 160);
    const url = `${SITE_ORIGIN}${regionPath(country, region, "de")}`;
    return {
      meta: [...deMeta(title, description, url), { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }],
      links: [{ rel: "canonical", href: url }, ...hreflangLinks(regionPath(country, region), locales)],
      scripts: [breadcrumbScript(deGeoCrumbs(country, { slug: region, name }))],
    };
  },
  component: Page,
  errorComponent: () => <p className="p-10 text-center">Beim Laden ist ein Fehler aufgetreten.</p>,
  notFoundComponent: () => <p className="p-10 text-center">Region nicht gefunden.</p>,
});

function Page() {
  const { country, region, name, places , hub } = Route.useLoaderData();
  return (
    <GeoDirectory
      climateLink={(() => { const f = areaBestTimeFamily({ country, region }, "de"); return f.linkable && f.path ? { to: f.path, label: `Best time to visit ${name}: climate averages` } : null; })()}
      lead={hubLead(name, hub.stats, "de", hub.intro)}
      facts={hubFacts(hub.stats, "de")}
      factsHeading="Auf einen Blick"
      kicker={COUNTRIES[country].nameDe}
      title={`Reiseziele in ${name}`}
      intro={`Nationalparks, Outdoor-Regionen und Roadtrip-Ausgangspunkte in ${name} – jeweils mit Flughafen, Mietwagen und Tagesplan.`}
      crumbs={deGeoCrumbs(country, { slug: region, name })}
      heading="Reiseziele"
      action="Zum Reiseplan"
      image={places.find((p) => p.heroImage)?.heroImage}
      items={places.map((p) => ({ to: destinationPath(p.slug, "de"), title: p.name, image: p.heroImage, summary: p.tagline, info: genuineSeason(p.bestSeason) }))}
    />
  );
}
