import { SITE_ORIGIN } from "@/config/site";
import { formatUpdated, guideArticleJsonLd, guideDates } from "@/lib/seo/guideArticleJsonLd";
import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/shared/SafeImage";
import { PhotoCredit } from "@/components/shared/PhotoCredit";
import { commonsFilePage, parsePhotoCredit } from "@/lib/seo/imageCredit";
import { Thumb, SwipeRow } from "@/components/ui-kit";
import planImg from "@/assets/thumbs/plan.jpg";
import { BookingStepsStrip } from "@/components/guides/BookingStepsStrip";
import { TripSnapshot, TripQuickNav } from "@/components/destination/TripSnapshot";
import { familySnapshot } from "@/lib/data/familySnapshot";
import { ClimateAverages } from "@/components/destination/ClimateAverages";
import { ContextLinks } from "@/components/guides/GuideSections";
import { FeesFactsLine, ReservationFactsLine, SeasonalAccessLine } from "@/components/guides/ParkFacts";
import { noReservationFamily } from "@/lib/seo/families";
import { sectionReservationLink } from "@/lib/data/contextLinks";
import { GlampingStays } from "@/components/guides/GlampingStays";
import { TripEssentials } from "@/components/destination/TripEssentials";
import { accessKind } from "@/lib/data/placeChrome";
import { AffiliateNote } from "@/components/shared/AffiliateNote";
import type { TourTopic } from "@/lib/affiliates/viatorTopics";
import type { GearTopic } from "@/lib/data/tripGear";
import { guideHeroPhoto, guideShareImage, shareRendition, type GuideFamily } from "@/lib/data/guidePhotos";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { Link } from "@/components/site/LocalLink";
import { canonicalPath, destinationPath, guideByPageType, guidePath, legacyGuidePath } from "@/lib/routes/paths";
import { getDestinationGeo } from "@/lib/data/geo.functions";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { ViatorPlaceBlock } from "@/components/destination/ViatorPlaceBlock";
import { Header } from "@/components/site/Header";
import { LandingOfferCard } from "@/components/landing/LandingOfferCard";
import { getLandingBundle, type LandingBundle } from "@/lib/data/landingPages.functions";
import { getDestinationPageData, type OfferView } from "@/lib/data/destinations.functions";
import { LANDING_TYPE_LABEL, LANDING_TYPE_OFFERS } from "@/lib/data/landingTypes";
import { landingCoverAssets } from "@/lib/data/landingCoverAssets";
import { isPlaceActivityPhoto, offerPhoto, type Photo } from "@/lib/data/destinationCardPhotos";
import { InlineOfferCta } from "@/components/landing/LandingOfferCard";
import { AirportRentalsCards } from "@/components/destination/AirportRentalsCards";
import { factItems, QuickFacts, SeasonPicker, SectionBlock, seasonOf, type LandingFacts } from "@/components/landing/DecisionBlocks";
import { DESCRIPTION_MAX, TITLE_MAX, fitText } from "@/lib/seo/routeSeo";
import { landingFaqs } from "@/lib/seo/landingFaqs";
import { GuideFaq } from "@/components/guides/GuideSections";
import { PlanDeeper } from "@/components/guides/PlanDeeper";
import { NearbyPlaces } from "@/components/destination/NearbyPlaces";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { breadcrumbJsonLd, placeGuideCrumbs } from "@/lib/seo/breadcrumbs";

const BASE = SITE_ORIGIN;

