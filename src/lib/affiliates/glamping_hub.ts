import type { AffiliateAdapter } from "./types";
import { withTrackingParams } from "./util";

const HOMEPAGE = "https://glampinghub.com";

// DORMANT: no approved Glamping Hub affiliate program exists (no agreement, no configured ID). getAffiliateAdapter
// never returns this adapter, so it builds no link; stored offer URLs pass through untouched. Do not
// enable it without a real, approved affiliate configuration and a test that proves it (see AGENTS.md).
export const glampingHubAdapter: AffiliateAdapter = {
  partner: "glamping_hub",
  dormant: true,
  buildDeepLink(offer, context) {
    const base = offer.externalUrl || HOMEPAGE;
    const affId = process.env.GLAMPING_HUB_AFF_ID;
    if (!affId) return base;
    return withTrackingParams(base, { aff_id: affId, sub_id: context.sessionId });
  },
};
