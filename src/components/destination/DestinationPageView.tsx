import { T, tp as tpFor, useLocale, useTp } from "@/lib/i18n";
import { destinationShortAnswer } from "@/lib/seo/destinationAnswer";
import { TripSnapshot } from "@/components/destination/TripSnapshot";
import { BookingPathNav } from "@/components/destination/BookingPath";
import { trackBookingPath } from "@/lib/bookingPath";
import { AffiliateNote } from "@/components/shared/AffiliateNote";
import { accessKind, answerChips, climateChips, heroSubtitle, oddLastSpan, planAndBookLabel, vehicleBlocks } from "@/lib/data/placeChrome";
import { formatPrice, priceUnit } from "@/lib/format/price";
import { offerCtaLabel } from "@/lib/affiliates/ctaLabel";
import { SafeImage } from "@/components/shared/SafeImage";
import { PhotoCredit } from "@/components/shared/PhotoCredit";
import { PlaceCard, SwipeRow, Thumb } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import planImage from "@/assets/thumbs/plan.jpg";
import carImage from "@/assets/thumbs/car.jpg";
import stayImage from "@/assets/thumbs/stay.jpg";
import gearImage from "@/assets/thumbs/gear.jpg";
import roadImage from "@/assets/thumbs/road.jpg";
import mapImage from "@/assets/thumbs/map.jpg";
import { TripEssentials } from "@/components/destination/TripEssentials";
import { estimateFor, hasEstimate } from "@/lib/data/servicePhotos";
import { Link } from "@/components/site/LocalLink";
import { VrboExpediaItems } from "@/components/destination/VrboSearchWidget";
import { HarvestHostsOffer, HARVEST_HOSTS_URL } from "@/components/destination/HarvestHostsCard";
import { TourTicketItems } from "@/components/destination/TravelpayoutsCards";
import { tpLink } from "@/lib/affiliates/travelpayouts";
import { airportRentalsLink } from "@/lib/affiliates/webjet";
import { GetYourGuideWidget } from "@/components/destination/PartnerWidget";
import { ViatorPlaceBlock } from "@/components/destination/ViatorPlaceBlock";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Coffee,
  CreditCard,
  DollarSign,
  Fuel,
  Heart,
  Hotel,
  Luggage,
  Map,
  MapPin,
  Mountain,
  Navigation,
  Ruler,
  Shield,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Star,
  Sun,
  Tent,
  Trees,
  Truck,
  Users,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { VehicleChooser, VEHICLE_PILOT_SLUGS, type VehiclePick } from "@/components/destination/VehicleChooser";
import { ClientOnly } from "@tanstack/react-router";
import { BookingStepsStrip } from "@/components/guides/BookingStepsStrip";
import { ArrivalAlternatives } from "@/components/destination/ArrivalAlternatives";
import { JumpBar, TripRadar, formatDrive } from "@/components/destination/TripRadar";
import { TravelFlow, LocalIntel } from "@/components/destination/TravelFlow";
import { TopShowcase } from "@/components/destination/TopShowcase";
import { DestinationAnswers } from "@/components/destination/DestinationAnswers";
import { NearbyPlaces } from "@/components/destination/NearbyPlaces";
import { ClimateAverages } from "@/components/destination/ClimateAverages";
import { OfficialInformation } from "@/components/destination/OfficialInformation";
import { OfficialAlerts } from "@/components/destination/OfficialAlerts";
import { InsideThePark } from "@/components/destination/InsideThePark";
import { isTrustPilot, isLeanLayout } from "@/lib/data/placePilot";
import { factDate, entranceFeeDisplay } from "@/lib/data/parkFacts";

const RoadTripMap = lazy(() => import("@/components/destination/RoadTripMap"));

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getDestinationPageData,
  type DestinationView,
  type OfferView,
} from "@/lib/data/destinations.functions";
import { useTrackedRedirect } from "@/components/destination/useTrackedRedirect";
import { outboundLinkTitle } from "@/lib/affiliates/compliance";
import { saveTripPlan } from "@/lib/plans/savePlan.functions";
import { getCapturedEmail, setCapturedEmail } from "@/lib/plans/session";
import { type LandingLink } from "@/lib/data/landingPages.functions";
import { PlanDeeper } from "@/components/guides/PlanDeeper";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { destinationCrumbs, type Crumb } from "@/lib/seo/breadcrumbs";
import { type Photo } from "@/lib/data/destinationCardPhotos";
import { ROAD_PREPARATION_PARTNERS, preparationLink } from "@/lib/affiliates/travelpayouts";
import { commonsFilePage, parsePhotoCredit } from "@/lib/seo/imageCredit";
import { isFerryDestination, isNonRoadDestination } from "@/lib/data/destinationAccess";
import { CANADA_PRICE_BASIS } from "@/lib/data/canadaPricing";
import { vehiclePriceSources } from "@/lib/data/vehiclePricing";
import { genuineSeason } from "@/lib/seo/season";


