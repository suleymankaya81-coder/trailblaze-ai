import { T, useLocale } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Car, Caravan, Compass, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { corridorPartnerLinks } from "@/lib/affiliates/corridorPartners";
import { estimateFor, hasEstimate } from "@/lib/data/servicePhotos";
import { formatPrice } from "@/lib/format/price";
import { validViatorHeight } from "@/lib/affiliates/viatorDisplay";
import { viatorPlaceSearchUrl } from "@/lib/affiliates/viatorSearch";
import { airportRentalsLink } from "@/lib/affiliates/webjet";
import { accessCard, accessKind, accessText, vehicleBlocks } from "@/lib/data/placeChrome";
import type { DestinationView, OfferView } from "@/lib/data/destinations.functions";
import { isLeanLayout, isTrustPilot } from "@/lib/data/placePilot";
import { formatDrive } from "./TripRadar";
import { useTrackedRedirect } from "./useTrackedRedirect";
import { ListingSkeleton } from "./ListingSkeleton";

/**
 * Island places only: a small "after the island" car link at the arrival airport. OFF by default: the existing
 * AirportRentalsCards component refuses non-road places and the Airport Rentals link cannot preselect an airport,
 * so turning it on shows only the generic Airport Rentals search (see scripts/audits/ux-commerce-1/report.md, A3).
 */
export const ISLAND_MAINLAND_CAR_CARD = false;

/** Reserved first-paint height of the top Viator listing frame: the live frame measured 512–549 px on phones and
 *  585 px from md up (report B5), so loading does not shift the page. */
export const TOP_TOUR_RESERVED = "h-[540px] md:h-[585px]";

type ShowcaseDest = Pick<DestinationView, "slug" | "name" | "aliases" | "airportCode" | "airportName" | "driveMinutes" | "countryCode" | "accessType" | "travelPlan" | "permitSourceUrl" | "activities">;

/** First-screen two-up showcase: vehicles (road) or "How to get there" (boat/fly-in) on the left, the top real Viator tour on the right. */
export function TopShowcase({ dest }: { dest: ShowcaseDest }) {
  const country = dest.countryCode ?? "us";
  const road = accessKind(dest.slug, dest.accessType) === "road";
  // Lean layout (every place, see isLeanLayout): the first screen is the vehicle decision only; tours stay in the tours section.
  if (road && isLeanLayout(dest.slug, dest.countryCode)) return <VehicleDecision dest={dest} />;
  return (
    // items-start: the left card keeps its own height instead of stretching to the Viator column.
    <section id="trip-vehicles" aria-label={`Vehicles and tours for ${dest.name}`} className="scroll-mt-40 grid gap-5 md:grid-cols-2 md:items-start">
      {!road ? <HowToGetThere dest={dest} /> : <VehicleShowcase slug={dest.slug} accessType={dest.accessType} airportCode={dest.airportCode} vehicleNote={dest.travelPlan?.vehicle} />}
      <TourShowcase slug={dest.slug} name={dest.name} country={country} />
    </section>
  );
}

