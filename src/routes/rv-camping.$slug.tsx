import { T, useLocale } from "@/lib/i18n";
import { DailyRoutes } from "@/components/guides/DailyRoutes";
import type * as React from "react";
import { deAlternates } from "@/lib/i18n/deTemplate";
import { Thumb, SwipeRow } from "@/components/ui-kit";
import roadImg from "@/assets/thumbs/road.jpg";
import planImg from "@/assets/thumbs/plan.jpg";
import flightImg from "@/assets/thumbs/flight.jpg";
import carImg from "@/assets/thumbs/car.jpg";
import { BookingStepsStrip } from "@/components/guides/BookingStepsStrip";
import { TripSnapshot, TripQuickNav } from "@/components/destination/TripSnapshot";
import { estimateFor } from "@/lib/data/servicePhotos";
import { formatPrice, formatStoredPrice, priceUnit } from "@/lib/format/price";
import { accessKind } from "@/lib/data/placeChrome";
import { guideHeroPhoto, guideShareImage } from "@/lib/data/guidePhotos";
import { familySnapshot } from "@/lib/data/familySnapshot";
import { TripEssentials } from "@/components/destination/TripEssentials";
import { Link } from "@/components/site/LocalLink";
import { createFileRoute, notFound, useLoaderData } from "@tanstack/react-router";
import { ViatorPlaceBlock } from "@/components/destination/ViatorPlaceBlock";
import { Caravan, Clock, Tent } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { RouteCard } from "@/components/flydrive/FlyDriveSections";
import { HarvestHostsCard } from "@/components/destination/HarvestHostsCard";
import { PartnerPhotoCard } from "@/components/destination/PartnerPhotoCard";
import { AirportRentalsCards } from "@/components/destination/AirportRentalsCards";
import { ContextLinks, FullGuideLink, GuideFaq, GuideHero, GuideSection, HeroChip, ReservationLine, ReservationPanel } from "@/components/guides/GuideSections";
import { campgroundSentences, isCampgroundNote, oneLine } from "@/lib/data/reservationText";
import { CampgroundFactsTable, ReservationFactsLine } from "@/components/guides/ParkFacts";
import { campgroundHeading } from "@/lib/data/parkFacts";
import { bestTimeGuideLink, noReservationLink } from "@/lib/data/contextLinks";
import { noReservationFamily } from "@/lib/seo/families";
import { getDestinationPageData } from "@/lib/data/destinations.functions";
import { getLandingLinksForDestination } from "@/lib/data/landingPages.functions";
import { placeGuideCrumbs } from "@/lib/seo/breadcrumbs";
import { PlanDeeper } from "@/components/guides/PlanDeeper";
import { getDestinationAnswers } from "@/lib/data/destinationAnswers";
import { partnerLabel } from "@/lib/affiliates/compliance";
import { SITE, formatDriveShort } from "@/lib/seo/flyDrive";
import { destGuideJsonLd, jsonLdScript, reservationNote, rvFaqs } from "@/lib/seo/guides";
import { rvCampingFamily } from "@/lib/seo/families";
import { guideSearchDescription, rvCampingTitle } from "@/lib/seo/guidesSeo";
import { AnswerLead } from "@/components/guides/AnswerLead";
import { rvAnswer } from "@/lib/seo/familyAnswers";

const CAMP_PARTNERS = new Set(["campspot", "roverpass"]);

const loadPage = async ({ params }: { params: { slug: string } }) => {
  const dest = await getDestinationPageData({ data: { slug: params.slug } }).catch(() => null);
  if (!dest || !rvCampingFamily(dest).exists) throw notFound();
  const landingLinks = await getLandingLinksForDestination({ data: { destinationId: dest.id } }).catch(() => []);
  return { dest, landingLinks, faqs: rvFaqs(dest), url: `${SITE}/rv-camping/${dest.slug}` };
};

