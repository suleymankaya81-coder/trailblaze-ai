import type { AffiliateAdapter } from "./types";
import { withTrackingParams } from "./util";

const HOMEPAGE = "https://arriveoutdoors.com";

// DORMANT: no approved Arrive Outdoors affiliate program exists (no agreement, no configured ID). getAffiliateAdapter
// never returns this adapter, so it builds no link; stored offer URLs pass through untouched. Do not
// enable it without a real, approved affiliate configuration and a test that proves it (see AGENTS.md).
export const arriveOutdoorsAdapter: AffiliateAdapter = {
  partner: "arrive_outdoors",
  dormant: true,
  buildDeepLink(offer, context) {
    const base = offer.externalUrl || HOMEPAGE;
    const affId = process.env.ARRIVE_OUTDOORS_AFF_ID;
    if (!affId) return base;
    return withTrackingParams(base, { aff_id: affId, sub_id: context.sessionId });
  },
};
