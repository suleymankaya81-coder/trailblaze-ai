import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { OfferView } from "@/lib/data/destinations.functions";
import { trackAndRedirect } from "@/lib/affiliates/track.functions";
import { getOrCreateSessionId } from "@/lib/affiliates/session";

/** Stored-offer clicks go through the existing click log + redirect (same tracking for full cards and chips). */
export function useTrackedRedirect(offer: OfferView, destinationSlug: string) {
  const track = useServerFn(trackAndRedirect);
  const [pending, setPending] = useState(false);

  const handleClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (pending || !offer.externalUrl) return;
    const externalUrl = offer.externalUrl;
    setPending(true);

    const newTab = window.open("", "_blank");

    try {
      const { redirectUrl } = await track({
        data: {
          offerId: offer.id,
          destinationSlug,
          sessionId: getOrCreateSessionId(),
          referrerPage: window.location.pathname,
        },
      });
      if (newTab) newTab.location.href = redirectUrl;
    } catch (err) {
      console.error("[useTrackedRedirect] trackAndRedirect failed", err);
      if (newTab) newTab.location.href = externalUrl;
    } finally {
      setPending(false);
    }
  };

  return { handleClick, pending };
}
