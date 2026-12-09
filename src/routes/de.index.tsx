import { SITE_ORIGIN } from "@/config/site";
import { createFileRoute } from "@tanstack/react-router";
import { listTranslatedDestinations } from "@/lib/data/translations.functions";
import { getHomepageDestinations } from "@/lib/data/destinations.functions";
import { deMeta } from "@/lib/i18n/deSeo";
import { hreflangLinks } from "@/lib/seo/hreflang";
import { homeShareMeta } from "@/lib/seo/homeShare";
import { getNationalParkIndex } from "@/lib/data/nationalParks.functions";
import { HomePageView } from "./index";

const title = "Nationalparks & Roadtrips planen | WildParkRoutes";
const description = "Kostenlose mehrtägige Reisepläne für Nationalparks in Europa, Nordamerika, Australien und Neuseeland: Routenkarten, Anreise und Buchungslinks.";

export const Route = createFileRoute("/de/")({
  loader: async () => {
    const [homeDestinations, translated, parkIndex] = await Promise.all([
      getHomepageDestinations().catch(() => []),
      listTranslatedDestinations({ data: { locale: "de" } }).catch(() => []),
      getNationalParkIndex().catch(() => ({ featured: [] })),
    ]);
    return { homeDestinations, translatedSlugs: translated.map((p) => p.slug), featuredParks: parkIndex.featured };
  },
  head: ({ loaderData }) => ({
    meta: [
      ...deMeta(title, description, `${SITE_ORIGIN}/de`),
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { property: "og:locale:alternate", content: "en_US" },
      ...homeShareMeta(loaderData?.homeDestinations ?? []),
    ],
    links: [{ rel: "canonical", href: `${SITE_ORIGIN}/de` }, ...hreflangLinks("/", ["en", "de", "fr"])],
  }),
  component: Page,
});

function Page() {
  const { homeDestinations, translatedSlugs, featuredParks } = Route.useLoaderData();
  return <HomePageView homeDestinations={homeDestinations} localSlugs={new Set(translatedSlugs)} featuredParks={featuredParks} />;
}
