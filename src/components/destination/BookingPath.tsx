import { T } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { BedDouble, Car, Compass, Backpack, Plane } from "lucide-react";
import { bookingPathItems, trackBookingPath, type BookingPathItem } from "@/lib/bookingPath";

const ICON = { flights: Plane, vehicle: Car, stays: BedDouble, tours: Compass, gear: Backpack } as const;

/**
 * Desktop (≥1024 px): compact sticky bar under the header. Phones/tablets: fixed bottom bar with the same items,
 * 48 px tap targets, hidden while a form field has focus (on-screen keyboard) and while the footer is visible
 * (so it never covers the footer or the final call to action).
 */
export function BookingPathNav({ road, gear = true }: { road: boolean; gear?: boolean }) {
  const items = bookingPathItems(road, gear);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let typing = false, footer = false;
    const sync = () => setHidden(typing || footer);
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches("input, textarea, select, [contenteditable='true']");
    const onIn = (e: FocusEvent) => { typing = isField(e.target); sync(); };
    const onOut = () => { typing = false; sync(); };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    const el = document.querySelector("footer");
    const io = el && "IntersectionObserver" in window ? new IntersectionObserver(([e]) => { footer = e.isIntersecting; sync(); }) : null;
    if (el && io) io.observe(el);
    return () => { document.removeEventListener("focusin", onIn); document.removeEventListener("focusout", onOut); io?.disconnect(); };
  }, []);
  const link = (i: BookingPathItem, cls: string, icon: boolean) => {
    const Icon = ICON[i.id as keyof typeof ICON];
    return <a key={i.id} href={i.href} data-booking-path={i.id} onClick={() => trackBookingPath(`nav:${i.id}`, i.partner)} className={cls}>
      {icon && <Icon className="h-5 w-5" aria-hidden />}<span><T>{i.label}</T></span>
    </a>;
  };
  return <>
    <nav aria-label="Booking path" className="trip-quick-nav sticky top-20 z-30 hidden md:top-24 lg:block">
      <div className="container-page flex h-14 items-center gap-1">
        <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"><T>Book in this order</T></span>
        {items.map((i) => link(i, "inline-flex h-11 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium text-foreground hover:bg-secondary", false))}
      </div>
    </nav>
    <nav aria-label="Booking path" data-hidden={hidden || undefined}
      className="booking-path-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur transition-transform lg:hidden">
      <div className="mx-auto flex max-w-xl">
        {items.map((i) => link(i, "flex min-h-12 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium text-foreground", true))}
      </div>
    </nav>
  </>;
}
