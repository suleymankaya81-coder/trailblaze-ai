/**
 * Copyright flag for an NPS image credit. True (= never shown publicly) when the credit is
 * empty, contains a copyright mark or permission wording, or names anyone other than the
 * National Park Service itself ("NPS Photo", "NPS / Jane Doe", "NPS Photo by Jane Doe" pass).
 */
const RIGHTS = /©|\(c\)|copyright|courtesy|permission|all rights|licen[cs]e|used with/i;
const NPS_PREFIX = /^(?:u\.?s\.?\s+)?(?:nps|national park service)\b/i;
const OTHER_ENTITY =
  /\b(?:inc|llc|ltd|co|corp|foundation|association|assoc|conservancy|friends|society|university|college|institute|library|museum|archives?|collection|usgs|noaa|nasa|usfws|usfs|blm|getty|shutterstock|flickr|unsplash|wikimedia|company|studios?|photography|press|trust|alliance|partners?|department|dept|bureau|agency|commission|council|club|tribe|nation|state parks?|forest service|geological survey)\b|\.com|\.org|\.net|@/i;

export function npsCopyrightFlag(credit: string | null | undefined): boolean {
  const c = (credit ?? "").replace(/\s+/g, " ").trim();
  if (!c) return true;
  if (RIGHTS.test(c)) return true;
  const m = NPS_PREFIX.exec(c);
  if (!m) return true;
  const rest = c
    .slice(m[0].length)
    .replace(/\b(?:photos?|images?|graphic|by)\b/gi, " ")
    .replace(/[/\\|,:;.()\-–—]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!rest) return false;
  if (OTHER_ENTITY.test(rest)) return true;
  const words = rest.split(" ");
  if (words.length > 4) return true;
  // an acronym other than NPS names another organisation
  if (words.some((w) => /^[A-Z]{3,}$/.test(w) && w !== "NPS")) return true;
  return false;
}