// Place guides: /destinations/{country}/{region}/{place}/{guide}. Content is
// stored under the original root path (/zion-glamping), which now 301s here.
export const Route = createFileRoute("/destinations/$slug/$region/$place/$guide")({
  loader: async ({ params }) => {
    const legacy = legacyGuidePath(params.place, params.guide);
    if (!legacy) throw notFound();
    const [bundle, geo] = await Promise.all([
      getLandingBundle({ data: { path: legacy } }),
      getDestinationGeo({ data: { slug: params.place } }).catch(() => null),
    ]);
    if (!bundle || !geo) throw notFound();
    if (geo.country !== params.slug || geo.region !== params.region) {
      throw redirect({ href: `/destinations/${geo.country}/${geo.region}/${params.place}/${params.guide}`, statusCode: 301 });
    }
    const dest = await getDestinationPageData({ data: { slug: bundle.destination.slug } });
    const cats = LANDING_TYPE_OFFERS[bundle.page.pageType] ?? [];
    const slug = bundle.destination.slug;
    const tagged = dest
      ? [
          // Stay and rental offers get no shared stock photo (only activities have place-specific photos).
          ...dest.stays.map((o) => ({ o, photo: undefined as Photo | undefined })),
          ...dest.rentals.filter((o) => o.partner === "motorhome_republic").map((o) => ({ o, photo: undefined as Photo | undefined })),
          ...dest.activities.map((o, i) => ({ o, photo: offerPhoto(slug, "activity", i, undefined, dest.cardPhotos) })),
        ]
      : [];
    const picked = tagged.filter((t) => cats.includes(t.o.category)).slice(0, 6);
    const offers: OfferView[] = picked.map((t) => t.o);
    const photos: (Photo | null)[] = picked.map((t) => t.photo ?? null);
    const facts: LandingFacts = {
      bestSeason: dest?.bestSeason ?? null,
      tripDays: dest?.tripDurationDays ?? null,
      airport: dest?.airportCode ?? null,
      driveMinutes: dest?.driveMinutes ?? null,
      permitLevel: dest?.permitLevel ?? null,
      dailyBudget: dest?.avgDailyBudget ?? null,
    };
    return { bundle, offers, photos, facts, dest };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Page not found — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    }
    const { page, h1, destination, sections } = loaderData.bundle;
    const faqs = landingFaqs(page.pageType, destination.name, loaderData.facts, sections);
    // Stored titles/descriptions are reviewed content; clamp defensively so a
    // future over-long row never ships an invalid title or snippet.
    const title = fitText([page.seoTitle ?? h1], TITLE_MAX);
    const description = fitText([page.seoDescription ?? page.introContent ?? ""], DESCRIPTION_MAX);
    const url = `${BASE}${canonicalPath(page.path)}`;
    // Share image = the photo the hero shows: own cover, else the same rotated place photo the page picks.
    const { dest } = loaderData;
    const shown = loaderData.photos.flatMap((p) => (p && isPlaceActivityPhoto(p.url, destination.slug, dest?.cardPhotos) ? [p.url] : []));
    const coverImage = landingCoverAssets[page.path]
      ? `${BASE}${landingCoverAssets[page.path]}`
      : shareRendition(page.coverImage)
        ?? (dest ? guideShareImage({ ...dest, heroImage: destination.heroImage, photoCredit: destination.photoCredit }, GUIDE_PHOTO_FAMILY[page.pageType] ?? "best_time", shown) : null)
        ?? shareRendition(destination.heroImage);
    // Structured data keeps naming the page's own cover or the place photo (shown as the thumbnail).
    const articleImage = landingCoverAssets[page.path] ? `${BASE}${landingCoverAssets[page.path]}` : page.coverImage ?? destination.heroImage;
    // Passed as an object: "script:ld+json" serializes it once (a string would be double-encoded).
    const jsonLd = [
      guideArticleJsonLd({
        headline: h1, description, url, image: articleImage, sections,
        publishedAt: page.publishedAt, createdAt: page.createdAt, updatedAt: page.updatedAt,
        place: { name: destination.name, url: `${BASE}${destinationPath(destination.slug)}` },
      }),
      { "@context": "https://schema.org", ...breadcrumbJsonLd(placeGuideCrumbs(destination, LANDING_TYPE_LABEL[page.pageType] ?? "Guide", page.path)) },
      ...(faqs.length
        ? [{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }]
        : []),
    ];
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        ...(coverImage?.startsWith("https://")
          ? [
              { property: "og:image", content: coverImage },
              { name: "twitter:image", content: coverImage },
            ]
          : []),
        ...(page.indexable ? [] : [{ name: "robots", content: "noindex, follow" }]),
        { "script:ld+json": jsonLd },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: LandingPage,
  notFoundComponent: GuideNotFound,
  errorComponent: () => <p className="p-10 text-center">Something went wrong loading this guide.</p>,
});

