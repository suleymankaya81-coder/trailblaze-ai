export type AffiliateOffer = {
  id: string;
  externalUrl: string | null;
  partner: string | null;
};

export type AffiliateContext = {
  sessionId: string;
  destinationSlug: string;
};

export interface AffiliateAdapter {
  partner: string;
  /** Placeholder for a program that was never approved: kept only so stored offer rows resolve, never used to build a link. */
  dormant?: boolean;
  buildDeepLink(offer: AffiliateOffer, context: AffiliateContext): string;
}

export type AwinOffer = AffiliateOffer & { networkMid: number | null };
