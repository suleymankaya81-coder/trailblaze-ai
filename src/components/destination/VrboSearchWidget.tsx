import { T } from "@/lib/i18n";
import { ArrowUpRight, BedDouble, Home, MapPin, Mountain, Trees } from "lucide-react";
import { buildVrboSearchUrl } from "@/lib/affiliates/vrbo";
import { buildExpediaHotelSearchUrl } from "@/lib/affiliates/expedia";
import { estimatedFrom } from "@/lib/data/servicePhotos";
import { Button } from "@/components/ui/button";

type Point = { icon: typeof Home; text: string };

// No shared stay photos: the old fixed cabin/hotel images (US places, one branded hotel) appeared on every page,
// including Capri. Without place-specific stay photos the cards use a fixed-height icon band (stable height).
function StayCard({
  brand,
  title,
  href,
  cta,
  points,
  icon: BandIcon,
  destinationSlug,
}: {
  brand: string;
  title: string;
  href: string;
  cta: string;
  points: Point[];
  icon: typeof Home;
  destinationSlug?: string;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex h-24 items-center gap-3 bg-secondary/60 px-4">
        <BandIcon className="h-6 w-6 text-sage-deep" aria-hidden />
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">{brand}</span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg leading-snug text-foreground"><T>{title}</T></h3>
        <p className="mt-1 font-display text-base font-semibold text-foreground"><T>{estimatedFrom(brand === "Vrbo" ? "vacation rental" : "hotel", destinationSlug)}</T></p>
        <ul className="mt-4 flex-1 space-y-2.5">
          {points.map(({ icon: Icon, text }) => (
            <li key={text} className="flex gap-2.5 text-sm text-muted-foreground">
              <Icon className="h-4 w-4 shrink-0 text-primary" />
              <T>{text}</T>
            </li>
          ))}
        </ul>
        <Button asChild className="mt-5 min-h-12"><a
          href={href}
          target="_blank"
          rel="sponsored noopener noreferrer"
        >
          <T>{cta}</T> <ArrowUpRight className="h-4 w-4" />
        </a></Button>
      </div>
    </div>
  );
}

/** Vrbo (cabins) + Expedia (hotels) as bare grid items, listed in the same row as the other stay cards. */
/** glamping: titles say what the partner search covers ("search results"), never that a glamping stay is available. */
export function VrboExpediaItems({ destinationName, destinationSlug, glamping = false }: { destinationName: string; destinationSlug?: string; glamping?: boolean }) {
  return (
    <>
      <StayCard
        brand="Vrbo"
        destinationSlug={destinationSlug}
        title={glamping ? `Cabins & glamping stays near ${destinationName} · search results` : `Cabins & vacation rentals near ${destinationName}`}
        href={buildVrboSearchUrl(destinationName)}
        cta="Search cabins on Vrbo"
        icon={Home}
        points={[
          { icon: Mountain, text: "Whole-home cabins and lodges" },
          { icon: Trees, text: "Kitchens and room for the crew" },
        ]}
      />
      <StayCard
        brand="Expedia"
        destinationSlug={destinationSlug}
        title={glamping ? `Lodges & hotels near ${destinationName} · search results` : `Hotels & lodges near ${destinationName}`}
        href={buildExpediaHotelSearchUrl(destinationName)}
        cta="Search hotels on Expedia"
        icon={BedDouble}
        points={[
          { icon: MapPin, text: "Hotels in nearby gateway towns" },
          { icon: BedDouble, text: "Inns and last-minute rooms" },
        ]}
      />
    </>
  );
}
