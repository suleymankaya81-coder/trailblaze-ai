import { trackEvent } from "@/lib/analytics";

/** The single booking path on place pages: flights → vehicle (road only) → stays → tours → gear. */
export type BookingPathItem = { id: string; href: string; label: string; partner: string };
/** gear: false on pages without a trip-essentials section (trust pilot). */
export function bookingPathItems(road: boolean, gear = true): BookingPathItem[] {
  return [
    { id: "flights", href: "#trip-flights", label: "Flights", partner: "aviasales" },
    ...(road ? [{ id: "vehicle", href: "#trip-vehicles", label: "Car/RV", partner: "airport_rentals" }] : []),
    { id: "stays", href: "#stays", label: "Stays", partner: "vrbo" },
    { id: "tours", href: "#trip-tours", label: "Tours", partner: "viator" },
    ...(gear ? [{ id: "gear", href: "#trip-gear", label: "Gear", partner: "rockbros" }] : []),
  ];
}
/** One GA4 event per booking-path click (only sent when the existing gtag layer is active). */
export function trackBookingPath(block: string, partner: string) {
  trackEvent("booking_path_click", { block, partner });
}

