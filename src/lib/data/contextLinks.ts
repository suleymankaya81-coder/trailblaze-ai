// Contextual in-text links between a place's guides (traveler-1 D5). Paths come only from the family decision
// (noReservationFamily) and the loader's indexable guide list; nothing is hard-coded.
import { noReservationFamily } from "@/lib/seo/families";
import type { GuideDest } from "@/lib/seo/guides";

export type ContextLink = { to: string; label: string };
/** Text that talks about booking ahead: reservations, permits, timed entry or a summit road. */
export const RESERVATION_WORDS = /\b(reservations?|reserve|permits?|timed[- ]entry|vehicle reservation|summit road|summit)\b/i;

export function noReservationLink(dest: GuideDest, current?: string): ContextLink | null {
  if (current === "no-reservation") return null;
  const f = noReservationFamily(dest);
  return f.linkable && f.path ? { to: f.path, label: `Reservations and entry rules for ${dest.name}` } : null;
}

/** The first guide section that mentions booking ahead gets one link to the no-reservation guide (never repeated). */
export function sectionReservationLink(sections: { heading: string; body: string }[], dest: GuideDest): { index: number; link: ContextLink } | null {
  const link = noReservationLink(dest);
  if (!link) return null;
  const index = sections.findIndex((s) => RESERVATION_WORDS.test(`${s.heading} ${s.body}`));
  return index >= 0 ? { index, link } : null;
}

/** The place's best-time guide from the loader's indexable guide list, if it exists. */
export function bestTimeGuideLink(landingLinks: { path: string; pageType: string }[], name: string): ContextLink | null {
  const g = landingLinks.find((l) => l.pageType === "best_time");
  return g ? { to: g.path, label: `Best time to visit ${name}` } : null;
}
