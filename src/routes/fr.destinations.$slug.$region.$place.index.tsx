import { pilotSearchText } from "@/lib/data/placePilot";
import { pilotContentFlags } from "@/lib/data/pilotFacts";
import { SITE_ORIGIN } from "@/config/site";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { destinationPath } from "@/lib/routes/paths";
import { getDestinationGeo } from "@/lib/data/geo.functions";
import { DestinationPageView } from "@/components/destination/DestinationPageView";
import { getDestinationPageData, type DestinationView } from "@/lib/data/destinations.functions";
import { getDestinationLocales, getDestinationTranslation, type DestinationTranslation } from "@/lib/data/translations.functions";
import { getLandingLinksForDestination, type LandingLink } from "@/lib/data/landingPages.functions";
import { frGeoCrumbs, frMeta } from "@/lib/i18n/frSeo";
import { destinationGeo } from "@/lib/routes/paths";
import { regionName } from "@/lib/seo/breadcrumbs";
import { buildDestinationJsonLd } from "@/lib/seo/destinationJsonLd";
import { placePageAnswerFaqs } from "@/lib/seo/visibleAnswers";
import { hreflangLinks } from "@/lib/seo/hreflang";
import { hreflangLocales, localeIndexing } from "@/lib/seo/localeGate";
import { translateDest } from "@/lib/i18n/translateDest";
import { isLocale } from "@/lib/i18n/locales";
import { localizedPlaceDescription, placeTitle, titleName } from "@/lib/seo/routeSeo";

export const Route = createFileRoute("/fr/destinations/$slug/$region/$place/")({
  loader: async ({ params }): Promise<{ dest: DestinationView; tr: DestinationTranslation; landingLinks: LandingLink[]; locales: string[] }> => {
    const [tr, dest, geo] = await Promise.all([
      getDestinationTranslation({ data: { slug: params.place, locale: "fr" } }),
      getDestinationPageData({ data: { slug: params.place } }),
      getDestinationGeo({ data: { slug: params.place } }).catch(() => null),
    ]);
    if (!dest || !geo) throw notFound();
    if (!tr) throw redirect({ href: destinationPath(dest.slug), statusCode: 302 });
    if (geo.country !== params.slug || geo.region !== params.region) {
      throw redirect({ href: `/fr/destinations/${geo.country}/${geo.region}/${dest.slug}`, statusCode: 301 });
    }
    const [landingLinks, locales] = await Promise.all([
      getLandingLinksForDestination({ data: { destinationId: dest.id } }).catch(() => []),
      getDestinationLocales({ data: { slug: dest.slug } }).catch(() => ["fr"]),
    ]);
    return { dest: translateDest(dest, tr), tr, landingLinks, locales };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Indisponible — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    const { tr, dest } = loaderData;
    const url = `${SITE_ORIGIN}${destinationPath(dest.slug, "fr")}`;
    const crumbs = placeCrumbsFr(dest.slug, tr.name);
    const pilotFlags = pilotContentFlags(dest.slug, dest.accessType, dest.pilotFacts, dest.parkFacts);
    const reviewed = pilotSearchText(dest.slug, {
      parkName: dest.name,
      airportIata: dest.pilotFacts?.airport?.iata ?? null,
      airportName: dest.pilotFacts?.airport?.name ?? null,
      dayCount: dest.travelPlan?.days.length ?? null,
      ...pilotFlags,
    }, "fr");
    return {
      meta: [
        ...frMeta(reviewed?.title ?? placeTitle(titleName(tr.name || dest.name, dest.slug), "fr"), reviewed?.description ?? localizedPlaceDescription(tr.metaDescription, { name: tr.name || dest.name, tagline: tr.tagline ?? null, region: tr.region ?? dest.region }, "fr"), url),
        ...(localeIndexing(dest.slug, "fr").robots ? [{ name: "robots", content: localeIndexing(dest.slug, "fr").robots! }] : []),
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(dest.heroImage.startsWith("https://") ? [{ property: "og:image", content: dest.heroImage }, { name: "twitter:image", content: dest.heroImage }] : []),
      ],
      links: [{ rel: "canonical", href: url }, ...hreflangLinks(destinationPath(dest.slug), hreflangLocales(dest.slug, ["en", ...loaderData.locales.filter(isLocale)]))],
      // Same types as the English page (TouristDestination, WebPage, TouristTrip, BreadcrumbList, FAQPage where shown), in fr.
      scripts: [{ id: "destination-jsonld", type: "application/ld+json", children: JSON.stringify(buildDestinationJsonLd(dest, url, placePageAnswerFaqs(dest.slug, "fr", { parkName: dest.name, npsUrl: dest.parkFacts?.park.nps_url ?? "", accessType: dest.accessType, facts: dest.pilotFacts, parkFacts: dest.parkFacts }), { locale: "fr", crumbs })).replace(/</g, "\\u003c") }],
    };
  },
  component: Page,
});

function Page() {
  const { dest, tr, landingLinks } = Route.useLoaderData();
  const crumbs = placeCrumbsFr(dest.slug, tr.name);
  return <DestinationPageView dest={dest} landingLinks={landingLinks} crumbs={crumbs} />;
}

function placeCrumbsFr(slug: string, name: string) {
  const g = destinationGeo(slug);
  const parents = g ? frGeoCrumbs(g.country, { slug: g.region, name: regionName(g.region) }) : frGeoCrumbs("us").slice(0, 2);
  return [...parents, { name, path: destinationPath(slug, "fr") }];
}
