import { formatStoredPrice } from "@/lib/format/price";
import { T } from "@/lib/i18n";
import { PhotoCredit } from "@/components/shared/PhotoCredit";
import { offerCtaLabel } from "@/lib/affiliates/ctaLabel";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

import type { OfferView } from "@/lib/data/destinations.functions";
import type { Photo } from "@/lib/data/destinationCardPhotos";
import { trackAndRedirect } from "@/lib/affiliates/track.functions";
import { getOrCreateSessionId } from "@/lib/affiliates/session";
import { outboundLinkTitle } from "@/lib/affiliates/compliance";
import { Button } from "@/components/ui/button";

function useOfferClick(offer: OfferView, destinationSlug: string) {
  const track = useServerFn(trackAndRedirect);
  const [pending, setPending] = useState(false);
  const onClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (pending || !offer.externalUrl) return;
    const fallback = offer.externalUrl;
    setPending(true);
    const tab = window.open("", "_blank");
    try {
      const { redirectUrl } = await track({
        data: { offerId: offer.id, destinationSlug, sessionId: getOrCreateSessionId(), referrerPage: window.location.pathname },
      });
      if (tab) tab.location.href = redirectUrl;
    } catch {
      if (tab) tab.location.href = fallback;
    } finally {
      setPending(false);
    }
  };
  return onClick;
}

function linkMeta(offer: OfferView) {
  const direct = offer.partner === "rei";
  return {
    rel: direct ? "nofollow noopener noreferrer" : "sponsored nofollow noopener noreferrer",
  };
}

// Compact "decide now" row embedded inside a guide section.
export function InlineOfferCta({ offer, destinationSlug, photo, lead }: { offer: OfferView; destinationSlug: string; photo?: Photo; lead: string }) {
  const onClick = useOfferClick(offer, destinationSlug);
  const m = linkMeta(offer);
  if (!offer.externalUrl) return null;
  return (
    <div className="flex flex-wrap items-center gap-4">
      {photo && <img src={photo.url} alt={`${photo.subject}, illustrative photo`} loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-deep">{lead}</p>
        <p className="truncate text-sm font-semibold text-foreground"><T>{offer.title}</T></p>
        {formatStoredPrice(offer.priceDisplay) && <p className="text-[10px] text-muted-foreground">{formatStoredPrice(offer.priceDisplay)}</p>}
      </div>
      <Button asChild size="lg" className="h-auto min-h-12 whitespace-normal rounded-md text-xs"><a href={offer.externalUrl} target="_blank" rel={m.rel} title={outboundLinkTitle(offer.partner, offer.externalUrl)} onClick={onClick}>
        {offerCtaLabel(offer.category)} <ArrowRight className="h-3.5 w-3.5" />
      </a></Button>
    </div>
  );
}

export function LandingOfferCard({ offer, destinationSlug, photo }: { offer: OfferView; destinationSlug: string; photo?: Photo }) {
  const onClick = useOfferClick(offer, destinationSlug);
  const m = linkMeta(offer);
  return (
     <article className="flex flex-col overflow-hidden rounded-lg border border-border bg-card">
      {photo && (
        <div className="relative aspect-[4/3]">
          <img src={photo.url} alt={`${photo.subject}, illustrative photo`} loading="lazy" className="h-full w-full object-cover" />
          <PhotoCredit photo={photo} />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-semibold text-foreground"><T>{offer.title}</T></h3>
        {offer.whyRecommended && <p className="line-clamp-3 text-sm text-muted-foreground"><T>{offer.whyRecommended}</T></p>}
        {formatStoredPrice(offer.priceDisplay) && <p className="text-sm font-semibold text-foreground">{formatStoredPrice(offer.priceDisplay)}</p>}
        {offer.externalUrl && (
          <div className="mt-auto pt-2">
            <Button asChild size="lg" className="h-auto min-h-12 w-full whitespace-normal rounded-md text-xs"><a href={offer.externalUrl} target="_blank" rel={m.rel} title={outboundLinkTitle(offer.partner, offer.externalUrl)} onClick={onClick}>
              {offerCtaLabel(offer.category)} <ArrowRight className="h-3.5 w-3.5" />
            </a></Button>
          </div>
        )}
      </div>
    </article>
  );
}
