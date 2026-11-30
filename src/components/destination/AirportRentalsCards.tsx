import { airportRentalsLink } from "@/lib/affiliates/webjet";
import { estimatedFrom } from "@/lib/data/servicePhotos";
import { PartnerPhotoCard } from "./PartnerPhotoCard";
import { Car } from "lucide-react";
import { isNonRoadDestination } from "@/lib/data/destinationAccess";

export function AirportRentalsCards({ slug, airportCode }: { slug: string; airportCode?: string | null }) {
  if (isNonRoadDestination(slug)) return null;
  return <>
    {(["car", "suv"] as const).map((kind) => {
      // No shared stock photo (the same sedan/SUV image appeared on every page): photoless card, same link.
      return <PartnerPhotoCard key={kind} brand="Airport Rentals" icon={<Car className="h-6 w-6" />}
        title={`${kind === "car" ? "Standard car rentals" : "SUV rentals"}${airportCode ? ` at ${airportCode}` : ""}`}
        href={airportRentalsLink()} price={estimatedFrom(kind === "car" ? "standard car" : "suv", slug)}
        detail="Pick your dates and vehicle class."
        badges={[airportCode ? `Compare suppliers at ${airportCode}` : "Compare airport suppliers", "Free cancellation on many rates"]}
        cta={airportCode ? `Compare rates at ${airportCode}` : "Compare airport rates"} />;
    })}
  </>;
}