/* =========================================================
   PAGE
   Flow: Stay -> Rent -> Explore -> Prepare -> Go
========================================================= */
export function DestinationPageView({ dest, landingLinks, crumbs }: { dest: DestinationView; landingLinks: LandingLink[]; crumbs?: Crumb[] }) {
  const tp = useTp();
  const nonRoad = isNonRoadDestination(dest.slug, dest.accessType);
  const ferryAccess = isFerryDestination(dest.slug, dest.accessType);
  const pilot = isTrustPilot(dest.slug);
  // Lean, vehicle-first layout: every place in every country (owner decisions 2026-12-16).
  const lean = isLeanLayout(dest.slug, dest.countryCode);
  return (
    <div className="has-booking-path bg-beige/40">
      <Header />

      <Hero dest={dest} crumbs={crumbs} />
      <TripSnapshot trip={dest} compact />
      {/* One booking path: sticky bar on desktop, bottom bar on phones (flights → vehicle → stays → tours → gear). */}
      <BookingPathNav road={!nonRoad} gear={!lean} />

      {/* Order: answer card → showcase (vehicles or how to get there + top tour) → know before you go → booking path → flights → more vehicles → itinerary → map → stays → tours → budget/prep → gear */}
      <main className="container-page max-w-[1200px] space-y-12 py-5 md:space-y-16 md:py-6">
        <ShortAnswer dest={dest} />
        <TopShowcase dest={dest} />

        <section id="trip-plan" aria-label={tp("Know before you go")} className="scroll-mt-40 space-y-8">
          <OfficialAlerts slug={dest.slug} />
          {dest.travelPlan && <LocalIntel plan={dest.travelPlan} {...(pilot && dest.officialPlace ? { omit: ["access"] } : {})} />}
          <DestinationAnswers dest={dest} />
        </section>

        <div id="trip-booking" className="scroll-mt-40"><BookingStepsStrip slug={dest.slug} name={dest.name} airportCode={dest.airportCode} anchors access={accessKind(dest.slug, dest.accessType)} gear={!lean} /></div>
        {/* Full-size flight card (single instance); the booking path's Flights item scrolls here. */}
        <div id="trip-flights" className="scroll-mt-40 space-y-4"><TripRadar dest={dest} /><ArrivalAlternatives arrival={dest.arrival} /></div>

        {!nonRoad && <RentBeforeYouGo dest={dest} />}

        <div className="space-y-12 md:space-y-16">
          {dest.travelPlan ? <TravelFlow name={dest.name} plan={dest.travelPlan} airportCode={dest.airportCode} nudges region={dest.region} slug={dest.slug} storedPoints={dest.dayRoutePoints} {...(pilot ? { suggestedStay: dest.tripDurationDays } : {})} /> : <TripFlow dest={dest} />}
          <RoadTrip dest={dest} />
        </div>

        <ClimateAverages name={dest.name} climate={dest.climate} country={dest.countryCode ?? null} />
        <OfficialInformation data={dest.officialPlace} placeName={dest.name} {...(pilot ? { parkFacts: dest.parkFacts ?? null } : {})} />

        <TopStays dest={dest} />

        {/* Tours & services — one section */}
        <section id="trip-tours" className="scroll-mt-40">
          <ThingsToDo dest={dest} />
        </section>

        {/* Budget + preparation: equal panels, never sticky (prevents overlap) */}
        <div className={`grid gap-6 md:items-stretch ${(dest.countryCode ?? "us") === "us" ? "md:grid-cols-2" : ""}`}>
          {/* Budget estimates exist only for US places; elsewhere the panel would be empty. */}
          {(dest.countryCode ?? "us") === "us" && <TripCosts dest={dest} />}
          <TravelServices dest={dest} />
        </div>

        {/* Lean layout: no gear picks on the place page (owner decisions 2026-12-11 and 2026-12-16: outside the site's purpose). */}
        {!lean && <TripEssentials context={{ slug: dest.slug, name: dest.name, places: [dest] }} climate={dest.climate} access={accessKind(dest.slug, dest.accessType)} />}

        <PlanDeeper dest={dest} landingLinks={landingLinks} current="destination" climateOnPage={!!dest.climate} />

        <NearbyPlaces name={dest.name} places={dest.similar} />
        {pilot && <FactsChecked dest={dest} />}
        <FinalCta dest={dest} />
      </main>

      <Footer />
    </div>
  );
}


/* =========================================================
   1 — HERO
========================================================= */
function Hero({ dest, crumbs }: { dest: DestinationView; crumbs?: Crumb[] }) {
  const credit = parsePhotoCredit(dest.photoCredit).hero;
  const source = credit?.sourceUrl ?? commonsFilePage(dest.heroImage);

  const locale = useLocale();
  const stats: { label: string; value: string; raw?: boolean }[] = [];
  const season = genuineSeason(dest.bestSeason);
  if (season) stats.push({ label: "Best time", value: season });
  // No verified season: show the warmest and driest months from the climate averages (never a "best time").
  else for (const c of climateChips(dest.climate, locale, dest.countryCode === "us")) stats.push({ label: c.label, value: c.value, raw: true });
  if (dest.tripDurationDays) stats.push({ label: "Duration", value: dest.tripDurationDays });
  // Lean layout: the stored daily budget and the two scores have no source, so they are not shown.
  const sourcedOnly = isLeanLayout(dest.slug, dest.countryCode);
  if (!sourcedOnly && dest.avgDailyBudget != null)
    stats.push({ label: "Est. budget · USD", value: `US$${dest.avgDailyBudget} / day` });
  if (!sourcedOnly && dest.scenicScore != null)
    stats.push({ label: "Scenic score", value: `${dest.scenicScore} / 10` });
  if (!sourcedOnly && dest.campingScore != null)
    stats.push({ label: "Camping score", value: `${dest.campingScore} / 10` });

  return (
    <section className="relative isolate overflow-hidden">
      <SafeImage
        src={dest.heroImage}
        alt={dest.name}
        className={`absolute inset-0 h-full w-full object-cover ${dest.slug === "sarasota" ? "object-bottom" : ""}`}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-ink/20" />
      {credit && source && <PhotoCredit photo={{ source, credit: credit.creator, license: credit.license }} />}

      <div className="container-page relative grid gap-8 py-8 md:py-10">
        <div className="text-off-white">
          <Breadcrumbs crumbs={crumbs ?? destinationCrumbs(dest)} className="text-off-white/75" />

          <h1 className="mt-4 max-w-2xl font-display text-4xl leading-[1.05] md:text-5xl">
            <T>{dest.name}</T>
            <span className="mt-2 block font-sans text-lg font-medium text-off-white/80 md:text-xl">{heroSubtitle(accessKind(dest.slug, dest.accessType), locale, vehicleBlocks(dest.slug, dest.accessType))}</span>
          </h1>
          <p className="mt-3 line-clamp-2 max-w-lg text-base text-off-white/85 md:line-clamp-none"><T>{dest.tagline}</T></p>

          {stats.length > 0 && (
            <dl className="mt-5 hidden flex-wrap gap-x-10 gap-y-4 md:flex">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-off-white/60">
                    {s.raw ? s.label : <T>{s.label}</T>}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-off-white">{s.raw ? s.value : <T>{s.value}</T>}</dd>
                </div>
              ))}
            </dl>
          )}

        </div>

      </div>
    </section>
  );
}