function GuideNotFound() {
  return (
    <div className="bg-beige/30">
      <Header />
      <main className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <h1 className="font-display text-4xl text-foreground">Page not found</h1>
        <p className="mt-4 max-w-md text-sm text-muted-foreground">
          This page doesn't exist. Explore our destinations instead.
        </p>
        <Link to="/destinations" className="mt-8 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-off-white">
          All destinations
        </Link>
      </main>
      <Footer />
    </div>
  );
}

function ctaLead(pageType: string, category: string) {
  if (category === "activity") return pageType === "trip_planner" ? "Book for this day" : "Book this experience";
  if (category === "stay") return pageType === "best_time" ? "Lock in a stay for this season" : "Where to sleep";
  return "Get around";
}

// Each guide ranks the place's tours for its own topic (B1); the place page keeps the plain order.
const GUIDE_GEAR_TOPIC: Record<string, GearTopic> = { best_time: "best_time", things_to_do: "things_to_do", trip_planner: "itinerary", glamping: "glamping" };
const GUIDE_PHOTO_FAMILY: Record<string, GuideFamily> = { best_time: "best_time", things_to_do: "things_to_do", trip_planner: "trip_planner", glamping: "glamping" };
const GUIDE_TOUR_TOPIC: Record<string, TourTopic> = { best_time: "best_time", things_to_do: "things_to_do", trip_planner: "itinerary", glamping: "glamping" };

