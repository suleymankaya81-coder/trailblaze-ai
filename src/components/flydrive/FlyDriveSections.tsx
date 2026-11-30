import { T, useLocale } from "@/lib/i18n";
import { ReservationFactsLine } from "@/components/guides/ParkFacts";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { placeGuideCrumbs } from "@/lib/seo/breadcrumbs";
import { PhotoCredit } from "@/components/shared/PhotoCredit";
import { estimatedFrom } from "@/lib/data/servicePhotos";
import { accessKind } from "@/lib/data/placeChrome";
import { PhotoBand } from "@/components/ui-kit";
import { guideHeroPhoto } from "@/lib/data/guidePhotos";
import { oneLine } from "@/lib/data/reservationText";
import { noReservationFamily } from "@/lib/seo/families";
import { ReservationLine } from "@/components/guides/GuideSections";
import { Link } from "@/components/site/LocalLink";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, BedDouble, Car, Clock, Luggage, MapPin, Plane, Route as RouteIcon, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

import type { DestinationView } from "@/lib/data/destinations.functions";
import type { FlyDriveSibling } from "@/lib/data/flyDrive.functions";
import { getFlightPrice } from "@/lib/affiliates/flights.functions";
import { tpLink } from "@/lib/affiliates/travelpayouts";
import { buildExpediaHotelSearchUrl } from "@/lib/affiliates/expedia";
import { buildVrboSearchUrl } from "@/lib/affiliates/vrbo";
import type { Photo } from "@/lib/data/destinationCardPhotos";
import { permitFallback, planningHeadline } from "@/components/destination/TripRadar";
import { formatDriveShort, type Faq } from "@/lib/seo/flyDrive";
import { flyDriveFamily } from "@/lib/seo/families";
import { getDestinationAnswers } from "@/lib/data/destinationAnswers";
import { airportRentalsLink } from "@/lib/affiliates/webjet";

import { Thumb, PlaceCard, SwipeRow } from "@/components/ui-kit";
import { GuideFaq } from "@/components/guides/GuideSections";
import roadImg from "@/assets/thumbs/road.jpg";
import stayImg from "@/assets/thumbs/stay.jpg";
import planImg from "@/assets/thumbs/plan.jpg";
import { genuineSeason } from "@/lib/seo/season";

const PERMIT_LABEL = { high: "Reservations: high demand", moderate: "Reservations: moderate", none: "No entry permit" } as const;

export function FlyDriveHero({ dest }: { dest: DestinationView }) {
  // A stable gallery image for this guide family; the place's own hero stays visible as a thumbnail.
  const hero = guideHeroPhoto(dest, "fly_and_drive");
  return (
    <section className={`relative isolate overflow-hidden ${hero ? "" : "bg-forest"}`}>
      {hero && (
        <img src={hero.url} alt={`${dest.name} scenery`} className="absolute inset-0 -z-10 h-full w-full object-cover" />
      )}
      {hero?.credit && <PhotoCredit photo={{ source: hero.credit.sourceUrl ?? hero.url, credit: hero.credit.creator, license: hero.credit.license }} />}
      {hero && !hero.isPlaceHero && <img src={dest.heroImage} alt={dest.name} loading="lazy" data-place-photo className="absolute right-4 top-4 h-16 w-16 rounded-full border-2 border-off-white/80 object-cover md:h-20 md:w-20" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/85 via-ink/45 to-ink/20" />
      <div className="container-page py-12 md:py-20">
        <Breadcrumbs crumbs={placeGuideCrumbs(dest, "Fly & Drive", flyDriveFamily(dest).path ?? `/fly-and-drive/${dest.slug}`)} className="mb-6 text-off-white/80" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-off-white/80">Fly & Drive guide</p>
        <h1 className="mt-3 max-w-3xl font-display text-[34px] font-semibold leading-tight text-off-white md:text-[56px]">
          Fly into {dest.airportCode}, drive to {dest.name}
        </h1>
        <div className="mt-8 flex flex-wrap gap-2">
          {dest.driveMinutes != null && (
            <Chip icon={<Clock className="h-4 w-4" />}>{formatDriveShort(dest.driveMinutes)} drive</Chip>
          )}
          {dest.driveMiles != null && <Chip icon={<RouteIcon className="h-4 w-4" />}>{Math.round(dest.driveMiles)} miles</Chip>}
          {dest.permitLevel && <Chip icon={<ShieldAlert className="h-4 w-4" />}>{PERMIT_LABEL[dest.permitLevel]}</Chip>}
        </div>
      </div>
    </section>
  );
}

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-off-white/25 bg-off-white/15 px-4 py-2 text-sm font-medium text-off-white backdrop-blur">
      {children}
    </span>
  );
}

