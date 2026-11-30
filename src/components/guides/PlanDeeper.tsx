import { T } from "@/lib/i18n";
import { Link } from "@/components/site/LocalLink";
import { ArrowRight } from "lucide-react";

import type { DestinationView } from "@/lib/data/destinations.functions";
import type { LandingLink } from "@/lib/data/landingPages.functions";
import { LANDING_TYPE_LABEL } from "@/lib/data/landingTypes";
import { CORRIDORS } from "@/lib/seo/corridors";
import { loopsForDestination } from "@/lib/seo/guides";
import { areaBestTimeFamily, flyDriveFamily, noReservationFamily, rvCampingFamily } from "@/lib/seo/families";
import { countryLabel } from "@/lib/data/countryDirectory";
import { canonicalPath, destinationGeo, guideByPageType, guidePath, regionPath } from "@/lib/routes/paths";
import { regionName } from "@/lib/seo/breadcrumbs";

export type GuideKind = "destination" | "fly-and-drive" | "no-reservation" | "rv-camping" | "landing";

const pill =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted";

// Every guide for one place, rendered server-side so crawlers see the links.
// `current` hides the page the visitor is already on.
export function PlanDeeper({
  dest,
  landingLinks,
  current,
  currentPath,
  climateOnPage = false,
}: {
  dest: DestinationView;
  landingLinks: LandingLink[];
  current: GuideKind;
  currentPath?: string;
  /** The page shows this place's own climate table (#climate): link to it first, then the wider area overview. */
  climateOnPage?: boolean;
}) {
  const shortName = dest.name.replace(" National Park", "");
  const fly = flyDriveFamily(dest);
  const arrivalPath = current === "fly-and-drive" || !fly.linkable ? null : fly.path;
  const noRes = current !== "no-reservation" && noReservationFamily(dest).linkable;
  const rv = current !== "rv-camping" && rvCampingFamily(dest).linkable;
  const loops = loopsForDestination(dest.slug);
  const gatewayTrips = CORRIDORS.filter((c) => c.stops.includes(dest.slug));
  const landing = landingLinks.filter((p) => p.path !== currentPath);
  const showDest = current !== "destination";
  // Every place, guide and family page links up to its region hub (stored geo, no lookup per visit).
  const geo = destinationGeo(dest.slug);
  // One climate link per place: its region's best-time page when it qualifies, else its country's.
  const climate = geo ? [areaBestTimeFamily({ country: geo.country, region: geo.region }), areaBestTimeFamily({ country: geo.country })].find((f) => f.linkable) : undefined;
  return (
    <section className="border-y border-border py-6" aria-labelledby="plan-deeper-title">
      <h2 id="plan-deeper-title" className="font-display text-2xl text-foreground">
        <T>{current === "destination" ? "Plan deeper" : `More ${shortName} guides`}</T>
      </h2>
      <div className="mt-4 flex flex-wrap gap-3">
        {showDest && (
          <Link to="/destinations/$slug" params={{ slug: dest.slug }} className={pill}>
            <T>{`${dest.name}: full trip plan`}</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
        {geo && (
          <Link to={regionPath(geo.country, geo.region)} className={pill}>
            <T>{`All places in ${regionName(geo.region)}`}</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
        {climateOnPage && (
          <a href="#climate" className={pill}>
            <T>{`Climate averages for ${dest.name}`}</T> <ArrowRight className="h-3.5 w-3.5" />
          </a>
        )}
        {climate?.path && (
          <Link to={climate.path} className={pill}>
            <T>{climate.path.includes(`/${geo!.region}/`) ? `Regional climate averages: ${regionName(geo!.region)}` : `National climate overview: ${countryLabel(geo!.country)}`}</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
        {arrivalPath && (
          <Link to={arrivalPath} className={pill}>
            <T>{`Fly into ${dest.airportCode}: flights, car & first night`}</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
        {noRes && (
          <Link to="/no-reservation/$slug" params={{ slug: dest.slug }} className={pill}>
            <T>No reservation? Entry rules & backup plans</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
        {rv && (
          <Link to="/rv-camping/$slug" params={{ slug: dest.slug }} className={pill}>
            By RV: campgrounds & RV parks <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
        {gatewayTrips.map((c) => (
          <Link key={c.slug} to="/corridors/$slug" params={{ slug: c.slug }} className={pill}>
            <T>Airport road trip:</T> <T>{c.title}</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ))}
        {loops.map((l) => (
          <Link key={l.slug} to="/road-trips/$slug" params={{ slug: l.slug }} className={pill}>
            <T>Road trip:</T> <T>{l.title}</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ))}
        {landing.map((p) => (
          <Link key={p.path} to={(() => { const g = guideByPageType(p.pageType); return g ? guidePath(dest.slug, g.segment) : canonicalPath(p.path); })()} className={pill}>
            {shortName}: <T>{LANDING_TYPE_LABEL[p.pageType] ?? p.pageType}</T> <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ))}
      </div>
    </section>
  );
}
