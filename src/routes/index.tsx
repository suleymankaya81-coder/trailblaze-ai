import { useLocale } from "@/lib/i18n";
import { SITE_ORIGIN } from "@/config/site";
import { T, useTp } from "@/lib/i18n";
import { hreflangLinks } from "@/lib/seo/hreflang";
import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@/components/site/LocalLink";
import { ArrowRight } from "lucide-react";

import { LOOPS } from "@/lib/seo/guides";
import { HUB_SEO } from "@/lib/seo/hubSeo";
import { homeShareMeta } from "@/lib/seo/homeShare";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { servicePhoto, type ServicePhotoCategory } from "@/lib/data/servicePhotos";
import { PhotoCredit } from "@/components/shared/PhotoCredit";
import { HomeExperiences } from "@/components/home/HomeExperiences";
import { StartHere } from "@/components/home/StartHere";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeCountries } from "@/components/home/HomeCountries";
import { countryFlag, countryLabel } from "@/lib/data/countryDirectory";
import { TripEssentials } from "@/components/destination/TripEssentials";
import { RentalsFeature } from "@/components/home/RentalsFeature";
import { EditorialCard, PlaceCard, SectionHead, SectionLink, SwipeRow, Thumb } from "@/components/ui-kit";
import planImg from "@/assets/thumbs/plan.jpg";
import mapImg from "@/assets/thumbs/map.jpg";
import carImg from "@/assets/thumbs/car.jpg";
import roadImg from "@/assets/thumbs/road.jpg";
import flightImg from "@/assets/thumbs/flight.jpg";
import rvImg from "@/assets/thumbs/rv.jpg";
import {
  getHomepageDestinations,
  type HomepageDestination,
} from "@/lib/data/destinations.functions";
import { genuineSeason } from "@/lib/seo/season";
import { getNationalParkIndex } from "@/lib/data/nationalParks.functions";
import { PopularNationalParks } from "@/components/shared/PopularNationalParks";
import type { FeaturedPark } from "@/lib/data/plannerData";

export const Route = createFileRoute("/")({
  loader: async (): Promise<{ homeDestinations: HomepageDestination[]; featuredParks: FeaturedPark[] }> => {
    const [homeDestinations, parkIndex] = await Promise.all([
      getHomepageDestinations().catch((err) => {
        console.error("[/] getHomepageDestinations failed", err);
        return [];
      }),
      getNationalParkIndex().catch(() => ({ featured: [] })),
    ]);
    return { homeDestinations, featuredParks: parkIndex.featured };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: HUB_SEO.home.title },
      { name: "description", content: HUB_SEO.home.description },
      { property: "og:title", content: HUB_SEO.home.title },
      { property: "og:description", content: HUB_SEO.home.description },
      { property: "og:url", content: `${SITE_ORIGIN}/` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: HUB_SEO.home.title },
      { name: "twitter:description", content: HUB_SEO.home.description },
      { property: "og:locale", content: "en_US" },
      { property: "og:locale:alternate", content: "de_DE" },
      ...homeShareMeta(loaderData?.homeDestinations ?? []),
    ],
    links: [{ rel: "canonical", href: `${SITE_ORIGIN}/` }, ...hreflangLinks("/", ["en", "de", "fr"])],
  }),
  component: HomePage,
});




const stayTypes: { name: string; category: ServicePhotoCategory; tag: string; why: string; price: string }[] = [
  { name: "In or by the park", category: "hotel", tag: "national_park", why: "Shortest drive to trailheads; books up first.", price: "Est. from $110/night" },
  { name: "Nearby town cabin", category: "cabin", tag: "mountain", why: "More space and a kitchen for groups.", price: "Est. from $120/night" },
  { name: "RV & camping", category: "rvpark", tag: "rv_road_trip", why: "Outdoor sites for tents and RVs; facilities and fees vary.", price: "Est. from $35/night" },
];

const why = [
  { img: planImg, title: "Free trip plans", text: "Day-by-day itineraries you can use without an account." },
  { img: mapImg, title: "Real route maps", text: "Airport drives and stops drawn on an actual map." },
  { img: carImg, title: "Trusted partners", text: "Rentals, stays and tours from approved travel partners." },
  { img: roadImg, title: "Independent guides", text: "Written by WildParkRoutes, not paid placements." },
];