// Card imagery comes from remote sources that can 404; fall back to a neutral
// surface instead of showing a broken-image glyph inside a premium card.
function CardImg({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // An image streamed during SSR can already have errored before React
  // attaches onError, so re-check the decoded state once on mount.
  useEffect(() => {
    const el = ref.current;
    if (el?.complete && el.naturalWidth === 0) setFailed(true);
  }, [src]);

  if (!src || failed) {
    return <div className={`${className ?? ""} bg-beige`} aria-hidden />;
  }
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/* =========================================================
   SHARED — offer helpers
========================================================= */
function PriceTag({
  offer,
  fallbackUnit,
  destinationSlug,
  className = "font-serif text-lg font-semibold text-foreground",
  estimateKey,
}: {
  offer: OfferView;
  fallbackUnit: string;
  destinationSlug: string;
  className?: string;
  /** Text matched against the typical-rate table instead of the offer's own wording (trust pilot: an "RV park" is a campsite, not an RV rental). */
  estimateKey?: string;
}) {
  const locale = useLocale();
  // Stored offer prices are not live partner quotes: they use the estimate wording, with the currency.
  if (offer.priceValue != null) return <span className={className}>{formatPrice({ kind: "estimate", amount: offer.priceValue, unit: priceUnit(offer.priceUnit ?? fallbackUnit) }, locale)}</span>;
  // A stored display price: "$38" → the shared format; wording such as "Free" stays as stored.
  const shown = offer.priceDisplay?.match(/^\s*(?:US)?\$\s?(\d+(?:\.\d+)?)\s*$/);
  if (shown) return <span className={className}>{formatPrice({ kind: "estimate", amount: Number(shown[1]) }, locale)}</span>;
  if (offer.priceDisplay && !/\d/.test(offer.priceDisplay)) return <span className={className}><T>{offer.priceDisplay}</T></span>;
  return <span className="text-xs font-normal text-muted-foreground">{formatPrice(estimateFor(estimateKey ?? `${offer.title ?? ""} ${offer.subcategory ?? ""} ${offer.partner ?? ""}`, destinationSlug), locale)}</span>;
}

// The single, consistent commercial CTA used by every offer card on the page.
function OfferCta({
  offer,
  label,
  destinationSlug,
  size = "md",
}: {
  offer: OfferView;
  label: string;
  destinationSlug: string;
  size?: "sm" | "md";
}) {
  const { handleClick, pending } = useTrackedRedirect(offer, destinationSlug);
  const pad = size === "sm" ? "px-4 text-xs" : "px-4 text-sm";

  if (!offer.externalUrl) {
    return (
      <span
        title="Not bookable yet"
        className={`rounded-full border border-border bg-muted ${pad} font-semibold text-muted-foreground`}
      >
        <T>Coming soon</T>
      </span>
    );
  }

  return (
    <span className="flex w-full flex-col items-stretch gap-1.5">
      <a
        href={offer.externalUrl}
        target="_blank"
        rel={offer.network === "awin" ? "sponsored nofollow noopener noreferrer" : offer.partner === "rei" ? "nofollow noopener noreferrer" : "noopener noreferrer"}
        title={outboundLinkTitle(offer.partner, offer.externalUrl, offer.network === "awin")}
        onClick={handleClick}
        aria-disabled={pending}
        className={`inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-md bg-primary ${pad} text-center font-semibold text-primary-foreground transition hover:bg-primary/90 ${
          pending ? "pointer-events-none opacity-70" : ""
        }`}
      >
        <T>{label}</T>
        <ArrowRight className="h-3.5 w-3.5" />
      </a>
    </span>
  );
}

/** Under-map compact partner link: same target and click tracking as the full stay card it replaces on lean pages. */
function CompactStayLink({ offer, destinationSlug }: { offer: OfferView; destinationSlug: string }) {
  const o = offer.partner === "harvest_hosts" ? { ...offer, externalUrl: HARVEST_HOSTS_URL, network: "awin" } : offer;
  const { handleClick, pending } = useTrackedRedirect(o, destinationSlug);
  if (!o.externalUrl) return null;
  return (
    <a href={o.externalUrl} target="_blank" data-compact-stay={offer.partner ?? undefined}
      rel={o.network === "awin" ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer"}
      title={outboundLinkTitle(o.partner, o.externalUrl, o.network === "awin")} onClick={handleClick} aria-disabled={pending}
      className={`grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-beige/40 px-3 py-2.5 text-xs text-foreground/80 hover:bg-muted ${pending ? "pointer-events-none opacity-70" : ""}`}>
      <span className="truncate"><T>{offer.title}</T></span>
      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
    </a>
  );
}

function SectionHeader({ title, action, id, step }: { title: string; action?: ReactNode; id?: string; step?: number }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3" id={id}>
      <h2 className="flex min-w-0 items-center gap-3 font-display text-[26px] leading-tight text-foreground md:text-[36px]">
        {step && <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-sans text-sm font-semibold text-primary-foreground">{step}</span>}
        <span className="min-w-0"><T>{title}</T></span>
      </h2>
      {action}
    </div>
  );
}

function TextLink({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex cursor-default items-center gap-1 text-xs font-semibold text-foreground/70">
      {children}
      <ArrowRight className="h-3.5 w-3.5" />
    </span>
  );
}

/* =========================================================
   2 — WHERE YOU'LL WANT TO SLEEP
========================================================= */
const BEST_FOR_BY_SUBCATEGORY: Record<string, string> = {
  campground: "Tent camping",
  glamping: "Comfort in nature",
  cabin: "Privacy & cooler nights",
  "rv park": "RV travelers",
  rv_park: "RV travelers",
  hotel: "Easy access",
  lodge: "First-time visitors",
};

function bestForLine(offer: OfferView): string {
  const key = offer.subcategory?.trim().toLowerCase();
  return (key && BEST_FOR_BY_SUBCATEGORY[key]) || "Most travelers";
}


/** Lean layout: these partners keep compact tracked links in "Stays near the end of your drive" under the map (CompactStayLink), so their cards are not repeated here. */
const PILOT_HIDDEN_STAY_PARTNERS = ["harvest_hosts", "campspot", "roverpass"];
function TopStays({ dest }: { dest: DestinationView }) {
  const stays = useMemo(() => (isLeanLayout(dest.slug, dest.countryCode) ? dest.stays.filter((s) => !PILOT_HIDDEN_STAY_PARTNERS.includes(s.partner ?? "")) : dest.stays), [dest]);
  const cats = useMemo(
    () =>
      Array.from(
        new Set(stays.map((s) => s.subcategory).filter((c): c is string => Boolean(c))),
      ),
    [stays],
  );
  const [tab, setTab] = useState("All");
  const filtered = tab === "All" ? stays : stays.filter((s) => s.subcategory === tab);
  const pick = filtered[0];
  const rest = filtered.slice(1, 4);
  // Stay cards never reuse the shared illustrative photo set (it showed the same cabin/hotel on every page);
  // no place-specific stay photos are stored, so stay cards render as text cards with a fixed-height band.
  return (
    <section id="stays" className="scroll-mt-40">
      <SectionHeader
        step={3}
        title="Where you'll want to sleep"
        
      />

      {isTrustPilot(dest.slug) && <InsideThePark view={dest.parkFacts} />}
      {isTrustPilot(dest.slug) && dest.parkFacts && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground"><T>Outside the park</T></p>}

      <div className={stays.length ? "flex flex-wrap items-center gap-2" : "hidden"}>
        {["All", ...cats].map((c) => (
          <Button
            variant="outline"
            key={c}
            onClick={() => setTab(c)}
            className={
              "rounded-full px-4 py-1.5 text-xs font-medium transition " +
              (tab === c
                ? "bg-ink text-off-white"
                : "border border-border bg-card text-foreground/70 hover:bg-muted")
            }
          >
            <T>{c}</T>
          </Button>
        ))}
      </div>

        <div className="travel-card-row mt-6 sm:grid-cols-2 lg:grid-cols-3">
           {pick && <StayCard offer={pick} destinationSlug={dest.slug} featured />}
           {rest.map((s) => (
             <StayCard key={s.id} offer={s} destinationSlug={dest.slug} />
          ))}
           <VrboExpediaItems destinationName={dest.name} destinationSlug={dest.slug} />
        </div>

    </section>
  );
}

function StayCard({
  offer,
  destinationSlug,
  featured = false,
  photo,
}: {
  offer: OfferView;
  destinationSlug: string;
  featured?: boolean;
  photo?: Photo;
}) {
  const membership = offer.partner === "harvest_hosts" && isTrustPilot(destinationSlug);
  return (
    <article
      className={
        "group flex flex-col overflow-hidden rounded-xl border bg-card transition hover:shadow-lift " +
        (featured
          ? "border-foreground/15 shadow-soft"
          : "border-border")
      }
    >
      <div className={photo ? "relative aspect-[4/3] bg-beige/50" : "relative flex h-24 items-center bg-secondary/60 px-4"}>
        {photo ? <CardImg src={photo.url} alt={`${photo.subject}, illustrative accommodation photo`} className="h-full w-full object-cover" /> : <Hotel className="h-6 w-6 text-sage-deep" aria-hidden />}
        {photo && <PhotoCredit photo={photo} />}
        {parkTag(offer) && (
          <span
            className={
              "absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-[10px] font-bold text-off-white " +
              (parkTag(offer) === "inside" ? "bg-copper" : "bg-forest")
            }
          >
            <T>{parkTag(offer) === "inside" ? "Inside the park · books up fast" : "Outside the park · easier to book"}</T>
          </span>
        )}
        {featured && (
          <span className="absolute left-0 top-4 rounded-r-full bg-ink/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-off-white">
            <T>WildParkRoutes's pick</T>
          </span>
        )}

      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg leading-snug text-foreground"><T>{offer.title}</T></h3>
        {offer.partner === "harvest_hosts" && <HarvestHostsOffer partnerCode={membership} />}
        {offer.subcategory && (
          <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
            {membership ? <T>Membership</T> : offer.subcategory}
          </p>
        )}
        <p className="mt-3 text-xs font-medium text-foreground/80">
          <T>Best for:</T> <span className="font-normal">{bestForLine(offer)}</span>
        </p>
        {(offer.whyRecommended || offer.description) && (
          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            <T>{offer.whyRecommended ?? offer.description ?? ""}</T>
          </p>
        )}
        <div className="mt-auto flex flex-col gap-3 border-t border-border pt-3">
          {/* Harvest Hosts is an annual membership, not a nightly or daily rate: no rental estimate on it. */}
          {membership
            ? <span data-membership-price className="text-xs font-normal text-muted-foreground"><T>Annual membership · see current price</T></span>
            : <PriceTag offer={offer} fallbackUnit="night" destinationSlug={destinationSlug} {...(isTrustPilot(destinationSlug) && offer.partner === "roverpass" ? { estimateKey: "campsite" } : {})} />}
          <OfferCta offer={offer.partner === "harvest_hosts" ? { ...offer, externalUrl: HARVEST_HOSTS_URL, network: "awin" } : offer} label={offer.partner === "harvest_hosts" ? "Get 20% off" : offerCtaLabel(offer.category)} destinationSlug={destinationSlug} />
        </div>
      </div>
    </article>
  );
}


/* =========================================================
   3 — TRIP COSTS (trust pilot) / TRIP BUDGET
   Pilot: only costs with a stored source (park fees, NPS campground fees) or the labelled typical rates the
   page already shows on its vehicle and stay cards. No total and no day count are invented.
========================================================= */
function TripCosts({ dest }: { dest: DestinationView }) {
  const locale = useLocale();
  const fees = dest.parkFacts?.fees;
  const nightly = dest.officialPlace?.campgroundNightly ?? null;
  const entranceFee = entranceFeeDisplay(fees, locale);
  const rows: { label: string; value: string; note?: string; raw?: boolean }[] = [];
  if (entranceFee) rows.push({ label: "Park entrance", value: entranceFee.value, ...(entranceFee.note ? { note: entranceFee.note } : {}), raw: true });
  if (fees?.annual_pass) rows.push({ label: "Park annual pass", value: fees.annual_pass.price.value, raw: true });
  if (nightly) rows.push({ label: "Campground inside the park", value: nightly.min === nightly.max ? `US$${nightly.min} / night` : `US$${nightly.min}–${nightly.max} / night`, note: "Standard nightly fees listed by the National Park Service", raw: true });
  for (const [label, key] of [["Rental car", "standard car"], ["Motorhome or campervan", "class c rv"], [dest.parkFacts ? "Hotel or lodge outside the park" : "Hotel or lodge", "hotel"]] as const)
    rows.push({ label, value: formatPrice(estimateFor(key, dest.slug), locale), ...(hasEstimate(key, dest.slug) ? { note: "typical rate" } : {}) });
  return (
    <aside data-trip-costs className="h-full rounded-xl border border-border bg-card p-6 md:p-8">
      <h2 className="font-display text-2xl text-foreground"><T>Your trip budget</T></h2>
      <p className="mt-0.5 text-xs text-muted-foreground"><T>Costs you can check, item by item. No total is estimated.</T></p>
      <dl className="mt-5 divide-y divide-border text-sm">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-3">
            <dt className="min-w-0 text-foreground/80"><T>{r.label}</T></dt>
            <dd className="text-right font-semibold text-foreground">{r.value}</dd>
            {r.note && <p className="col-span-2 mt-1 text-xs text-muted-foreground">{r.raw && r.label === "Park entrance" ? r.note : <T>{r.note}</T>}</p>}
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        {fees && <><T>Park fees:</T> nps.gov, <T>checked</T> {factDate(dest.parkFacts!.checkedOn)}. </>}
        {nightly?.retrievedOn && <><T>Campground fees:</T> National Park Service, <T>retrieved</T> {factDate(nightly.retrievedOn)}. </>}
        <T>Prices are averages and may vary based on season and preferences.</T>
      </p>
    </aside>
  );
}

/** Trust pilot: when the page's sourced facts were last checked, with a link to the sources page. */
function FactsChecked({ dest }: { dest: DestinationView }) {
  const dates = [dest.parkFacts?.checkedOn, dest.officialPlace?.retrievedOn].filter((d): d is string => !!d).sort();
  const oldest = dates[0];
  if (!oldest) return null;
  return (
    <p data-facts-checked className="border-t border-border pt-4 text-xs text-muted-foreground">
      <T>Facts checked:</T> {factDate(oldest)} · <T>Sources:</T> National Park Service (nps.gov), Recreation.gov ·{" "}
      <Link to="/data-sources" className="font-semibold text-primary underline underline-offset-4"><T>How we source data</T></Link>
    </p>
  );
}

/* =========================================================
   4 — RENT BEFORE YOU GO
========================================================= */
function RentBeforeYouGo({ dest }: { dest: DestinationView }) {
  const locale = useLocale();
  // Two RV styles: a drivable motorhome and a towable trailer-style camper.
  const rentals = dest.rentals.filter((r) => r.partner === "motorhome_republic").slice(0, 2);
  const [pick, setPick] = useState<VehiclePick | null>(null);
  const pilot = VEHICLE_PILOT_SLUGS.includes(dest.slug);
  const at = dest.airportCode ? ` at ${dest.airportCode}` : "";
  const priceSources = vehiclePriceSources(dest.countryCode);
  // Full-size vehicle offers live in the showcase at the top; here every other vehicle/flight link stays as a
  // compact chip with the SAME link builder and tracking (no partner link is lost).
  const chip = "flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:border-primary";
  return (
    <section id="rentals" className="scroll-mt-40">
      <h2 className="flex items-center gap-3 font-display text-xl text-foreground md:text-2xl">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-sans text-xs font-semibold text-primary-foreground">2</span>
        <T>More vehicle options</T>
      </h2>
      <p className="mt-1 text-xs text-muted-foreground"><a href="#trip-vehicles" className="underline underline-offset-4"><T>Compare all vehicles in the card at the top</T></a></p>
      {pilot && <div className="mt-4"><VehicleChooser slug={dest.slug} value={pick} onChange={setPick} /></div>}
      <ul className="vehicle-pick mt-4 flex flex-wrap gap-2" data-pick={pick ?? undefined}>
        {rentals.map((r, index) => (
          <li key={r.id}><OfferChip offer={r} destinationSlug={dest.slug} className={chip}
            label={index === 0 ? (r.title ?? "Motorhome") : "Sleeps 2 campervans"} brand="Motorhome Republic"
            price={r.priceValue != null && index === 0 ? formatPrice({ kind: "estimate", amount: r.priceValue, unit: priceUnit(r.priceUnit ?? "day") }, locale) : formatPrice(estimateFor(index === 0 ? `${r.title} ${r.subcategory ?? ""}` : "small campervan", dest.slug), locale)} /></li>
        ))}
        {(["car", "suv"] as const).map((kind) => (
          <li key={kind}><a href={airportRentalsLink()} target="_blank" rel="sponsored nofollow noopener noreferrer" className={chip}>
            <T>{`${kind === "car" ? "Standard car rentals" : "SUV rentals"}${at}`}</T> · Airport Rentals
            <span className="font-normal text-muted-foreground">{formatPrice(estimateFor(kind === "car" ? "standard car" : "suv", dest.slug), locale)}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a></li>
        ))}
        <li><a href={tpLink("aviasales", dest.slug)} target="_blank" rel="sponsored nofollow noopener noreferrer" className={chip}>
          <T>{`Flights to ${dest.airportCode ?? dest.name}`}</T> · Aviasales <ArrowRight className="h-3.5 w-3.5" />
        </a></li>
      </ul>
      {dest.countryCode === "ca" && <p className="mt-4 text-xs text-muted-foreground">Canadian market averages in USD, not live quotes. C${CANADA_PRICE_BASIS.cadPerUsd} = US$1 ({CANADA_PRICE_BASIS.exchangeDate}); season, taxes and extras vary. <a className="underline" href={CANADA_PRICE_BASIS.carSource} target="_blank" rel="noopener noreferrer">Car averages</a> · <a className="underline" href={CANADA_PRICE_BASIS.rvSource} target="_blank" rel="noopener noreferrer">RV averages</a></p>}
      {priceSources && <p className="mt-4 text-xs text-muted-foreground"><T>Country averages in US$, not live quotes; season, taxes and extras vary.</T> {priceSources.car && <a className="underline" href={priceSources.car} target="_blank" rel="noopener noreferrer"><T>Car averages (KAYAK)</T></a>}{priceSources.car && priceSources.rv ? " · " : ""}{priceSources.rv && <a className="underline" href={priceSources.rv} target="_blank" rel="noopener noreferrer"><T>Campervan price index (Motorhome Republic)</T></a>}</p>}
    </section>
  );
}

/** A stored offer as a compact chip: same stored URL and the same click log + redirect as the full offer card. */
function OfferChip({ offer, destinationSlug, label, brand, price, className }: { offer: OfferView; destinationSlug: string; label: string; brand: string; price?: string; className: string }) {
  const { handleClick, pending } = useTrackedRedirect(offer, destinationSlug);
  if (!offer.externalUrl) return null;
  return (
    <a href={offer.externalUrl} target="_blank" rel={offer.network === "awin" ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer"}
      title={outboundLinkTitle(offer.partner, offer.externalUrl, offer.network === "awin")} onClick={handleClick} aria-disabled={pending} className={className}>
      <T>{label}</T> · {brand}{price && <span className="font-normal text-muted-foreground">{price}</span>}<ArrowRight className="h-3.5 w-3.5" />
    </a>
  );
}

/* =========================================================
   5 — THINGS TO DO
========================================================= */
function ThingsToDo({ dest }: { dest: DestinationView }) {
  return (
    <section className="scroll-mt-24">
      <SectionHeader step={4} title="The moments you came for" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        {/* The first listing is the showcase card at the top; this frame continues from the second one. */}
        <ViatorPlaceBlock slug={dest.slug} name={dest.name} anchored={false} skipTop={!(isLeanLayout(dest.slug, dest.countryCode) && accessKind(dest.slug, dest.accessType) === "road")} />
        <div className="travel-card-row sm:grid-cols-2 lg:pt-[92px]"><TourTicketItems slug={dest.slug} name={dest.name} placePhotos={dest.cardPhotos} /></div>
      </div>
      <GetYourGuideWidget query={dest.name} />
    </section>
  );
}

/* =========================================================
   6 — TRAVEL SERVICES
========================================================= */
const SERVICE_META: Record<string, { icon: ReactNode; sub: string }> = {
  car_rental: { icon: <Navigation className="h-4 w-4" />, sub: "Compare prices from top brands" },
  insurance: { icon: <ShieldCheck className="h-4 w-4" />, sub: "Protect your trip and gear" },
  esim: { icon: <Wifi className="h-4 w-4" />, sub: "Stay connected anywhere" },
  park_pass: { icon: <Trees className="h-4 w-4" />, sub: "Official park passes & info" },
  travel_card: { icon: <CreditCard className="h-4 w-4" />, sub: "Spend without foreign fees" },
  offline_maps: {
    icon: <Luggage className="h-4 w-4" />,
    sub: "Drop bags in the gateway city for the day",
  },
};

function TravelServices({ dest }: { dest: DestinationView }) {
  const services = dest.globalServices.filter((service) => !(service.category in ROAD_PREPARATION_PARTNERS));
  const preparationDetails = {
    insurance: { title: "Travel insurance", brand: "EKTA", sub: "Medical cover for international visitors" },
    esim: { title: "US eSIM data", brand: "Airalo", sub: "Get online on landing, no SIM swap" },
    offline_maps: { title: "Luggage storage", brand: "Radical Storage", sub: "Drop bags in the gateway city for the day" },
    car_rental: { title: "Car Rental", brand: "Airport Rentals", sub: "Compare standard cars and SUVs at the airport" },
  };

  return (
    <aside className="h-full rounded-xl border border-border bg-card p-6 md:p-8">
      <h2 className="font-display text-2xl text-foreground"><T>Before you hit the road</T></h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        <T>The few things worth sorting out in advance.</T>
      </p>

      <ul className="mt-4 divide-y divide-border">
          {Object.entries(ROAD_PREPARATION_PARTNERS).map(([category, brand]) => {
            const detail = preparationDetails[category as keyof typeof preparationDetails];
            const href = preparationLink(brand, dest.slug);
            return (
              <li key={category}>
                <a href={href} target="_blank" rel="sponsored nofollow noopener noreferrer"
                  title={`Opens ${detail.brand} in a new tab`}
                  className="flex items-start gap-3 py-3.5 transition hover:opacity-80"
                  onClick={(event) => {
                    event.preventDefault();
                    window.open(href, "_blank", "noopener,noreferrer");
                  }}>
                  <Thumb src={category === "car_rental" ? carImage : category === "insurance" ? planImage : category === "esim" ? mapImage : gearImage} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-foreground"><T>{detail.title}</T></span>
                    <span className="block text-[11px] text-muted-foreground"><T>{detail.sub}</T></span>
                  </span>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-foreground/30" />
                </a>
              </li>
            );
          })}
          {services.map((s) => (
            <li key={s.id}>
              <ServiceRow service={s} destinationSlug={dest.slug} />
            </li>
          ))}
      </ul>
    </aside>
  );
}

function ServiceRow({ service, destinationSlug }: { service: OfferView; destinationSlug: string }) {
  const meta = SERVICE_META[service.category] ?? {
    icon: <Shield className="h-4 w-4" />,
    sub: "",
  };
  const { handleClick, pending } = useTrackedRedirect(service, destinationSlug);

  const inner = (
    <>
      <Thumb src={service.category === "car_rental" ? carImage : planImage} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-foreground"><T>{service.title}</T></span>
        <span className="block text-[11px] text-muted-foreground">
          {service.priceDisplay ?? meta.sub}
        </span>
      </span>
      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-foreground/30" />
    </>
  );

  const rowClass = "flex items-start gap-3 py-3.5 transition hover:opacity-80";

  if (!service.externalUrl) {
    return (
      <div className={`${rowClass} opacity-60`} title="Coming soon">
        {inner}
      </div>
    );
  }

  return (
    <a
      href={service.externalUrl}
      target="_blank"
      rel="sponsored nofollow noopener noreferrer"
      title={outboundLinkTitle(service.partner, service.externalUrl)}
      onClick={service.commissionable ? handleClick : undefined}
      aria-disabled={pending}
      className={`${rowClass} ${pending ? "pointer-events-none opacity-70" : ""}`}
    >
      {inner}
    </a>
  );
}

/* =========================================================
   7 — ROAD TRIP
   Free stack: OpenFreeMap tiles + routes precomputed once with OSRM
   (src/data/routes.json, served per page by the loader). Visitors never trigger a paid map API.
========================================================= */
function RoadTrip({ dest }: { dest: DestinationView }) {
  const nonRoad = isNonRoadDestination(dest.slug, dest.accessType);
  const ferry = isFerryDestination(dest.slug, dest.accessType);
  const hasGeo =
    dest.lat != null && dest.lng != null && dest.airportLat != null && dest.airportLng != null;
  const from: [number, number] | null = dest.airportLng != null && dest.airportLat != null ? [dest.airportLng, dest.airportLat] : null;
  const to: [number, number] | null = dest.lng != null && dest.lat != null ? [dest.lng, dest.lat] : null;
  // Only this place's route arrives with the page data (getDestinationPageData), not the whole routes.json.
  const route = nonRoad ? null : dest.route ?? null;
  const directions = hasGeo && !nonRoad
    ? `https://www.google.com/maps/dir/?api=1&origin=${dest.airportLat},${dest.airportLng}&destination=${dest.lat},${dest.lng}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dest.name)}`;
  const nearbyStays = dest.stays.slice(0, 3);
  const lean = isLeanLayout(dest.slug, dest.countryCode);

  return (
    <section id="road-trip" className="scroll-mt-24">
      <SectionHeader title={ferry ? "Find the island" : nonRoad ? "Locate your expedition" : "Plan your road trip"} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 rounded-lg border border-border bg-card p-4 shadow-soft sm:p-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="relative min-h-[300px] overflow-hidden rounded-xl border border-border bg-beige/60">
          {from && to ? (
            <ClientOnly fallback={<Skeleton className="h-[300px] w-full" />}>
              <Suspense fallback={<Skeleton className="h-[300px] w-full" />}>
                <RoadTripMap route={route} from={from} to={to} stops={dest.travelPlan?.markers} page="destination"
                  schematic={[{ name: dest.airportCode ?? dest.airportName ?? "Airport", lng: from[0], lat: from[1] }, { name: dest.name, lng: to[0], lat: to[1] }]}
                  total={!nonRoad && dest.driveMinutes != null ? `${formatDrive(dest.driveMinutes)}${dest.driveMiles != null ? ` · about ${Math.round(dest.driveMiles)} mi` : ""} by car (stored estimate)` : null} />
              </Suspense>
            </ClientOnly>
          ) : (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 p-8 text-center">
              <Thumb src={mapImage} size={64} />
              <p className="text-sm font-semibold text-foreground"><T>Route map coming soon</T></p>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col">
          {dest.airportCode && (
            <div className="rounded-xl bg-beige/50 p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                <T>From</T> {dest.airportName}
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-foreground">
                {ferry ? <T>Ferry or hydrofoil crossing required</T> : nonRoad ? <T>Flight or boat transfer required</T> : dest.driveMinutes != null ? formatDrive(dest.driveMinutes) : "—"}
              </p>
              {!nonRoad && dest.driveMiles != null && (
                <p className="text-xs text-muted-foreground">
                  <T>{`about ${Math.round(dest.driveMiles)} miles by car · times vary with traffic and road closures`}</T>
                </p>
              )}
            </div>
          )}
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-off-white transition hover:bg-ink"
          >
            <Navigation className="h-4 w-4" /> <T>{nonRoad ? "View place in Google Maps" : "Get directions"}</T>
          </a>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            <T>{ferry ? "Location only; reach the island by scheduled boat. Check current timetables with the operators." : nonRoad ? "Location only; this is not a road route. Confirm transfers with the park authority." : "Airport-to-destination drive; sightseeing stops are separate markers."}</T>
          </p>
          {nearbyStays.length > 0 && (
            <>
              <p className="mt-5 text-xs font-semibold text-foreground"><T>{ferry ? "Stays near the island" : nonRoad ? "Check accommodation with your expedition operator" : "Stays near the end of your drive"}</T></p>
              <ul className="mt-2 space-y-2">
                {nearbyStays.map((s) => (
                  <li key={s.id}>
                    {lean && PILOT_HIDDEN_STAY_PARTNERS.includes(s.partner ?? "") ? <CompactStayLink offer={s} destinationSlug={dest.slug} /> : (
                    <a
                      href="#stays"
                      className="flex items-center gap-3 rounded-xl border border-border bg-beige/40 px-3 py-2.5 text-xs text-foreground/80 hover:bg-muted"
                    >
                      <Thumb src={stayImage} size={32} />
                      <span className="truncate"><T>{s.title}</T></span>
                    </a>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {!dest.travelPlan && <FieldIntel dest={dest} />}
    </section>
  );
}

/* =========================================================
   FIELD INTEL — bite-size local know-how under the map.
   Static fallback tips; stored travel plans remain the primary source.
========================================================= */
function FieldIntel({ dest }: { dest: DestinationView }) {
  const tips: { icon: ReactNode; label: string; text: string }[] = [
    {
      icon: <Wifi className="h-4 w-4" />,
      label: "Signal",
      text:
        "Cell signal drops inside and around the park — download offline maps before you leave the gateway town.",
    },
    {
      icon: <Fuel className="h-4 w-4" />,
      label: "Last fuel",
      text: dest.airportName
        ? `Fill up in the gateway town after leaving ${dest.airportName} — fuel near the entrance is pricier and stations are sparse.`
        : "Fill up in the gateway town — fuel near the entrance is pricier and stations are sparse.",
    },
    {
      icon: <Sun className="h-4 w-4" />,
      label: "Beat the crowds",
      text:
        "Arrive at headline sights before 9 AM; parking lots at the popular trailheads fill first.",
    },
    {
      icon: <Mountain className="h-4 w-4" />,
      label: "Wildlife",
      text:
        "Dawn and dusk are prime wildlife hours — drive slowly and never approach animals for a photo.",
    },
  ];

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tips.map((t) => (
        <div key={t.label} className="rounded-lg border border-border bg-card p-4 shadow-soft">
          <Thumb src={t.label === "Signal" ? mapImage : roadImage} size={40} />
          <p className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            <T>{t.label}</T>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-foreground/80"><T>{t.text}</T></p>
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   PARK TAG / PLAN B / LEAD MAGNET helpers
========================================================= */
// Only label stays we can classify honestly; otherwise show no tag.
function parkTag(o: OfferView): "inside" | "outside" | null {
  const url = (o.externalUrl ?? "").toLowerCase();
  if (url.includes("recreation.gov") || url.includes("nps.gov")) return "inside";
  if (o.partner === "campspot" || o.partner === "roverpass" || o.partner === "harvest_hosts")
    return "outside";
  return null;
}

/* =========================================================
   9 — CURATED 3–4 DAY FLOW
   Deterministic day-by-day flow built from data we already
   store (trip duration, airport, drive time, activities).
   No AI generation, no invented place names.
========================================================= */
function parseTripDays(raw: string | null): number {
  if (!raw) return 3;
  const nums = (raw.match(/\d+/g) ?? []).map(Number);
  if (nums.length === 0) return 3;
  return Math.min(4, Math.max(2, Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)));
}

function TripFlow({ dest }: { dest: DestinationView }) {
  const days = parseTripDays(dest.tripDurationDays);
  const stops = dest.activities.map((a) => a.title).filter(Boolean);

  const plan: { day: string; title: string; detail: string; start: string }[] = [];
  plan.push({
    day: "Day 1",
    title: "Arrive & settle in",
    detail: dest.airportCode
      ? `Land at ${dest.airportCode}, pick up your rental, and take the ${dest.driveMinutes != null ? formatDrive(dest.driveMinutes) : "scenic"} drive in. Stock up on groceries and fuel in the gateway town before prices rise near the park.`
      : "Arrive, pick up your rental, and stock up on groceries and fuel in the gateway town before heading in.",
    start: "Start: midday arrival",
  });
  const middleDays = days - 2;
  for (let i = 0; i < middleDays; i++) {
    const anchor = stops[i];
    plan.push({
      day: `Day ${i + 2}`,
      title: i === 0 ? "The iconic core" : "Beyond the crowds",
      detail: anchor
        ? `Head out early for ${anchor}. ${i === 0 ? "The headline sights are quietest before 9 AM — save the flexible stops for the afternoon." : "Use today for the stops most day-trippers skip; afternoons are yours to slow down."}`
        : i === 0
          ? "Head out early for the headline sights — they are quietest before 9 AM. Save flexible stops for the afternoon."
          : "Use today for the stops most day-trippers skip; afternoons are yours to slow down.",
      start: "Start: before 8 AM",
    });
  }
  plan.push({
    day: `Day ${days}`,
    title: "Golden hour & departure",
    detail:
      "Keep the last morning light for one final viewpoint, then loop back at your own pace. Leave buffer for the drive out — weekend traffic builds after lunch.",
    start: "Start: sunrise",
  });

  return (
    <section id="flow" className="scroll-mt-24">
      <SectionHeader title={`Your ${days}-day ${dest.name.split(" ")[0]} flow`} />
      <p className="-mt-3 mb-5 text-[11px] text-muted-foreground">
        <T>A suggested rhythm, not a fixed schedule — swap days around the weather and your energy.</T>
      </p>
      {/* Columns follow the number of days, so no row ends with an empty column; an odd last card spans the row on md. */}
      <ol className={`grid gap-4 md:grid-cols-2 ${({ 2: "xl:grid-cols-2", 3: "xl:grid-cols-3", 4: "xl:grid-cols-4" } as Record<number, string>)[plan.length] ?? "xl:grid-cols-4"}`}>
        {plan.map((p, i) => (
          <li
            key={p.day}
            className={`relative flex flex-col rounded-lg border border-border bg-card p-5 shadow-soft ${oddLastSpan(i, plan.length)} xl:col-span-1`}
          >
            <span className="inline-flex w-fit items-center rounded-full bg-forest/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-forest">
              {p.day}
            </span>
            <h3 className="mt-3 font-display text-lg text-foreground"><T>{p.title}</T></h3>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-muted-foreground"><T>{p.detail}</T></p>
            <p className="mt-4 border-t border-border pt-3 text-[11px] font-semibold text-foreground/70">
              {p.start}
            </p>
            {i < plan.length - 1 && (
              <ArrowRight className="absolute -right-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-foreground/30 xl:block" />
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/* =========================================================
   12 — FINAL CTA
========================================================= */
type SaveState = "idle" | "prompt" | "saving" | "saved" | "error";

function FinalCta({ dest }: { dest: DestinationView }) {
  const save = useServerFn(saveTripPlan);
  const [state, setState] = useState<SaveState>("idle");
  const [email, setEmail] = useState("");

  const doSave = async (candidate: string) => {
    setState("saving");
    try {
      await save({ data: { email: candidate, destinationSlug: dest.slug } });
      setCapturedEmail(candidate);
      setState("saved");
    } catch (err) {
      console.error("[FinalCta] saveTripPlan failed", err);
      setState("error");
    }
  };

  const start = () => {
    const captured = getCapturedEmail();
    if (captured) {
      void doSave(captured);
      return;
    }
    setState("prompt");
  };

  return (
    <aside className="rounded-lg bg-ink p-6 text-off-white shadow-lift">
      <Thumb src={planImage} size={64} />
      <h2 className="mt-4 font-display text-xl"><T>Ready to build your trip?</T></h2>
      <p className="mt-2 text-xs leading-relaxed text-off-white/80">
        <T>Save places, compare options, and plan every detail in one place.</T>
      </p>

      {state === "prompt" || state === "error" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void doSave(email.trim());
          }}
          className="mt-5 space-y-2"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-full bg-off-white px-4 py-2.5 text-xs text-ink outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-off-white px-4 py-2.5 text-xs font-semibold text-copper"
          >
            <T>Save my trip plan</T>
          </button>
          {state === "error" && (
            <p className="text-[11px] text-off-white/80"><T>Something went wrong. Please try again.</T></p>
          )}
        </form>
      ) : state === "saved" ? (
        <p className="mt-5 rounded-full bg-off-white/15 px-4 py-2.5 text-center text-xs font-semibold">
          <T>Trip plan saved ✓</T>
        </p>
      ) : (
        <button
          type="button"
          onClick={start}
          disabled={state === "saving"}
          className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-off-white px-4 py-2.5 text-xs font-semibold text-copper transition hover:bg-off-white/90 disabled:opacity-70"
        >
          {state === "saving" ? "Saving…" : "Build my trip"}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}

      <p className="mt-4 flex items-center gap-1.5 text-[10px] text-off-white/60">
        
        <T>Free — no account needed</T>
      </p>
    </aside>
  );
}


/* =========================================================
   0 — SHORT ANSWER (answer first, booking directly below)
========================================================= */
function ShortAnswer({ dest }: { dest: DestinationView }) {
  const locale = useLocale();
  const lines = destinationShortAnswer(dest, locale);
  if (!lines.length) return null;
  const [first, ...rest] = lines;
  const chips = answerChips(dest, locale);
  // Answer card: the stored answer text is unchanged (same sentences, same order); only its presentation changes.
  return (
    <section aria-label={tpFor(locale, "Short answer")} className="rounded-xl border border-border bg-card p-5 shadow-soft md:p-7">
      <p id="answer" className="max-w-3xl text-base leading-relaxed text-foreground md:text-lg">
        <strong className="block font-display text-xl font-semibold leading-snug md:text-2xl">{first}</strong>
        {rest.length > 0 && <span className="mt-2 block">{rest.join(" ")}</span>}
      </p>
      {chips.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-2">
          {chips.map((c) => (
            <div key={c.key} className="rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-xs">
              <dt className="inline text-muted-foreground">{c.label}: </dt>
              <dd className="inline font-semibold text-foreground">{c.translate ? <T>{c.value}</T> : c.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button asChild className="min-h-12"><a href="#trip-booking" onClick={() => trackBookingPath("answer:plan-and-book", "none")}>{planAndBookLabel(locale)} <ArrowRight className="h-4 w-4" /></a></Button>
      </div>
      {/* Disclosure next to the first partner block (the showcase directly below), in the existing wording. */}
      <AffiliateNote className="mt-4 border-t border-border pt-3" />
    </section>
  );
}
