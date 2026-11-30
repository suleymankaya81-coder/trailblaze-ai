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
import { createFileRoute, notFound, ClientOnly, useLoaderData } from "@tanstack/react-router";
import { Link } from "@/components/site/LocalLink";
import { lazy, Suspense } from "react";
import { CalendarDays, Globe2, MapPin, Plane, Route as RouteIcon, ShieldAlert } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { corridorCrumbs } from "@/lib/seo/corridorSeo";
import { MoreRoutes } from "@/components/guides/MoreRoutes";
import { GuideFaq, GuideHero, GuideSection, HeroChip } from "@/components/guides/GuideSections";
import { Skeleton } from "@/components/ui/skeleton";
import { getLoopStops } from "@/lib/data/guides.functions";
import { SITE } from "@/lib/seo/flyDrive";
import { haversineMiles, suggestedDays } from "@/lib/seo/guides";
import { getCorridor } from "@/lib/seo/corridors";
import { buildCorridorJsonLd, corridorSearchDescription, corridorSearchTitle, corridorPageTitle } from "@/lib/seo/corridorSeo";
import { CorridorBookings } from "@/components/guides/CorridorBookings";
import { CorridorTourFrame } from "@/components/guides/CorridorTourFrame";
import { AnswerLead } from "@/components/guides/AnswerLead";
import { corridorAnswer } from "@/lib/seo/familyAnswers";

const RoadTripMap = lazy(() => import("@/components/destination/RoadTripMap"));

const loadPage = async ({ params }: { params: { slug: string } }) => {
  const corridor = getCorridor(params.slug);
  if (!corridor) throw notFound();
  const stops = await getLoopStops({ data: { slugs: corridor.stops } });
  if (stops.length < 3 || stops.length !== corridor.stops.length || stops[0]?.slug !== corridor.stops[0]) throw notFound();
  return { corridor, stops, url: `${SITE}/corridors/${corridor.slug}` };
};

export const Route = createFileRoute("/corridors/$slug")({
  loader: loadPage,
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Unavailable — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    const { corridor, url, stops } = loaderData;
    const image = stops[1]?.heroImage ?? stops[0]?.heroImage;
    const title = corridorPageTitle(corridor);
    const description = travelDescription({ name: corridorSearchTitle(corridor), region: `${corridor.gatewayCity} (${corridor.gateway.code})`, tripDurationDays: corridor.idealDays }, "corridors", corridorSearchDescription(corridor, stops.map((s) => s.name)));
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        ...(image?.startsWith("https://") ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
        ...(corridor.pilot ? [{ name: "robots", content: "noindex" }] : []),
      ],
      links: [{ rel: "canonical", href: url }, ...deAlternates(url)],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(buildCorridorJsonLd(corridor, stops, url)) }],
    };
  },
  component: Page,
  notFoundComponent: () => <div className="container-page py-20">This route does not exist.</div>,
});

