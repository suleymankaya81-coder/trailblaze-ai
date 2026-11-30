import { DayRouteActions } from "@/components/ui-kit/DayRouteActions";
import { travelDescription } from "@/lib/seo/travelMetadata";
import { T, useLocale } from "@/lib/i18n";
import type * as React from "react";
import { deAlternates } from "@/lib/i18n/deTemplate";
import { Thumb, SwipeRow } from "@/components/ui-kit";
import roadImg from "@/assets/thumbs/road.jpg";
import planImg from "@/assets/thumbs/plan.jpg";
import flightImg from "@/assets/thumbs/flight.jpg";
import carImg from "@/assets/thumbs/car.jpg";
import { BookingStepsStrip } from "@/components/guides/BookingStepsStrip";
import { TripSnapshot, TripQuickNav } from "@/components/destination/TripSnapshot";
import { isExcludedPhoto, routeHeroImage } from "@/lib/data/guidePhotos";
import { TripEssentials } from "@/components/destination/TripEssentials";
import { createFileRoute, notFound, useLoaderData } from "@tanstack/react-router";
import { Link } from "@/components/site/LocalLink";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { CalendarDays, MapPin, Route as RouteIcon, ShieldAlert } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { HOME, ROAD_TRIPS } from "@/lib/seo/breadcrumbs";
import { MoreRoutes } from "@/components/guides/MoreRoutes";
import { GuideFaq, GuideHero, GuideSection, HeroChip } from "@/components/guides/GuideSections";
import { Skeleton } from "@/components/ui/skeleton";
import { getLoopStops } from "@/lib/data/guides.functions";
import { SITE } from "@/lib/seo/flyDrive";
import { loopSearchDescription, loopSearchTitle } from "@/lib/seo/routeSeo";
import { CorridorBookings } from "@/components/guides/CorridorBookings";
import { ViatorPlaceBlock } from "@/components/destination/ViatorPlaceBlock";
import { getLoop, loopGatewayAirport, haversineMiles, jsonLdScript, loopFaqs, loopJsonLd, suggestedDays, validateLoop } from "@/lib/seo/guides";
import { AnswerLead } from "@/components/guides/AnswerLead";
import { loopAnswer } from "@/lib/seo/familyAnswers";

const RoadTripMap = lazy(() => import("@/components/destination/RoadTripMap"));

const loadPage = async ({ params }: { params: { slug: string } }) => {
  const loop = getLoop(params.slug);
  if (!loop) throw notFound();
  const stops = await getLoopStops({ data: { slugs: loop.stops } });
  if (stops.length !== loop.stops.length || !validateLoop(stops)) throw notFound();
  return { loop, stops, faqs: loopFaqs(loop, stops), url: `${SITE}/road-trips/${loop.slug}` };
};

export const Route = createFileRoute("/road-trips/$slug")({
  loader: loadPage,
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Unavailable — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    const { loop, stops, faqs, url } = loaderData;
    const title = loopSearchTitle(loop.slug, loop.title, stops.length, stops.reduce((sum, s) => sum + suggestedDays(s.tripDurationDays), 0));
    const description = travelDescription({ name: loop.title, region: loop.region, tripDurationDays: `${stops.reduce((sum, s) => sum + suggestedDays(s.tripDurationDays), 0)} days`, bestSeason: stops[0]?.bestSeason }, "road-trips", loopSearchDescription(loop.slug, loop.title, stops.map((s) => s.name)));
    const img = stops[0]?.heroImage.startsWith("https://") ? stops[0].heroImage : null;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        ...(img ? [{ property: "og:image", content: img }, { name: "twitter:image", content: img }] : []),
      ],
      links: [{ rel: "canonical", href: url }, ...deAlternates(url)],
      scripts: [{ type: "application/ld+json", children: jsonLdScript(loopJsonLd(loop, stops, faqs, url)) }],
    };
  },
  component: Page,
  errorComponent: () => <div className="container-page py-20">This road trip could not load. Please try again.</div>,
  notFoundComponent: () => <div className="container-page py-20">This road trip does not exist.</div>,
});