export function RouteCard({ dest }: { dest: DestinationView }) {
  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-soft md:p-8">
      <p className="text-xs uppercase tracking-wider text-muted-foreground"><T>Your route</T></p>
      <div className="mt-4 flex items-center gap-4">
        <div>
          <p className="font-display text-5xl font-semibold text-foreground"><T>{dest.airportCode}</T></p>
          <p className="mt-1 max-w-[12rem] text-xs text-muted-foreground"><T>{dest.airportName}</T></p>
        </div>
        <span className="relative h-px flex-1 border-t-2 border-dashed border-forest/30">
          <Thumb src={roadImg} size={40} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
        </span>
        <div className="text-right">
          <Thumb src={dest.heroImage} size={48} className="ml-auto" />
          <p className="mt-1 text-sm font-semibold text-foreground"><T>{dest.name}</T></p>
        </div>
      </div>
      {dest.driveMinutes != null && (
        <p className="mt-5 text-sm text-muted-foreground">
          About {formatDriveShort(dest.driveMinutes)}
          {dest.driveMiles != null && ` · ${Math.round(dest.driveMiles)} mi`} by car, no stops. Estimate only.
        </p>
      )}
    </div>
  );
}

function StepCard({ n, icon, title, body, href, cta, brand, photo }: { n: number; icon: ReactNode; title: string; body: string; href: string; cta: string; brand: string; photo?: Photo }) {
  return (
    <figure className="relative flex min-w-0 flex-col">
    <a
      href={href}
      target="_blank"
      rel="sponsored nofollow noopener noreferrer"
      title={`Opens ${brand} in a new tab`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card shadow-soft transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      {photo ? <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <img src={photo.url} alt={`${photo.subject} — illustrative photo`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1 text-xs font-semibold text-foreground">{n ? `Step ${n}` : "Before you go"}</span>
      </div> : <PhotoBand icon={icon} label={<>{n ? `Step ${n}` : "Before you go"} · {brand}</>} />}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-lg font-semibold text-foreground">{title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
        <span className="mt-5 inline-flex min-h-12 items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-center text-sm font-semibold text-primary-foreground">
          {cta} <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </a>
    {photo && <PhotoCredit photo={photo} className="absolute right-2 top-2" />}
    </figure>
  );
}

export function ArrivalPlan({ dest }: { dest: DestinationView }) {
  const { data: fare } = useQuery({
    queryKey: ["flight-price", dest.airportCode],
    queryFn: () => dest.airportCode ? getFlightPrice({ data: { airport: dest.airportCode } }) : Promise.resolve(null),
    enabled: !!dest.airportCode,
    staleTime: 60 * 60 * 1000,
  });
  const sub = `fly-drive-${dest.slug}`;
  // Same access decision as the page families: boat/fly-in places get no driving card.
  const road = accessKind(dest.slug, dest.accessType) === "road";
  return (
    <div className="space-y-4">
      <div className={`travel-card-row sm:grid-cols-2 ${road ? "lg:grid-cols-4" : ""}`}>
        <StepCard
          n={1}
          icon={<Plane className="h-5 w-5" />}
          title={`Flights to ${dest.airportCode}`}
          body={fare?.price != null ? `Recent fares from US$${Math.round(fare.price)} (estimate). Compare dates and airlines.` : `Compare fares into ${dest.airportName}.`}
          href={tpLink("aviasales", sub)}
          cta="Find flights"
          brand="Aviasales"
        />
        {road && <StepCard
          n={2}
          icon={<Car className="h-5 w-5" />}
          title={`Standard car at ${dest.airportCode}`}
          body={`Pick up at the airport and drive straight to ${dest.name}. Compare rental companies in one search. ${estimatedFrom("car", dest.slug)} · typical rate.`}
          href={airportRentalsLink()}
          cta="Compare rentals"
          brand="Airport Rentals"
        />}
        {road && <StepCard
          n={2}
          icon={<Car className="h-5 w-5" />}
          title={`SUV at ${dest.airportCode}`}
          body={`Select an SUV, pickup location and dates on Airport Rentals. ${estimatedFrom("suv", dest.slug)} · typical rate.`}
          href={airportRentalsLink()}
          cta="Compare SUVs"
          brand="Airport Rentals"
        />}
        <StepCard
          n={0}
          icon={<Luggage className="h-5 w-5" />}
          title="Store extra bags"
          body="Early arrival or late flight home? Drop luggage nearby and keep the car light for the park."
          href={tpLink("radicalstorage", sub)}
          cta="Find storage"
          brand="Radical Storage"
        />
      </div>
      {!road && dest.airportCode && (
        <a href={airportRentalsLink()} target="_blank" rel="sponsored nofollow noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:border-primary">
          <Car className="h-4 w-4" /> <T>{`Car rental at ${dest.airportCode}: for mainland travel only, not the crossing`}</T> · Airport Rentals <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      )}
      <div className="border-t border-border py-6">
        <div className="mb-4 flex items-center gap-3">
          <Thumb src={stayImg} size={48} />
          <div>
            <p className="font-display text-lg font-semibold text-foreground">03 · First night near {dest.name}</p>
            <p className="text-sm text-muted-foreground"><T>Sleep close after the drive so day one starts in the park.</T></p>
          </div>
        </div>
        <div className="travel-card-row sm:grid-cols-2">
          <StepCard
            n={3}
            icon={<BedDouble className="h-5 w-5" />}
            title={`Hotels near ${dest.name}`}
            body={`${estimatedFrom("hotel", dest.slug)} · typical rate. Compare hotels and lodges; check cancellation terms on Expedia.`}
            href={buildExpediaHotelSearchUrl(dest.name)}
            cta="Search Expedia"
            brand="Expedia"
          />
          <StepCard
            n={3}
            icon={<BedDouble className="h-5 w-5" />}
            title={`Cabins & homes near ${dest.name}`}
            body={`${estimatedFrom("cabin", dest.slug)} · typical rate. Whole homes and cabins for families or groups.`}
            href={buildVrboSearchUrl(dest.name)}
            cta="Search Vrbo"
            brand="Vrbo"
          />
        </div>
      </div>
    </div>
  );
}

export function BeforeYouLand({ dest }: { dest: DestinationView }) {
  const reviewed = getDestinationAnswers(dest.slug)?.reservation;
  const season = genuineSeason(dest.bestSeason);
  const locale = useLocale();
  const note = reviewed?.note ?? dest.permitNote ?? (dest.permitLevel ? permitFallback(dest.name, dest.permitLevel, season, locale) : null);
  const sourceUrl = reviewed?.sourceUrl ?? dest.permitSourceUrl;
  if (!note && !season && !dest.parkFacts?.reservations.length) return null;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {/* One line + link: the full reservation callout lives on the place's no-reservation guide (D3). */}
      {dest.parkFacts && dest.parkFacts.reservations.length > 0 ? (
        <div className="md:col-span-2">
          <ReservationFactsLine view={dest.parkFacts} guidePath={noReservationFamily(dest).linkable ? noReservationFamily(dest).path : null} />
        </div>
      ) : note && (
        <div className="md:col-span-2">
          <ReservationLine text={oneLine(reviewed?.headline ?? dest.permitHeadline ?? planningHeadline(dest.name, locale), note) ?? note} guidePath={noReservationFamily(dest).linkable ? noReservationFamily(dest).path : null} sourceUrl={sourceUrl} />
        </div>
      )}
      {season && (
        <div className="rounded-lg border border-border bg-card p-6 md:p-8">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Best time to fly in</p>
          <p className="mt-2 font-display text-xl font-semibold text-foreground"><T>{season}</T></p>
        </div>
      )}
    </div>
  );
}

export function FlyDriveFaq({ faqs }: { faqs: Faq[] }) {
  return <GuideFaq faqs={faqs} />;
}

export function RelatedLinks({ dest, siblings }: { dest: DestinationView; siblings: FlyDriveSibling[] }) {
  return (
    <div className="space-y-6">
      <Link to="/destinations/$slug" params={{ slug: dest.slug }} className="flex items-center justify-between rounded-lg bg-forest p-6 text-off-white md:p-8">
        <span>
          <span className="block text-xs uppercase tracking-wider text-off-white/70">Full guide</span>
          <span className="font-display text-xl font-semibold">Stays, 3-day plan and route map for {dest.name}</span>
        </span>
        <ArrowUpRight className="h-6 w-6 shrink-0" />
      </Link>
      {siblings.length > 0 && (
        <div>
          <h3 className="font-display text-lg font-semibold text-foreground">Also reachable from {dest.airportCode}</h3>
          <SwipeRow className="mt-4 md:grid-cols-3">
            {siblings.map((s) => <PlaceCard key={s.slug} to="/destinations/$slug" params={{ slug: s.slug }} image={s.heroImage} alt={s.name} title={s.name} info={s.driveMinutes != null ? `${formatDriveShort(s.driveMinutes)} drive` : undefined} />)}
          </SwipeRow>
        </div>
      )}
    </div>
  );
}
