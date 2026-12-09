import { T, useLocale } from "@/lib/i18n";
import { Link } from "@/components/site/LocalLink";
import { countryLabel } from "@/lib/data/countryDirectory";
import { destinationPath } from "@/lib/routes/paths";
import type { FeaturedPark } from "@/lib/data/plannerData";

/**
 * "Popular national parks": one short descriptive line per park, reusing the single curated
 * FEATURED_PARKS list (src/lib/seo/nationalParkPlanner.ts) via getNationalParkIndex() -- never a
 * second list. Server-rendered, no images/cards (lightweight by design, mobile-first at 375px) so it
 * stays inside the +10KB JS budget and adds no CLS. Renders nothing when there is no resolved park,
 * same "never a placeholder" convention as the rest of the site. internal-links-2.
 */
export function PopularNationalParks({ parks }: { parks: FeaturedPark[] }) {
  const locale = useLocale();
  if (!parks.length) return null;
  return (
    <section id="popular-national-parks" aria-labelledby="popular-national-parks-title" className="scroll-mt-40">
      <h2 id="popular-national-parks-title" className="font-display text-2xl text-foreground md:text-3xl"><T>Popular national parks</T></h2>
      <ul className="mt-4 columns-1 gap-6 text-sm sm:columns-2 lg:columns-3">
        {parks.map((p) => (
          <li key={p.slug} className="mb-2 break-inside-avoid">
            <Link to={destinationPath(p.slug)} className="font-medium text-foreground underline-offset-4 hover:underline">{p.name}</Link>
            <span className="text-muted-foreground">
              {" — "}{countryLabel(p.country, locale)}
              {p.season ? <> {" · "}<T>best season</T> {p.season}</> : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