export const Route = createFileRoute("/rv-camping/$slug")({
  loader: loadPage,
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Unavailable — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    const { dest, faqs, url } = loaderData;
    const title = rvCampingTitle(dest);
    const description = guideSearchDescription(dest, "rv-camping");
    // Same photo as the hero this guide shows, in a share-sized rendition.
    const img = guideShareImage(dest, "rv_camping");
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
      scripts: [{ type: "application/ld+json", children: jsonLdScript(destGuideJsonLd({ ...dest, faqs, url, label: "RV & camping", title })) }],
    };
  },
  component: Page,
  errorComponent: () => <div className="container-page py-20">This guide could not load. Please try again.</div>,
  notFoundComponent: () => <div className="container-page py-20">This guide does not exist.</div>,
});

export function Page(): React.ReactElement {
  const { dest, faqs, landingLinks } = (useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadPage>>);
  const camps = dest.stays.filter((o) => o.partner && CAMP_PARTNERS.has(o.partner) && o.externalUrl).slice(0, 3);
  const rentals = dest.rentals.filter((o) => o.partner === "motorhome_republic" && o.externalUrl).slice(0, 3);
  const plan = dest.travelPlan;
  const locale = useLocale();
  const hero = guideHeroPhoto(dest, "rv_camping");
  const lang = locale === "de" ? "de" : "en";
  const roadTips = plan?.intel.filter((t) => t.text && (t.kind === "fuel" || t.kind === "signal" || t.kind === "parking")) ?? [];
  const note = reservationNote(dest);
  const reviewed = getDestinationAnswers(dest.slug)?.reservation;
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <GuideHero
          image={hero?.url ?? ""} credit={hero?.credit} placePhoto={hero && !hero.isPlaceHero ? { url: dest.heroImage, alt: dest.name } : undefined}
          kicker="RV & camping guide"
          title={`${dest.name} by RV`}
          crumbs={placeGuideCrumbs(dest, "RV & camping", `/rv-camping/${dest.slug}`)}
        >
          <HeroChip image={roadImg}>{formatDriveShort(dest.driveMinutes ?? 0)} from {dest.airportCode}</HeroChip>
          <HeroChip image={roadImg}>Camping score {dest.campingScore}/10</HeroChip>
        </GuideHero>
        <AnswerLead lines={rvAnswer(dest, lang)} disclosure />
        <TripSnapshot trip={dest} items={familySnapshot("rv_camping", { ...dest, campgrounds: camps.length, rvRentals: rentals.length })} /><TripQuickNav />
        <div id="trip-booking" className="container-page py-6"><BookingStepsStrip slug={dest.slug} name={dest.name} airportCode={dest.airportCode} /></div>
        <div id="trip-plan" />
        <section className="container-page py-6"><RouteCard dest={dest} /></section>

        {plan && (plan.vehicle || roadTips.length > 0) && (
          <GuideSection title="Vehicle & road notes">
            <div className="grid gap-4 md:grid-cols-3">
              {plan.vehicle && <div className="border-l-2 border-primary bg-sand/40 p-6 md:col-span-3 md:p-8">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><Thumb src={carImg} size={40} /> Which vehicle</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground/85"><T>{plan.vehicle}</T></p>
              </div>}
              {roadTips.map((t) => (
                <div key={t.kind} className="rounded-lg border border-border bg-card p-6">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground"><T>{t.kind}</T></p>
                  <p className="mt-2 font-display text-lg font-semibold text-foreground"><T>{t.title}</T></p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground"><T>{t.text}</T></p>
                </div>
              ))}
            </div>
          </GuideSection>
        )}

        {/* Only campground facts go under "Campground reservations"; any other reservation (e.g. a summit-road
            vehicle permit) is one line with a link to the place's no-reservation guide, never the full callout. */}
        {/* Official campground facts (season, reservation system/window, RV limits, hookups) replace the stored note when
            they exist; any non-campground reservation (e.g. a summit-road vehicle permit) stays a sourced one-liner. */}
        {dest.parkFacts && dest.parkFacts.campgrounds.length > 0 ? (
          <>
            {/* park-facts-wave2-data: these campgrounds are only what the park's own pages list (never a
                verified park-wide total), so the intro says exactly that rather than implying a bigger
                list exists. park-facts-wave3c: campgroundHeading picks the sentence that matches where
                these campgrounds are actually sourced from -- never claims Recreation.gov for
                Denali/Everglades/Mesa Verde's NPS-page-only campgrounds. */}
            <GuideSection title="Campgrounds" intro={`${campgroundHeading(dest.parkFacts.campgrounds)}.`}>
              <CampgroundFactsTable view={dest.parkFacts} />
            </GuideSection>
            {dest.parkFacts.reservations.length > 0 && <section className="container-page pb-6"><ReservationFactsLine view={dest.parkFacts} guidePath={noReservationFamily(dest).linkable ? noReservationFamily(dest).path : null} /></section>}
          </>
        ) : note && isCampgroundNote(note) ? (
          <GuideSection title="Campground reservations">
            <ReservationPanel headline={null} note={campgroundSentences(note)} sourceUrl={reviewed?.sourceUrl ?? dest.permitSourceUrl} />
          </GuideSection>
        ) : note && oneLine(reviewed ? null : dest.permitHeadline, note) ? (
          <section className="container-page pb-6"><ReservationLine text={oneLine(reviewed ? null : dest.permitHeadline, note)!} guidePath={noReservationFamily(dest).linkable ? noReservationFamily(dest).path : null} sourceUrl={reviewed?.sourceUrl ?? dest.permitSourceUrl} /></section>
        ) : null}
        {/* D5: RV planners also need the entry rules and the season. */}
        <section className="container-page pb-6"><ContextLinks links={[noReservationLink(dest), bestTimeGuideLink(landingLinks, dest.name)]} /></section>

        {rentals.length > 0 && (
          <GuideSection title="2 · Choose a motorhome or campervan" intro="Fleet rentals from established depots. Compare pick-up cities against your flight.">
            <div className="travel-card-row sm:grid-cols-2 lg:grid-cols-3">
              {rentals.map((o, i) => {
                return <PartnerPhotoCard key={o.id} brand="Motorhome Republic" icon={<Caravan className="h-6 w-6" />} title={o.title} href={o.externalUrl ?? ""} detail={o.whyRecommended ?? undefined} price={formatStoredPrice(o.priceDisplay, locale, "day") ?? formatPrice(estimateFor("motorhome", dest.slug), locale)} cta="Compare RV & campervan rates" />;
              })}
            </div>
          </GuideSection>
        )}

        <GuideSection title="Prefer a car and campground trip?">
          <div className="travel-card-row sm:grid-cols-2"><AirportRentalsCards slug={dest.slug} airportCode={dest.airportCode} /></div>
        </GuideSection>
        <GuideSection title={`3 · Where to park the rig near ${dest.name}`} intro="Private campgrounds and RV parks outside the park, plus overnight stops for members.">
          <div className="travel-card-row sm:grid-cols-2 lg:grid-cols-3">
            {camps.map((o, i) => {
              return <PartnerPhotoCard key={o.id} brand={partnerLabel(o.partner) ?? "Partner"} icon={<Tent className="h-6 w-6" />} title={o.title} href={o.externalUrl ?? ""} detail={o.whyRecommended ?? undefined} cta="Check campground availability" price={formatStoredPrice(o.priceDisplay, locale, "night") ?? (o.priceValue != null ? formatPrice({ kind: "estimate", amount: o.priceValue, unit: priceUnit(o.priceUnit ?? "night") }, locale) : undefined)} />;
            })}
          </div>
          <div className="mt-6"><HarvestHostsCard destinationName={dest.name} /></div>
        </GuideSection>

        <DailyRoutes dest={dest} />
        <section className="container-page pb-6"><ViatorPlaceBlock slug={dest.slug} name={dest.name} topic="rv_camping" /></section>
        <section className="container-page py-10"><TripEssentials context={{ slug: `rv-${dest.slug}`, name: dest.name, places: [dest], mode: "camping" }} climate={dest.climate} access={accessKind(dest.slug, dest.accessType)} topic="rv_camping" /></section>
        <GuideSection title="Quick answers"><GuideFaq faqs={faqs} /></GuideSection>
        <section className="container-page pb-16"><FullGuideLink slug={dest.slug} name={dest.name} /><div className="mt-8"><PlanDeeper dest={dest} landingLinks={landingLinks} current="rv-camping" /></div></section>
      </main>
      <Footer />
    </div>
  );
}
