import { T, useLocale } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Car, Caravan, Compass, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { corridorPartnerLinks } from "@/lib/affiliates/corridorPartners";
import { estimateFor } from "@/lib/data/servicePhotos";
import { formatPrice } from "@/lib/format/price";
import { isMhrBlackFridayLive } from "@/lib/affiliates/mhrBlackFriday";
import { validViatorHeight } from "@/lib/affiliates/viatorDisplay";
import bfArt from "@/assets/rv_black_friday_2026.png.asset.json";
import { viatorPlaceSearchUrl } from "@/lib/affiliates/viatorSearch";
import { airportRentalsLink } from "@/lib/affiliates/webjet";
import { accessCard, accessKind, accessText } from "@/lib/data/placeChrome";
import type { DestinationView, OfferView } from "@/lib/data/destinations.functions";
import { useTrackedRedirect } from "./useTrackedRedirect";

/**
 * Island places only: a small "after the island" car link at the arrival airport. OFF by default: the existing
 * AirportRentalsCards component refuses non-road places and the Airport Rentals link cannot preselect an airport,
 * so turning it on shows only the generic Airport Rentals search (see scripts/audits/ux-commerce-1/report.md, A3).
 */
export const ISLAND_MAINLAND_CAR_CARD = false;

/** Reserved first-paint height of the top Viator listing frame: the live frame measured 512–549 px on phones and
 *  585 px from md up (report B5), so loading does not shift the page. */
export const TOP_TOUR_RESERVED = "h-[540px] md:h-[585px]";

type ShowcaseDest = Pick<DestinationView, "slug" | "name" | "airportCode" | "airportName" | "countryCode" | "accessType" | "travelPlan" | "permitSourceUrl" | "activities">;

/** First-screen two-up showcase: vehicles (road) or "How to get there" (boat/fly-in) on the left, the top real Viator tour on the right. */
export function TopShowcase({ dest }: { dest: ShowcaseDest }) {
  const country = dest.countryCode ?? "us";
  // The Black Friday deal is US-only; other countries keep the regular vehicle card.
  const bf = isMhrBlackFridayLive() && country === "us";
  const road = accessKind(dest.slug, dest.accessType) === "road";
  return (
    // items-start: the left card keeps its own height instead of stretching to the Viator column.
    <section id="trip-vehicles" aria-label={`Vehicles and tours for ${dest.name}`} className="scroll-mt-40 grid gap-5 md:grid-cols-2 md:items-start">
      {!road ? <HowToGetThere dest={dest} /> : bf ? <BlackFridayShowcase slug={dest.slug} /> : <VehicleShowcase slug={dest.slug} airportCode={dest.airportCode} vehicleNote={dest.travelPlan?.vehicle} country={country} />}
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

/** During the MHR Black Friday window the vehicle card is replaced by the campaign visual alone. */
function BlackFridayShowcase({ slug }: { slug: string }) {
  const l = corridorPartnerLinks(slug);
  return (
    <a href={l.motorhome} target="_blank" rel="sponsored nofollow noopener noreferrer" className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <img src={bfArt.url} alt="Black Friday sale: save up to 35% off motorhome rentals" loading="lazy" className="w-full object-contain" />
      <span className="block bg-secondary px-4 py-3 text-xs text-muted-foreground"><T>Black Friday · ends 2 Dec — Cruise America & Cruise Canada up to 35% off. Selected dates & T&Cs apply.</T></span>
    </a>
  );
}

function VehicleShowcase({ slug, airportCode, vehicleNote, country = "us" }: { slug: string; airportCode: string | null; vehicleNote?: string | null; country?: string }) {
  const locale = useLocale();
  const l = corridorPartnerLinks(slug);
  const us = country === "us";
  const rows = [
    { icon: Car, label: "Standard car", price: formatPrice(estimateFor("standard car", slug), locale), brand: "Airport Rentals", href: l.car },
    { icon: Truck, label: "SUV", price: formatPrice(estimateFor("suv", slug), locale), brand: "Airport Rentals", href: l.car },
    { icon: Caravan, label: "RV / motorhome", price: formatPrice(estimateFor("rv", slug), locale), brand: "Motorhome Republic", href: l.motorhome },
  ];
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
                <span className="block text-xs text-muted-foreground">{r.brand}{r.brand === "Motorhome Republic" && us && isMhrBlackFridayLive() && <span className="ml-2 rounded-sm bg-accent px-1.5 py-0.5 font-semibold text-accent-foreground"><T>Black Friday: up to 35% off</T></span>}</span>
              </span>
              <span className="text-right">
                <span className="block text-sm font-semibold text-foreground">{r.price}</span>
                <span className="block text-[10px] text-muted-foreground"><T>typical rate</T></span>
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

/** Neutral placeholder shaped like one listing card (photo, lines, button): no empty white cards while loading. */
export function ListingSkeleton({ count = 1 }: { count?: number }) {
  return (
    <div aria-hidden className={`absolute inset-0 grid gap-4 ${count > 1 ? "sm:grid-cols-3" : ""}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`flex flex-col overflow-hidden rounded-lg border border-border bg-card ${i > 0 ? "hidden sm:flex" : ""}`}>
          <div className="aspect-[16/9] animate-pulse bg-muted" />
          <div className="flex flex-1 flex-col gap-2 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
            <div className="mt-auto h-12 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