function LandingPage() {
  const { bundle, offers, photos: loaderPhotos, facts, dest } = Route.useLoaderData() as {
    dest: Awaited<ReturnType<typeof getDestinationPageData>>;
    bundle: LandingBundle; offers: OfferView[]; photos: (Photo | null)[]; facts: LandingFacts;
  };
  // Offer cards show only this place's own activity photos, never a shared stock image (also for cached loader data).
  const photos = loaderPhotos.map((p) => (p && isPlaceActivityPhoto(p.url, bundle.destination.slug, dest?.cardPhotos) ? p : null));
  const rest = offers.slice(bundle.sections.length);
  const { page, h1, sections, destination, siblings } = bundle;
  const label = LANDING_TYPE_LABEL[page.pageType] ?? "Guide";
  // Same real database date as Article.dateModified; no line when the date is unknown.
  const updated = guideDates(page).dateModified;
  const usesDestinationPhoto = !landingCoverAssets[page.path] && !page.coverImage;
  // Without a cover of its own, each guide type opens with a different stored, credited photo of this place
  // (gallery rotation, D1); the place's hero stays visible as a thumbnail because structured data names it.
  const guidePhoto = usesDestinationPhoto && dest ? guideHeroPhoto({ ...dest, heroImage: destination.heroImage, photoCredit: destination.photoCredit }, (GUIDE_PHOTO_FAMILY[page.pageType] ?? "best_time"), photos.flatMap((p) => (p ? [p.url] : []))) : null;
  const coverImage = landingCoverAssets[page.path] ?? page.coverImage ?? guidePhoto?.url ?? destination.heroImage;
  const destinationCredit = guidePhoto ? guidePhoto.credit : parsePhotoCredit(destination.photoCredit).hero;
  const photoCredit = usesDestinationPhoto
    ? destinationCredit?.creator
    : page.coverPhotoCredit;
  const photoSource = usesDestinationPhoto ? destinationCredit?.sourceUrl ?? coverImage : page.coverPhotoSource;
  const photoLicense = usesDestinationPhoto ? destinationCredit?.license : page.coverPhotoLicense;
  const placeThumb = guidePhoto && !guidePhoto.isPlaceHero ? destination.heroImage : null;
  const reservationLink = dest ? sectionReservationLink(sections, dest) : null;

  return (
    <div className="bg-beige/40">
      <Header />
      <section className={`relative ${coverImage ? "min-h-[340px] md:min-h-[420px]" : "bg-forest py-16 md:py-20"}`}>
        {coverImage && (
          <SafeImage src={coverImage} alt={`${destination.name} landscape`} className={`absolute inset-0 h-full w-full object-cover ${usesDestinationPhoto && destination.slug === "sarasota" ? "object-bottom" : ""}`} />
        )}
        {coverImage && <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/30 to-transparent" />}
        {placeThumb && <img src={placeThumb} alt={destination.name} loading="lazy" data-place-photo className="absolute right-4 top-4 z-10 h-16 w-16 rounded-full border-2 border-off-white/80 object-cover md:h-20 md:w-20" />}
        <div className={`container-page relative ${coverImage ? "flex min-h-[340px] flex-col justify-end pb-8 md:min-h-[420px]" : ""}`}>
          <Breadcrumbs crumbs={placeGuideCrumbs(destination, label, page.path)} className="mb-3 text-off-white/80" />
          <h1 className="max-w-3xl font-display text-[34px] leading-tight text-off-white md:text-[56px]">{h1}</h1>
          {updated && <p className="mt-3 text-sm text-off-white/85">Last updated: <time dateTime={updated}>{formatUpdated(updated)}</time></p>}
        </div>
      </section>
      {coverImage && photoCredit && photoSource && (
        <div className="container-page pt-2"><PhotoCredit photo={{ source: commonsFilePage(photoSource) ?? photoSource, credit: photoCredit, license: photoLicense ?? "See source" }} className="inline-block" /></div>
      )}

      {/* Answer first, booking directly below: the stored 2–3 sentence intro answers the page's question. */}
      <main>
        {page.introContent && (
          <section aria-label="Short answer" className="container-page pt-8">
            <p id="answer" className="max-w-3xl text-lg leading-relaxed text-foreground">{page.introContent}</p>
            <AffiliateNote className="mt-3 max-w-3xl" />
          </section>
        )}
        {/* The place's own monthly climate averages (NASA POWER): in full right after the answer on best-time guides. */}
        {page.pageType === "best_time" && dest?.climate && <div className="container-page pt-4"><ContextLinks links={[{ to: "#climate", label: `Monthly climate averages for ${destination.name}` }]} /></div>}
        {page.pageType === "best_time" && dest?.climate && <div className="container-page pt-8"><ClimateAverages name={destination.name} climate={dest.climate} country={dest.countryCode ?? null} /></div>}
        {/* Official park facts (scripts/park-facts): seasonal closures on best-time; reservation + fee lines on itinerary / things-to-do. */}
        {dest?.parkFacts && page.pageType === "best_time" && <div className="container-page pt-6"><SeasonalAccessLine view={dest.parkFacts} /></div>}
        {dest?.parkFacts && (page.pageType === "trip_planner" || page.pageType === "things_to_do") && (
          <div data-park-facts-lines className="container-page space-y-3 pt-6">
            <ReservationFactsLine view={dest.parkFacts} guidePath={noReservationFamily(dest).linkable ? noReservationFamily(dest).path : null} />
            {page.pageType === "things_to_do" && <FeesFactsLine view={dest.parkFacts} />}
          </div>
        )}
        <div id="trip-booking" className="container-page pt-4"><BookingStepsStrip slug={destination.slug} name={destination.name} airportCode={facts.airport} compact /></div>
        <TripSnapshot trip={{ airportCode: facts.airport, driveMinutes: facts.driveMinutes, tripDurationDays: facts.tripDays, bestSeason: facts.bestSeason, permitLevel: facts.permitLevel }} items={page.pageType === "trip_planner" && dest ? familySnapshot("itinerary", dest) : page.pageType === "best_time" && dest ? familySnapshot("best_time", dest) : undefined} compact /><TripQuickNav />

      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article id="trip-plan" className="min-w-0 space-y-8 [overflow-wrap:anywhere]">
          {page.pageType === "best_time" && <SeasonPicker sections={sections} />}
          {sections.map((s, i) => {
            const o = offers[i];
            const season = seasonOf(s);
            return (
              <div key={s.heading} id={season ? `season-${season.name.toLowerCase()}` : undefined} className="scroll-mt-24">
                <SectionBlock
                  section={s}
                  index={i}
                  cta={o ? <InlineOfferCta offer={o} destinationSlug={destination.slug} photo={photos[i] ?? undefined} lead={ctaLead(page.pageType, o.category)} /> : undefined}
                />
                {/* D5: the first section that mentions booking ahead (reservations, permits, a summit road) links once to the no-reservation guide. */}
                {reservationLink?.index === i && <ContextLinks links={[reservationLink.link]} className="mt-3" />}
              </div>
            );
          })}

          {/* F1: the glamping guide shows real, configured stay partners as labelled search results. */}
          {page.pageType === "glamping" && <GlampingStays name={destination.name} slug={destination.slug} />}

          {/* Compact climate table on itinerary, things-to-do and glamping guides. */}
          {page.pageType !== "best_time" && dest?.climate && <ClimateAverages name={destination.name} climate={dest.climate} country={dest.countryCode ?? null} compact />}

          {rest.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-2xl text-foreground">More ways to book {destination.name}</h2>
              <div className="travel-card-row sm:grid-cols-2 xl:grid-cols-3">
                {rest.map((o, j) => (
                  <LandingOfferCard key={o.id} offer={o} destinationSlug={destination.slug} photo={photos[sections.length + j] ?? undefined} />
                ))}
              </div>
            </section>
          )}
          {(() => {
            const faqs = landingFaqs(page.pageType, destination.name, facts, sections);
            return faqs.length > 0 ? (
              <section id="faq" className="scroll-mt-24">
                <h2 className="mb-4 font-display text-2xl text-foreground">Quick answers about {destination.name}</h2>
                <GuideFaq faqs={faqs} />
              </section>
            ) : null;
          })()}
          <section>
            <h2 className="mb-4 font-display text-2xl text-foreground">Airport car & SUV rentals</h2>
            <div className="travel-card-row sm:grid-cols-2"><AirportRentalsCards slug={destination.slug} airportCode={facts.airport} /></div>
          </section>
          <ViatorPlaceBlock slug={destination.slug} name={destination.name} topic={GUIDE_TOUR_TOPIC[page.pageType]} terms={page.pageType === "trip_planner" ? (dest?.travelPlan?.days.flatMap((d) => d.stops.map((s) => s.name)) ?? []) : undefined} />
        </article>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-forest p-5 text-off-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-off-white/70">Your trip planner</p>
            <ul className="mt-3 space-y-2.5">
              {factItems(facts).map((f) => (
                <li key={f.label} className="flex items-start gap-2 text-sm">
                  <Thumb src={planImg} size={32} />
                  <span><span className="text-off-white/70">{f.label}:</span> {f.value}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/destinations/$slug"
              params={{ slug: destination.slug }}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-md bg-card px-4 py-3 text-center text-xs font-semibold text-forest"
            >
              Build my {destination.name} plan <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <p className="mt-2 text-center text-[10px] text-off-white/60">Stays, rentals, budget, road trip map & gear</p>
          </div>
          {siblings.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-deep">More guides</p>
              <ul className="mt-3 space-y-2">
                {siblings.map((s) => (
                  <li key={s.path}>
                    <Link
                      to={(() => { const g = guideByPageType(s.pageType); return g ? guidePath(destination.slug, g.segment) : canonicalPath(s.path); })()}
                      className="text-sm font-medium text-foreground hover:underline"
                    >
                      {LANDING_TYPE_LABEL[s.pageType] ?? s.pageType}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
      {/* Links to the place, its region hub, the place's other guides and the nearest places. */}
      {dest && <div className="container-page pb-8"><PlanDeeper dest={dest} landingLinks={siblings} current="landing" currentPath={page.path} climateOnPage={!!dest.climate} /></div>}
      {dest && dest.similar.length > 0 && <div className="container-page pb-10"><NearbyPlaces name={destination.name} places={dest.similar} /></div>}
      <div className="container-page pb-14"><TripEssentials context={{ slug: destination.slug, name: destination.name, places: [destination], topic: `${h1} ${page.introContent ?? ""} ${sections.map(s => s.heading).join(" ")}` }} climate={dest?.climate} access={dest ? accessKind(dest.slug, dest.accessType) : undefined} topic={GUIDE_GEAR_TOPIC[page.pageType] ?? "place"} /></div>
      </main>
      <Footer />
    </div>
  );
}