/** Non-road places: steps built only from stored facts (airport, departure point if named, stored access note). */
function HowToGetThere({ dest }: { dest: ShowcaseDest }) {
  const locale = useLocale();
  const card = accessCard(dest, locale);
  const viator = card.kind === "ferry" ? dest.activities.find((a) => a.partner === "viator" && a.externalUrl) : undefined;
  return (
    <div className="rounded-xl border border-border bg-card p-5 md:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>{card.kind === "ferry" ? "Island access" : "Expedition access"}</T></p>
      <h2 className="mt-1 font-display text-2xl leading-tight text-foreground">{card.title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{card.lead}</p>
      {card.steps.length > 0 && (
        <ol className="mt-4 space-y-3">
          {card.steps.map((s) => (
            <li key={s.n} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{s.n}</span>
              <span className="min-w-0 pt-0.5">
                <span className="block text-sm font-semibold text-foreground">{s.title}</span>
                {s.detail && <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground"><T>{s.detail}</T></span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {card.official
          ? <Button asChild className="min-h-12"><a href={card.official.href} target="_blank" rel="noopener noreferrer">{card.official.label}<ArrowUpRight /></a></Button>
          : <Button asChild variant="outline" className="min-h-12"><a href="#trip-plan">{accessText("notes", locale)}</a></Button>}
      </div>
      {viator && <ViatorLine offer={viator} slug={dest.slug} label={accessText("tour", locale)} />}
      {ISLAND_MAINLAND_CAR_CARD && card.kind === "ferry" && dest.airportCode && (
        <a href={airportRentalsLink()} target="_blank" rel="sponsored nofollow noopener noreferrer" className="mt-3 flex min-h-11 items-center gap-2 border-t border-border pt-3 text-xs font-semibold text-primary">
          <Car className="h-4 w-4" /> {accessText("after", locale)} {dest.airportCode} · Airport Rentals <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

/** One line under the access card, only when a stored Viator result exists; same stored link + click tracking as offer cards. */
function ViatorLine({ offer, slug, label }: { offer: OfferView; slug: string; label: string }) {
  const { handleClick } = useTrackedRedirect(offer, slug);
  return (
    <a href={offer.externalUrl ?? "#"} onClick={handleClick} target="_blank" rel="sponsored nofollow noopener noreferrer"
      className="mt-3 flex min-h-11 items-center gap-2 border-t border-border pt-3 text-sm font-semibold text-primary hover:underline">
      <Compass className="h-4 w-4 shrink-0" /> {label} · Viator <ArrowUpRight className="h-3.5 w-3.5" />
    </a>
  );
}

function VehicleShowcase({ slug, accessType, airportCode, vehicleNote }: { slug: string; accessType?: string | null; airportCode: string | null; vehicleNote?: string | null }) {
  const locale = useLocale();
  const l = corridorPartnerLinks(slug);
  const blocks = vehicleBlocks(slug, accessType, l);
  const rows = [
    { icon: Car, label: "Standard car", price: formatPrice(estimateFor("standard car", slug), locale), known: hasEstimate("standard car", slug), brand: "Airport Rentals", href: l.car },
    { icon: Truck, label: "SUV", price: formatPrice(estimateFor("suv", slug), locale), known: hasEstimate("suv", slug), brand: "Airport Rentals", href: l.car },
    { icon: Caravan, label: "RV / motorhome", price: formatPrice(estimateFor("rv", slug), locale), known: hasEstimate("rv", slug), brand: "Motorhome Republic", href: l.motorhome },
  // Same decision as the hero subtitle (vehicleBlocks), so the subtitle never names a block that is not here.
  ].filter((r) => (r.brand === "Motorhome Republic" ? blocks.rv : blocks.car));
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-5 md:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>Vehicle & RV</T></p>
      <h2 className="mt-1 font-display text-2xl leading-tight text-foreground"><T>{airportCode ? `Pick up at ${airportCode} airport` : "Choose your vehicle"}</T></h2>
      <ul className="mt-4 divide-y divide-border">
        {rows.map((r) => (
          <li key={r.label}>
            <a href={r.href} target="_blank" rel="sponsored nofollow noopener noreferrer" className="flex min-h-14 items-center gap-3 py-3 transition hover:text-primary">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground"><r.icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground"><T>{r.label}</T></span>
                <span className="block text-xs text-muted-foreground">{r.brand}</span>
              </span>
              <span className="text-right">
                <span className="block text-sm font-semibold text-foreground">{r.price}</span>
                {r.known && <span className="block text-[10px] text-muted-foreground"><T>typical rate</T></span>}
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-foreground/40" />
            </a>
          </li>
        ))}
      </ul>
      {vehicleNote && <div className="mt-4 rounded-lg bg-secondary/60 p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>Which vehicle?</T></p><p className="mt-1 text-sm leading-relaxed text-foreground"><T>{vehicleNote}</T></p></div>}
      <div className="flex flex-wrap gap-2 pt-4">
        <Button asChild className="min-h-12 flex-1"><a href={l.car} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>See vehicles & prices</T><ArrowUpRight /></a></Button>
        <Button asChild variant="outline" className="min-h-12"><a href="#rentals"><T>All vehicle options</T></a></Button>
      </div>
    </div>
  );
}

/**
 * Trust pilot first screen: two choices side by side (car/SUV for lodge and hotel trips, RV for campground trips),
 * with the same partner links, tracking and typical rates as the regular vehicle card. The arrival line uses only
 * the stored airport name and the stored drive estimate.
 */
function VehicleDecision({ dest }: { dest: ShowcaseDest }) {
  const locale = useLocale();
  const l = corridorPartnerLinks(dest.slug);
  const blocks = vehicleBlocks(dest.slug, dest.accessType, l);
  const code = dest.airportCode;
  const price = (key: string) => formatPrice(estimateFor(key, dest.slug), locale);
  const known = (key: string) => hasEstimate(key, dest.slug);
  // Time only: the page's map prints its own route distance, so a second mileage here could disagree with it.
  const drive = dest.driveMinutes != null ? formatDrive(dest.driveMinutes) : null;
  const options = [
    blocks.car ? { id: "car", icon: Car, title: "Car or SUV", who: "For trips staying in lodges, hotels or cabins", brand: "Airport Rentals", href: l.car,
      rates: [{ label: "Standard car", price: price("standard car"), known: known("standard car") }, { label: "SUV", price: price("suv"), known: known("suv") }], cta: code ? `Compare cars at ${code}` : "Compare rental cars", foot: null } : null,
    blocks.rv ? { id: "rv", icon: Caravan, title: "RV or campervan", who: "For trips sleeping at campgrounds", brand: "Motorhome Republic", href: l.motorhome,
      rates: [{ label: "RV / motorhome", price: price("rv"), known: known("rv") }], cta: "Compare RVs & campervans", foot: isTrustPilot(dest.slug) ? { href: "#official-information", label: "Check RV length limits at park campgrounds" } : null } : null,
  ].filter((o): o is NonNullable<typeof o> => o !== null);
  return (
    <section id="trip-vehicles" data-vehicle-decision aria-label={`Vehicles for ${dest.name}`} className="scroll-mt-40 rounded-xl border border-border bg-card p-5 md:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>Vehicle & RV</T></p>
      <h2 className="mt-1 font-display text-2xl leading-tight text-foreground md:text-3xl"><T>{code ? `Pick up at ${code} airport` : "Choose your vehicle"}</T></h2>
      {(dest.airportName || drive) && (
        <p className="mt-2 text-sm text-muted-foreground">
          {dest.airportName}{dest.airportName && drive ? " · " : ""}{drive && <><T>{drive}</T> <T>by car from the airport</T> <span className="text-xs">(<T>stored estimate</T>)</span></>}
        </p>
      )}
      <div className={`mt-5 grid gap-4 ${options.length > 1 ? "md:grid-cols-2" : ""}`}>
        {options.map((o) => (
          <div key={o.id} data-vehicle-option={o.id} className="flex flex-col rounded-lg border border-border bg-background p-4 md:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground"><o.icon className="h-5 w-5" /></span>
              <div className="min-w-0">
                <h3 className="font-display text-xl leading-tight text-foreground"><T>{o.title}</T></h3>
                <p className="text-sm text-muted-foreground"><T>{o.who}</T></p>
              </div>
            </div>
            <ul className="mt-4 flex-1 divide-y divide-border border-y border-border">
              {o.rates.map((r) => (
                <li key={r.label} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                  <span className="font-medium text-foreground"><T>{r.label}</T></span>
                  <span className="text-right"><span className="font-semibold text-foreground">{r.price}</span>{r.known && <> <span className="text-[11px] text-muted-foreground"><T>typical rate</T></span></>}</span>
                </li>
              ))}
            </ul>
            <Button asChild className="mt-4 min-h-12 w-full"><a href={o.href} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>{o.cta}</T><ArrowUpRight /></a></Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">{o.brand}</p>
            {o.foot && <a href={o.foot.href} className="mt-1 inline-flex min-h-11 items-center justify-center text-xs font-semibold text-primary underline underline-offset-4"><T>{o.foot.label}</T></a>}
          </div>
        ))}
      </div>
      {dest.travelPlan?.vehicle && <div className="mt-4 rounded-lg bg-secondary/60 p-4"><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>Which vehicle?</T></p><p className="mt-1 text-sm leading-relaxed text-foreground"><T>{dest.travelPlan.vehicle}</T></p></div>}
      <a href="#rentals" className="mt-3 inline-flex min-h-11 items-center text-xs font-semibold text-primary underline underline-offset-4"><T>All vehicle options</T></a>
    </section>
  );
}

function TourShowcase({ slug, name, country }: { slug: string; name: string; country: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    setHeight(null); setStatus("loading");
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || e.data?.type !== "viator-place-top" || e.data.slug !== slug) return;
      const next = validViatorHeight(e.data.height);
      if (next === null || !["loading", "error", "empty", "results"].includes(e.data.status)) return;
      setHeight(next); setStatus(e.data.status);
    };
    // A nonempty frame body can be a skeleton or error; only its explicit status proves a listing.
    const timer = window.setTimeout(() => setStatus(current => current === "loading" ? "error" : current), 20000);
    window.addEventListener("message", onMsg);
    return () => { window.clearTimeout(timer); window.removeEventListener("message", onMsg); };
  }, [slug]);
  const empty = status === "empty" || status === "error";
  const ready = status === "results";
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-5 md:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>Top tour</T></p>
      <h2 className="mt-1 font-display text-2xl leading-tight text-foreground"><T>{`Tours & experiences near ${name}`}</T></h2>
      {empty ? (
        <div className="mt-4 flex flex-col items-start justify-center gap-3 rounded-lg bg-secondary/50 p-5">
          <Compass className="h-6 w-6 text-sage-deep" />
          <p className="text-sm text-muted-foreground"><T>{`See guided tours and tickets near ${name}.`}</T></p>
          <Button asChild variant="outline" className="min-h-12"><a href={viatorPlaceSearchUrl(name, country)} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>Search on Viator</T><ArrowUpRight /></a></Button>
        </div>
      ) : (
        // The box keeps the reserved height until the frame reports a listing, then takes the listing's own height.
        <div className={`relative mt-4 w-full ${ready && height ? "" : TOP_TOUR_RESERVED}`} style={ready && height ? { height } : undefined}>
          {!ready && <ListingSkeleton />}
          <iframe ref={frame} src={`/experiences/place/${slug}?limit=1`} title={`Top Viator tour near ${name}`} loading="lazy" onError={() => setStatus("error")}
            className={`absolute inset-0 h-full w-full border-0 bg-background transition-opacity ${ready ? "opacity-100" : "opacity-0"}`} />
        </div>
      )}
    </div>
  );
}
