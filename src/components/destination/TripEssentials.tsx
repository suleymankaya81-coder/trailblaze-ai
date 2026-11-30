import { T, useLocale } from "@/lib/i18n";
import { bandReason, pickClimateGear, type GearPick } from '@/lib/data/climateGear';
import type { PlaceClimate } from '@/lib/climate/placeClimate';
import type { AccessKind } from '@/lib/data/placeChrome';
import { TRIP_ESSENTIALS_CLIMATE_REVIEWED } from '@/lib/data/tripEssentials.catalog';
import { useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { catalogPrice, gearShopLink } from '@/lib/data/rockbrosGear';
import { selectTripEssentials, type EssentialsContext } from '@/lib/data/tripEssentials';
import { TRIP_ESSENTIALS_REVIEWED } from '@/lib/data/tripEssentials.catalog';
import { SafeImage } from '@/components/shared/SafeImage';
import { RockbrosCode } from '@/components/shared/RockbrosCode';
import { wildguarderLink, wildguarderPrice, WILDGUARDER_REVIEW_DATE, type WildguarderProduct } from '@/lib/data/gearCategories';

/** climate + access (place pages): five rule-based picks from the stored climate averages; otherwise the generic picks. */
export function TripEssentials({ context, climate, access }: { context: EssentialsContext; climate?: PlaceClimate | null; access?: AccessKind }) {
  const locale = useLocale();
  const generic = selectTripEssentials(context);
  const ruled = access ? pickClimateGear(context, climate, access) : null;
  const picks: GearPick[] = ruled?.picks ?? [...generic.products.map((product) => ({ kind: "rockbros" as const, product, band: null, category: null })), { kind: "wildguarder" as const, product: generic.binocular, band: null, category: null }];
  const extra = ruled?.extra ?? null;
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  function move(direction: number) {
    const row = track.current;
    const card = row?.firstElementChild;
    if (!row || !card) return;
    row.scrollBy({ left: direction * (card.getBoundingClientRect().width + 16), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function onScroll() {
    const row = track.current;
    const card = row?.firstElementChild;
    if (row && card) setActive(Math.min(4, Math.round(row.scrollLeft / (card.getBoundingClientRect().width + 16))));
  }
  return (
    <section id="trip-gear" style={{ scrollMarginTop: 160 }} aria-label={`Trip essentials for ${context.name}`} className="min-w-0">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase text-sage-deep"><T>Curated Trip Essentials</T></p>
          <h2 className="mt-2 break-words font-display text-2xl text-foreground md:text-[28px]"><T>{`Five picks for ${context.name}`}</T></h2>
        </div>
        <div className="flex shrink-0 gap-1 lg:hidden">
          <Button variant="outline" size="icon" aria-label="Previous trip essential" title="Previous product" disabled={active === 0} onClick={() => move(-1)}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label="Next trip essential" title="Next product" disabled={active === 4} onClick={() => move(1)}><ChevronRight /></Button>
        </div>
      </div>
      <div ref={track} onScroll={onScroll} tabIndex={0} role="region" aria-label="Recommended trip equipment" className="gear-carousel lg:grid-flow-row lg:grid-cols-5 lg:overflow-visible lg:pb-0">
        {picks.map(pick => pick.kind === "wildguarder" ? <BinocularCard key={`wg-${pick.product.id}`} binocular={pick.product} slug={context.slug} /> : (() => { const product = pick.product; return (
          <article key={product.id} data-product-id={product.id} data-band={pick.band ?? undefined} className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card">
            <a href={gearShopLink(product, `trip-${context.slug}`)} target="_blank" rel="sponsored nofollow noopener noreferrer" aria-label={`View ${product.name} at ROCKBROS`} className="block aspect-square p-5">
              <SafeImage src={product.image} alt={product.catalogTitle} width={400} height={300} loading="lazy" className="h-full w-full object-contain" />
            </a>
            <div className="flex flex-1 flex-col p-4 pt-0">
              <p className="text-[11px] font-semibold text-sage-deep"><T>{product.purpose}</T></p>
              {pick.band && <p className="mt-1 text-[11px] text-muted-foreground">{bandReason(pick.band, climate, locale)}</p>}
              <h3 className="mt-2 text-base font-semibold leading-snug text-foreground"><T>{product.name}</T></h3>
              <p className="mb-4 mt-2 text-xs leading-relaxed text-muted-foreground"><T>{product.description}</T></p>
              <div className="mt-auto">
                <p className="mb-2 text-base font-semibold text-foreground">{catalogPrice(product)} <span className="text-[10px] font-normal text-muted-foreground"><T>USD · catalog price</T></span></p>
                <RockbrosCode className="mb-3" />
                <Button asChild className="h-auto min-h-12 w-full whitespace-normal rounded-md px-2 text-xs">
                  <a href={gearShopLink(product, `trip-${context.slug}`)} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>Shop at ROCKBROS</T> <ArrowRight className="h-3.5 w-3.5 shrink-0" /></a>
                </Button>
              </div>
            </div>
          </article>
        ); })())}
      </div>
      {extra && <p className="mt-3 text-xs text-muted-foreground"><T>Wildlife and night viewing:</T> <a href={wildguarderLink(extra.url, `trip-${context.slug}`)} target="_blank" rel="sponsored nofollow noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">{extra.name} · WILDGUARDER</a></p>}
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground"><T>Optional picks, not a complete packing or safety list. Photos from the ROCKBROS and WILDGUARDER stores. Prices as of</T> {TRIP_ESSENTIALS_REVIEWED} / {WILDGUARDER_REVIEW_DATE}{ruled ? ` / ${TRIP_ESSENTIALS_CLIMATE_REVIEWED}` : ""}; price, stock and shipping may change.</p>
    </section>
  );
}

function BinocularCard({ binocular, slug }: { binocular: WildguarderProduct; slug: string }) {
  return (
        <article data-product-id={`wildguarder-${binocular.id}`} className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card">
          <a href={wildguarderLink(binocular.url, `trip-${slug}`)} target="_blank" rel="sponsored nofollow noopener noreferrer" aria-label={`View ${binocular.name} at WILDGUARDER`} className="block aspect-square p-5">
            <SafeImage src={binocular.image} alt={binocular.name} width={400} height={300} loading="lazy" className="h-full w-full object-contain" />
          </a>
          <div className="flex flex-1 flex-col p-4 pt-0">
            <p className="text-[11px] font-semibold text-sage-deep"><T>Wildlife & night viewing</T></p>
            <h3 className="mt-2 text-base font-semibold leading-snug text-foreground"><T>{binocular.name}</T></h3>
            <p className="mb-4 mt-2 text-xs leading-relaxed text-muted-foreground"><T>{`${binocular.spec}. Check park rules before using lights at night.`}</T></p>
            <div className="mt-auto">
              <p className="mb-3 text-base font-semibold text-foreground">{wildguarderPrice(binocular)} <span className="text-[10px] font-normal text-muted-foreground"><T>USD · store price</T></span></p>
              <Button asChild className="h-auto min-h-12 w-full whitespace-normal rounded-md px-2 text-xs">
                <a href={wildguarderLink(binocular.url, `trip-${slug}`)} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>Shop at WILDGUARDER</T> <ArrowRight className="h-3.5 w-3.5 shrink-0" /></a>
              </Button>
            </div>
          </div>
        </article>
  );
}
