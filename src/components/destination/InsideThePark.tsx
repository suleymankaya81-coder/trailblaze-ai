/**
 * "Inside the park" box at the top of the stays section (trust pilot): lodging names and campgrounds exactly as the
 * park's own pages list them, linked to the official pages. No partner links, no prices, no availability claims.
 */
import { ArrowUpRight } from "lucide-react";
import { T } from "@/lib/i18n";
import { EnglishFactsNote, FactsSourceLine } from "@/components/guides/ParkFacts";
import { campgroundHeading } from "@/lib/data/parkFacts";
import type { ParkFactsView } from "@/lib/data/parkFacts";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const linkCls = "font-semibold text-primary underline underline-offset-4";

export function InsideThePark({ view }: { view: ParkFactsView | null | undefined }) {
  if (!view || (!view.lodging && !view.campgrounds.length)) return null;
  const { lodging, campgrounds } = view;
  // The park's own campground overview page, as stored with the campground seasons -- falling back to a
  // campground's own official_url (park-facts-wave3c: Denali/Everglades/Mesa Verde's NPS-page campgrounds
  // have no season fact at all, so the season-only lookup would otherwise miss their source entirely).
  const campgroundPage = campgrounds.map((c) => c.season?.source_url ?? c.official_url?.value).find((u): u is string => !!u);
  const urls = [lodging?.official_url.value, campgroundPage].filter((u): u is string => !!u);
  return (
    <div data-inside-park className="mb-6 rounded-xl border border-border bg-card p-4 md:p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>Inside the park · official booking only</T></p>
      <EnglishFactsNote />
      {lodging && (
        <p data-inside-park-lodging className="mt-2 text-sm leading-relaxed text-foreground/90">
          <span className="font-semibold"><T>Park lodges</T>:</span> {lodging.items.map((l) => l.name.value).join(", ")}.{" "}
          <a href={lodging.official_url.value} {...ext} className={linkCls}><T>Seasons and reservations on nps.gov</T><ArrowUpRight className="ml-0.5 inline h-3.5 w-3.5" aria-hidden /></a>
        </p>
      )}
      {campgrounds.length > 0 && (
        // park-facts-wave2-data: never state a campground total (the extracted list is only what the park's
        // own pages list, not a verified park-wide count); the real source link, correctly labelled
        // nps.gov or recreation.gov, is in FactsSourceLine below instead of a hardcoded "nps.gov" here.
        // park-facts-wave3c: the heading itself is source-aware (campgroundHeading) -- never claims
        // Recreation.gov for Denali/Everglades/Mesa Verde's NPS-page-only campgrounds.
        <p data-inside-park-campgrounds className="mt-2 text-sm leading-relaxed text-foreground/90">
          <span className="font-semibold"><T>{campgroundHeading(campgrounds)}</T>.</span>{" "}
          <a href="#official-information" className={linkCls}><T>Seasons, RV limits and hookups</T></a>
        </p>
      )}
      <FactsSourceLine view={view} urls={[...new Set(urls)]} />
    </div>
  );
}