export function Page(): React.ReactElement {
  const { corridor, stops } = (useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadPage>>);
  const loop = [...stops, stops[0]];
  const miles = Math.round(loop.slice(1).reduce((m, s, i) => m + haversineMiles([loop[i].lng, loop[i].lat], [s.lng, s.lat]), 0));
  const line = loop.map((s) => [s.lng, s.lat] as [number, number]);
  const markers = stops.slice(1).map((s) => ({ name: s.name, lng: s.lng, lat: s.lat, sourceUrl: `${SITE}/destinations/${s.slug}` }));
  const first = stops[0];
  const lang = useLocale() === "de" ? "de" : "en";
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <GuideHero image={routeHeroImage(stops, true) ?? ""} kicker={`Gateway Road Trip · ${corridor.region}`} title={corridorSearchTitle(corridor)} crumbs={corridorCrumbs(corridor)}>
          <HeroChip image={roadImg}>{`Fly into ${corridor.gateway.code}`}</HeroChip>
          <HeroChip image={roadImg}><T>{corridor.idealDays}</T></HeroChip>
          <HeroChip image={roadImg}>~{miles} mi loop (straight-line)</HeroChip>
        </GuideHero>
        <AnswerLead lines={corridorAnswer(corridor, stops, lang)} disclosure />
        <TripSnapshot airport={corridor.gateway.code} days={corridor.idealDays} stops={stops.length} /><TripQuickNav />
        <div id="trip-plan" />

        <GuideSection title="Who this route is for" intro={corridor.audience}>
          <div className="relative h-[360px] overflow-hidden rounded-lg border border-border bg-muted">
            <ClientOnly fallback={<Skeleton className="h-full w-full" />}>
              <Suspense fallback={<Skeleton className="h-full w-full" />}>
                <RoadTripMap route={line} from={[first.lng, first.lat]} to={[first.lng, first.lat]} stops={markers} page="corridor" closed schematic={stops.map((s) => ({ name: s.name, lng: s.lng, lat: s.lat }))} />
              </Suspense>
            </ClientOnly>
          </div>
          <p className="mt-2 text-xs text-muted-foreground"><T>{corridor.intro}</T></p>
          <DayRouteActions title={corridor.title} points={loop.map((s) => ({ name: s.name, lat: s.lat, lng: s.lng, query: s.name }))} mapsLabel="Open route in Google Maps" />
        </GuideSection>

        <GuideSection title={`Start in ${corridor.gatewayCity}`} intro="Arrange your arrival, choose your wheels and get connected before the first park day.">
          <div id="trip-booking"><BookingStepsStrip slug={corridor.slug} name={corridor.gatewayCity} airportCode={corridor.gateway.code} /><CorridorBookings slug={corridor.slug} airport={corridor.gateway.code} city={corridor.gatewayCity} /></div>
        </GuideSection>

        <GuideSection title="Before you fly: essentials for overseas visitors">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {corridor.essentials.map((e) => (
              <div key={e.title} className="rounded-lg border border-border bg-card p-6 shadow-soft">
                <Thumb src={/license|driv/i.test(e.title) ? carImg : /park|pass|permit/i.test(e.title) ? planImg : /toll|road/i.test(e.title) ? roadImg : flightImg} size={56} />
                <p className="mt-3 font-display text-lg font-semibold text-foreground"><T>{e.title}</T></p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground"><T>{e.text}</T></p>
              </div>
            ))}
          </div>
        </GuideSection>

        <GuideSection title="The loop, stop by stop">
          <ol className="space-y-5">
            {stops.map((s, i) => {
              const leg = i > 0 ? Math.round(haversineMiles([stops[i - 1].lng, stops[i - 1].lat], [s.lng, s.lat])) : null;
              const d = suggestedDays(s.tripDurationDays);
              return (
                <li key={s.slug}>
                  {leg != null && <p className="mb-2 ml-6 flex items-center gap-2 text-xs text-muted-foreground"><RouteIcon className="h-3.5 w-3.5" /> <T>{`~${leg} mi straight-line from ${stops[i - 1].name}`}</T></p>}
                  {corridor.legNotes?.[s.slug] && <p className="mb-2 ml-6 text-xs text-muted-foreground">{corridor.legNotes[s.slug]}</p>}
                  <Link to="/destinations/$slug" params={{ slug: s.slug }} className="group grid min-h-12 grid-cols-[80px_minmax(0,1fr)] gap-4 border-b border-border py-4 transition sm:grid-cols-[120px_minmax(0,1fr)]">
                    <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                      {s.heroImage && !isExcludedPhoto(s.slug, s.heroImage) && <img src={s.heroImage} alt={s.name} loading="lazy" className="h-full w-full object-cover" />}
                      <span className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-card/90 font-display text-sm font-bold text-forest">{i + 1}</span>
                    </div>
                    <div className="py-1">
                      <p className="font-display text-lg font-semibold text-foreground group-hover:underline"><T>{s.name}</T></p>
                      <p className="mt-1 text-sm text-muted-foreground">Suggested: {d} day{d > 1 ? "s" : ""}</p>
                      {(s.permitLevel === "high" || s.permitLevel === "moderate") && s.permitHeadline && (
                        <p className="mt-2 inline-flex items-start gap-1.5 text-xs text-copper"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /><T>{s.permitHeadline}</T></p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
            <li className="ml-6 flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4" /> <T>Return to</T> {first.name} and drop the car at {corridor.gateway.code}.</li>
          </ol>
        </GuideSection>


        <div id="trip-tours" /><GuideSection title="Experiences worth planning ahead" intro="Guided tours along the loop: choose what fits your route and allow time for the meeting point.">
          <CorridorTourFrame slug={corridor.slug} title={corridor.title} />
        </GuideSection>
        <section className="container-page py-10"><TripEssentials context={{ slug: corridor.slug, name: corridor.title, places: stops.slice(1), topic: corridor.intro }} access="road" topic="road_trip" /></section>

        <GuideSection title="Quick answers"><GuideFaq faqs={corridor.faqs} /></GuideSection>
        <MoreRoutes stops={corridor.stops} currentCorridor={corridor.slug} />
      </main>
      <Footer />
    </div>
  );
}