export function Page(): React.ReactElement {
  const { loop, stops, faqs } = (useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadPage>>);
  const totalDays = stops.reduce((s, x) => s + suggestedDays(x.tripDurationDays), 0);
  const line = stops.map((s) => [s.lng, s.lat] as [number, number]);
  const markers = stops.slice(1, -1).map((s) => ({ name: s.name, lng: s.lng, lat: s.lat, sourceUrl: `${SITE}/destinations/${s.slug}` }));
  const first = stops[0];
  const last = stops[stops.length - 1];
  const gateway = loopGatewayAirport(stops);
  const lang = useLocale() === "de" ? "de" : "en";
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <GuideHero image={routeHeroImage(stops, false) ?? ""} kicker={`Road trip · ${loop.region}`} title={loop.title} crumbs={[HOME, ROAD_TRIPS, { name: loop.title, path: `/road-trips/${loop.slug}` }]}>
          <HeroChip image={roadImg}>{`${stops.length} stops`}</HeroChip>
          <HeroChip image={roadImg}>{`About ${totalDays} days`}</HeroChip>
        </GuideHero>
        <AnswerLead lines={loopAnswer(stops, totalDays, gateway ? `${gateway.name} (${gateway.code})` : null, lang)} disclosure />
        <TripSnapshot airport={gateway?.code} days={`About ${totalDays} days`} stops={stops.length} /><TripQuickNav booking={!!gateway} />
        <div id="trip-plan" />

        <GuideSection title="The loop" intro={loop.intro}>
          <div className="relative h-[340px] overflow-hidden rounded-lg border border-border bg-muted">
            <ClientOnly fallback={<Skeleton className="h-full w-full" />}>
              <Suspense fallback={<Skeleton className="h-full w-full" />}>
                <RoadTripMap route={line} from={[first.lng, first.lat]} to={[last.lng, last.lat]} stops={markers} page="road-trip" schematic={stops.map((s) => ({ name: s.name, lng: s.lng, lat: s.lat }))} />
              </Suspense>
            </ClientOnly>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Overview line between stops, not turn-by-turn directions.</p>
          <DayRouteActions title={loop.title} points={stops.map((s) => ({ name: s.name, lat: s.lat, lng: s.lng, query: s.name }))} mapsLabel="Open route in Google Maps" />
        </GuideSection>

        {gateway && (
          <GuideSection title={`Book this loop from ${gateway.code}`} intro={`Fly into ${gateway.name}, pick up your car or RV, then drive the loop.`}>
            <div id="trip-booking"><BookingStepsStrip slug={loop.slug} name={first.name} airportCode={gateway.code} /><CorridorBookings slug={loop.slug} airport={gateway.code} city={gateway.name} /></div>
          </GuideSection>
        )}

        <GuideSection title="Stop by stop">
          <ol className="space-y-4">
            {stops.map((s, i) => {
              const leg = i > 0 ? Math.round(haversineMiles([stops[i - 1].lng, stops[i - 1].lat], [s.lng, s.lat])) : null;
              return (
                <li key={s.slug}>
                  {leg != null && <p className="mb-2 ml-6 flex items-center gap-2 text-xs text-muted-foreground"><RouteIcon className="h-3.5 w-3.5" /> <T>{`~${leg} mi straight-line from ${stops[i - 1].name}`}</T></p>}
                  <Link to="/destinations/$slug" params={{ slug: s.slug }} className="group grid min-h-12 grid-cols-[80px_minmax(0,1fr)] gap-4 border-b border-border py-4 transition sm:grid-cols-[120px_minmax(0,1fr)]">
                    <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                      {s.heroImage && !isExcludedPhoto(s.slug, s.heroImage) && <img src={s.heroImage} alt={s.name} loading="lazy" className="h-full w-full object-cover" />}
                      <span className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-card/90 font-display text-sm font-bold text-forest">{i + 1}</span>
                    </div>
                    <div className="py-1">
                      <p className="font-display text-lg font-semibold text-foreground group-hover:underline"><T>{s.name}</T></p>
                      <p className="mt-1 text-sm text-muted-foreground">Suggested: {suggestedDays(s.tripDurationDays)} day{suggestedDays(s.tripDurationDays) > 1 ? "s" : ""}{s.tripDurationDays ? ` (full guide: ${s.tripDurationDays})` : ""}</p>
                      {(s.permitLevel === "high" || s.permitLevel === "moderate") && s.permitHeadline && (
                        <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-copper"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /><T>{s.permitHeadline}</T></p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        </GuideSection>


        <section className="container-page pb-6"><ViatorPlaceBlock slug={first.slug} name={first.name} topic="itinerary" terms={stops.map((s) => s.name)} /></section>
        <section className="container-page py-10"><TripEssentials context={{ slug: loop.slug, name: loop.title, places: stops, topic: loop.intro }} access="road" topic="road_trip" /></section>

        <GuideSection title="Quick answers"><GuideFaq faqs={faqs} /></GuideSection>
        <MoreRoutes stops={loop.stops} currentLoop={loop.slug} />
      </main>
      <Footer />
    </div>
  );
}