function HomePage() {
  const { homeDestinations, featuredParks } = Route.useLoaderData();
  return <HomePageView homeDestinations={homeDestinations} featuredParks={featuredParks} />;
}

/** Shared homepage body; German/French pages pass the slugs that have a translated place page. */
export function HomePageView({ homeDestinations, localSlugs, featuredParks = [] }: { homeDestinations: HomepageDestination[]; localSlugs?: Set<string>; featuredParks?: FeaturedPark[] }) {
  const locale = useLocale();
  const tp = useTp();
  const covers: Record<string, string> = {};
  for (const d of homeDestinations) if (d.countryCode && !covers[d.countryCode] && d.heroImage) covers[d.countryCode] = d.heroImage;
  const heroPick = ["it", "us", "es"].map((c) => homeDestinations.find((d) => d.countryCode === c)).filter((d): d is HomepageDestination => !!d);
  const heroSlugs = new Set(heroPick.map((d) => d.slug));
  const coverImages = new Set(Object.values(covers));
  const featured = homeDestinations.filter((d) => !heroSlugs.has(d.slug) && !coverImages.has(d.heroImage)).slice(0, 5);
  const used = new Set(featured.map((d) => d.heroImage));
  const fallbacks = [roadImg, mapImg, rvImg, flightImg];
  const loopImage = (stops: readonly string[], i: number) => { const hit = homeDestinations.find((d) => stops.includes(d.slug) && !used.has(d.heroImage))?.heroImage; if (hit) { used.add(hit); return hit; } return fallbacks[i % fallbacks.length]; };

  return (
    <div className="bg-background">
      <Header />
      <main>
      <HomeHero scenes={heroPick.map((d) => ({ image: d.heroImage, name: d.name, countryCode: d.countryCode ?? "us" }))} />
      <StartHere parkImage={homeDestinations[0]?.heroImage} />
      <HomeCountries covers={covers} />

      {featured.length > 0 && (
        <section id="destinations" className="section-y border-t border-border">
          <div className="container-page">
            <SectionHead kicker="Popular right now" title="Where travelers are headed" action={<SectionLink to="/destinations"><T>All destinations</T></SectionLink>} />
            <SwipeRow className="md:grid-cols-4 md:grid-rows-2">
              {featured.map((d, i) => (
                <div key={d.slug} className={i === 0 ? "md:col-span-2 md:row-span-2" : ""}>
                  <PlaceCard to={localSlugs?.has(d.slug) ? `/${locale}/destinations/$slug` as "/de/destinations/$slug" : "/destinations/$slug"} params={{ slug: d.slug }} image={d.heroImage} alt={d.name} large={i === 0}
                    badges={[genuineSeason(d.bestSeason) ? tp(`Best: ${genuineSeason(d.bestSeason)}`) : null, d.tripDurationDays].filter((x): x is string => !!x)}
                    title={d.name} info={`${countryFlag(d.countryCode)} ${[d.region, countryLabel(d.countryCode, locale)].filter(Boolean).join(", ")}`.trim()} action="See the plan" />
                </div>
              ))}
            </SwipeRow>
          </div>
        </section>
      )}

      <HomeExperiences />

      <section className="section-y bg-card">
        <div className="container-page">
          <SectionHead kicker="Road trip loops" title="Multi-park routes, planned for you" action={<SectionLink to="/road-trips"><T>All loops</T></SectionLink>} />
          <SwipeRow className="md:grid-cols-2 lg:grid-cols-4">
            {LOOPS.slice(0, 4).map((l, i) => (
              <PlaceCard key={l.slug} to="/road-trips/$slug" params={{ slug: l.slug }} image={loopImage(l.stops, i)} alt={`${l.title} route scenery`}
                badges={[tp(`${l.stops.length} stops`), l.region]} title={l.title} summary={l.intro} action="See the route" />
            ))}
          </SwipeRow>
        </div>
      </section>

      <section id="rentals-gear" className="section-y">
        <div className="container-page">
          <RentalsFeature />
        </div>
      </section>

      <section id="stay-types" className="section-y bg-card">
        <div className="container-page">
          <SectionHead kicker="Where to stay" title="Pick the stay that fits your trip" action={<SectionLink to="/destinations"><T>Browse places</T></SectionLink>} />
          <SwipeRow className="md:grid-cols-3">
            {stayTypes.map((s) => {
              const photo = servicePhoto(s.category, "homepage-stays");
              return photo ? (
                <figure key={s.name} className="relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card">
                  <Link to="/destinations" search={{ tag: s.tag } as never} className="group flex flex-1 flex-col">
                    <div className="aspect-[16/10] overflow-hidden"><img src={photo.url} alt={`${photo.subject} — illustrative photo`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /></div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="text-xl"><T>{s.name}</T></h3>
                      <p className="mt-2 flex-1 text-sm text-muted-foreground"><T>{s.why}</T></p>
                      <p className="mt-4 text-lg font-semibold"><T>{s.price}</T> <span className="text-[11px] font-normal text-muted-foreground"><T>typical rate · confirm with partner</T></span></p>
                    </div>
                  </Link>
                  <PhotoCredit photo={photo} className="absolute right-2 top-2" />
                </figure>
              ) : null;
            })}
          </SwipeRow>
        </div>
      </section>

      <section className="section-y">
        <div className="container-page">
          <SectionHead kicker="Trip guides" title="Guides for the way you travel" action={<SectionLink to="/trip-guides"><T>All trip guides</T></SectionLink>} />
          <SwipeRow className="md:grid-cols-3">
            <EditorialCard to="/fly-and-drive" image={flightImg} title="Fly & Drive" summary="Land at the nearest airport, pick up a car and reach the park the same day." action="Plan a fly-in trip" />
            <EditorialCard to="/no-reservation" image={roadImg} title="No reservation needed" summary="Parks you can visit without timed-entry permits, with current notes." action="See open parks" />
            <EditorialCard to="/rv-camping" image={rvImg} title="RV & camping" summary="Where to pick up an RV and which places suit campers best." action="Plan an RV trip" />
          </SwipeRow>
          <div className="mt-2"><SectionLink to="/national-park-trip-planner">National Park Trip Planner</SectionLink></div>
          {locale === "de" && (
            <p className="mt-2 text-sm">
              <Link to="/no-reservation" className="font-semibold text-primary underline underline-offset-4">
                <T>Reservierung in US-Nationalparks: Tabelle mit Quellen und Prüfdatum</T>
              </Link>
            </p>
          )}
        </div>
      </section>

      {featuredParks.length > 0 && (
        <section className="section-y border-t border-border">
          <div className="container-page"><PopularNationalParks parks={featuredParks} /></div>
        </section>
      )}

      <section className="section-y bg-card">
        <div className="container-page">
          <TripEssentials context={{ slug: "homepage", name: "your road trip" }} />
          <div className="mt-2"><SectionLink to="/gear"><T>Go to the Gear Shop</T></SectionLink></div>
        </div>
      </section>

      <section className="section-y border-t border-border">
        <div className="container-page">
          <SectionHead kicker="Why WildParkRoutes" title="Plan with confidence" />
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {why.map((w) => <li key={w.title} className="flex items-start gap-4"><Thumb src={w.img} size={64} /><div><h3 className="text-lg"><T>{w.title}</T></h3><p className="mt-1 text-sm text-muted-foreground"><T>{w.text}</T></p></div></li>)}
          </ul>
        </div>
      </section>

      </main>
      <Footer />
    </div>
  );
}

/* =========================================================
   SHARED
========================================================= */
export function DestinationCard({
  d,
  aspect,
  titleClass,
}: {
  d: HomepageDestination;
  aspect: string;
  titleClass: string;
}) {
  const meta = [d.tripDurationDays, genuineSeason(d.bestSeason)]
    .filter((v): v is string => Boolean(v))
    .join(" · ");

  return (
    <Link to="/destinations/$slug" params={{ slug: d.slug }} className="group block">
      <div className={`relative ${aspect} overflow-hidden rounded-lg`}>
        <img
          src={d.heroImage}
          alt={d.name}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 text-off-white">
          <p className="text-xs uppercase tracking-wider text-off-white/80"><T>{d.region}</T></p>
          <h3 className={`mt-1 font-bold ${titleClass}`}><T>{d.name}</T></h3>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-2 text-sm">
        <span className="text-foreground/70">{meta}</span>
        <span className="font-semibold text-foreground/80 group-hover:text-foreground group-hover:underline">
          <T>Plan a trip</T> <ArrowRight className="ml-0.5 inline h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
