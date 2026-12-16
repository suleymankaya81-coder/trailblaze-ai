import { getDestinationAnswers } from "@/lib/data/destinationAnswers";
import { isTrustPilot } from "@/lib/data/placePilot";
import { AIRPORT_TABLE_LINK, pilotGeneratedFaqs } from "@/lib/data/pilotFaqs";
import type { AnswerLink } from "@/lib/data/destinationAnswers";
import { pilotContentFlags, type PilotFactsBundle } from "@/lib/data/pilotFacts";
import type { ParkFactsView } from "@/lib/data/parkFacts";
import { tp, type Locale } from "@/lib/i18n";
import type { Faq } from "./flyDrive";

export type VisibleAnswer = { q: string; a: string; sourceUrl: string; sourceUrl2?: string; moreLink?: AnswerLink };

/**
 * The reviewed answers exactly as the destination page shows them (questions run through
 * the same phrase translation as <T>; answers are shown as stored). The visible section and
 * the FAQPage JSON-LD both read this, so markup can never contain text the page does not show.
 */
export function visibleDestinationAnswers(slug: string, locale: Locale = "en"): { checkedOn: string; items: VisibleAnswer[] } | null {
  const guide = getDestinationAnswers(slug);
  if (!guide || !guide.answers.length) return null;
  return {
    checkedOn: guide.checkedOn,
    items: guide.answers.map((x) => ({ q: tp(locale, x.question), a: x.answer, sourceUrl: x.sourceUrl })),
  };
}

/** FAQ entries for JSON-LD: only the answers rendered by <DestinationAnswers>. */
export function visibleAnswerFaqs(slug: string, locale: Locale = "en"): Faq[] {
  return (visibleDestinationAnswers(slug, locale)?.items ?? []).map(({ q, a }) => ({ q, a }));
}

/**
 * pilot-wave-1: the destination place page's full "A few things worth knowing" set -- any hand-written
 * editorial answers this slug already has (visibleDestinationAnswers, unchanged, also used as-is by the
 * fly-and-drive/no-reservation/rv-camping guide pages), plus, for trust-pilot parks only, the generated
 * data-only FAQs (entry rule, airport, entrance fee). Used only by the destination place page and its
 * FAQPage JSON-LD -- the other guide families keep reading visibleDestinationAnswers directly, unchanged.
 *
 * pilot-wave-1-fix: the generated FAQs are now fully localized (pilotGeneratedFaqs builds en/de/fr
 * directly, no separate tp() pass here), skip a topic this park's own editorial answers already cover
 * (entry rule / airport / fee -- dedupe by the editorial questions' own English text, never the already-
 * translated ones, so the same dedupe works in every locale), and read `feeKind` from
 * pilotContentFlags() (entrance vs. parking-tag vs. no fee at all) instead of assuming every park charges
 * a per-vehicle entrance fee.
 */
export function placePageAnswers(
  slug: string,
  locale: Locale,
  pilot: { parkName: string; npsUrl: string; accessType: string | null | undefined; facts: PilotFactsBundle | null | undefined; parkFacts: ParkFactsView | null | undefined },
): { checkedOn: string; items: VisibleAnswer[] } | null {
  const plain = visibleDestinationAnswers(slug, locale);
  if (!isTrustPilot(slug) || !pilot.facts) return plain;
  // link-magnet-1: a pilot park's own hand-written airport answer gets the same link to the full airport
  // table as the generated one (matched on the stored English question, so it works in every locale).
  const stored = getDestinationAnswers(slug)?.answers ?? [];
  const editorial = plain && pilot.facts.airport
    ? { ...plain, items: plain.items.map((item, i) => (/airport/i.test(stored[i]?.question ?? "") ? { ...item, moreLink: AIRPORT_TABLE_LINK } : item)) }
    : plain;
  const flags = pilotContentFlags(slug, pilot.accessType, pilot.facts, pilot.parkFacts);
  const editorialQuestions = getDestinationAnswers(slug)?.answers.map((a) => a.question) ?? [];
  const generated = pilotGeneratedFaqs({
    parkName: pilot.parkName, npsUrl: pilot.npsUrl, accessRow: pilot.facts.accessRow, airport: pilot.facts.airport,
    parkFacts: pilot.parkFacts ?? null, feeKind: flags.feeKind, locale, editorialQuestions,
  });
  if (!generated.length) return editorial;
  const items = [...(editorial?.items ?? []), ...generated.map((x) => ({ q: x.question, a: x.answer, sourceUrl: x.sourceUrl, ...(x.sourceUrl2 ? { sourceUrl2: x.sourceUrl2 } : {}), ...(x.moreLink ? { moreLink: x.moreLink } : {}) }))];
  return { checkedOn: editorial?.checkedOn ?? pilot.facts.accessRow?.checkedAt ?? new Date().toISOString().slice(0, 10), items };
}

/** FAQ entries for JSON-LD: only the answers rendered by the destination page's <DestinationAnswers>. */
export function placePageAnswerFaqs(slug: string, locale: Locale, pilot: Parameters<typeof placePageAnswers>[2]): Faq[] {
  return (placePageAnswers(slug, locale, pilot)?.items ?? []).map(({ q, a }) => ({ q, a }));
}
