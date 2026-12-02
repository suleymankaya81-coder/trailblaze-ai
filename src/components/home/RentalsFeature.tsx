import { T, useLocale } from "@/lib/i18n";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motorhomeRepublicLink, airportRentalsLink } from "@/lib/affiliates/webjet";
import { formatPrice } from "@/lib/format/price";
import banner from "@/assets/home/rentals-banner.jpg";

const OPTIONS = [
  { title: "RVs & motorhomes", text: "Room for the whole crew, kitchen and bed included.", amount: 150, href: motorhomeRepublicLink(), brand: "Motorhome Republic" },
  { title: "Campervans", text: "Compact, easy to park, sleeps two on scenic loops.", amount: 95, href: motorhomeRepublicLink(), brand: "Motorhome Republic" },
  { title: "Airport car rentals", text: "Land, pick up your car and start the drive.", amount: 45, href: airportRentalsLink(), brand: "Airport Rentals" },
];

/** Restored campaign-free homepage rental section, using the original partner options. */
export function RentalsFeature() {
  const locale = useLocale();
  return (
    <div>
      <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,12fr)]">
        <div className="flex flex-col justify-center gap-4 bg-secondary p-6 md:p-8">
          <h2 className="font-display text-3xl leading-tight text-foreground md:text-4xl"><T>RVs, campervans &amp; airport cars</T></h2>
          <p className="text-muted-foreground"><T>Pick the vehicle that fits your route, then compare live prices for your dates on our partner sites.</T></p>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="min-h-12"><a href={motorhomeRepublicLink()} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>Find an RV</T><ArrowRight /></a></Button>
            <Button asChild variant="outline" className="min-h-12"><a href={airportRentalsLink()} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>Rent a car</T><ArrowRight /></a></Button>
          </div>
        </div>
        <div className="relative min-h-[240px] md:min-h-[380px]">
          <img src={banner} alt="Motorhome, campervan and SUV parked at a canyon overlook" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      </div>
      <div className="travel-card-row mt-6 md:grid-cols-3">
        {OPTIONS.map((o) => (
          <a key={o.title} href={o.href} target="_blank" rel="sponsored nofollow noopener noreferrer" className="group flex flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:bg-secondary">
            <span className="font-display text-lg text-foreground"><T>{o.title}</T></span>
            <span className="mt-1 flex-1 text-sm text-muted-foreground"><T>{o.text}</T></span>
            <span className="mt-3 text-sm font-semibold text-foreground">{formatPrice({ kind: "estimate", amount: o.amount, unit: "day" }, locale)} <span className="font-normal text-muted-foreground"><T>· typical</T></span></span>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">{o.brand}<ArrowRight className="h-4 w-4" /></span>
          </a>
        ))}
      </div>
    </div>
  );
}