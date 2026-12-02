// Pure: the planner page data from published rows and a park-facts lookup (used by getNationalParkIndex and tests).
import { factDate, feesOneLine, reservationOneLine, seasonalAccess, type ParkFactsView } from "@/lib/data/parkFacts";
import { accessKind, type AccessKind } from "@/lib/data/placeChrome";
import { toCurrentOrigin } from "@/lib/seo/originUrl";
import { guideDestFromRow } from "@/lib/seo/guides";
import { genuineSeason } from "@/lib/seo/season";
import { rvCampingFamily } from "@/lib/seo/families";
import { resolveFeatured, seasonMonths } from "@/lib/seo/nationalParkPlanner";
import { isPlannerPark } from "@/lib/seo/siteCounts";
import type { HubRow } from "@/lib/seo/hubEntries";

export type PlannerRow = HubRow & { destination_type: string | null };
export type NationalParkEntry = { slug: string; name: string; country: string };
/** Compact record per featured card: only stored facts, nothing the page has to recompute. */
export type FeaturedPark = {
  slug: string; name: string; country: string; heroImage: string | null;
  /** Stored best-season text (genuineSeason), shown as is; bestMonths are the months it names. */
  season: string | null; bestMonths: number[];
  access: AccessKind; rv: boolean;
  /** Only when the park's official facts (src/data/park-facts) hold a dated reservation. */
  reservation: { text: string; checked: string } | null;
};
export type PlannerFaqLine = { slug: string; name: string; text: string; checked: string };
export type PlannerFaq = { reservations: PlannerFaqLine[]; noEntryReservation: PlannerFaqLine[]; shuttles: PlannerFaqLine[]; fees: PlannerFaqLine[] };


export type PlannerData = { parks: NationalParkEntry[]; cover: string | null; featured: FeaturedPark[]; missing: string[]; faq: PlannerFaq };

export function buildPlannerData(rows: PlannerRow[], factsFor: (slug: string) => ParkFactsView | null): PlannerData {
  const parks = rows.filter(isPlannerPark).map((r) => ({ slug: r.slug, name: r.name, country: (r.country_code ?? "us").toLowerCase() }));
  const { resolved, missing } = resolveFeatured(rows);
  const faq: PlannerFaq = { reservations: [], noEntryReservation: [], shuttles: [], fees: [] };
  const featured: FeaturedPark[] = resolved.map((r) => {
    const g = guideDestFromRow(r);
    const facts = factsFor(r.slug);
    const res = facts ? reservationOneLine(facts) : null;
    const checked = facts ? factDate(facts.checkedOn) : "";
    if (facts) {
      if (res) faq.reservations.push({ slug: r.slug, name: r.name, text: res.text, checked });
      if (facts.entry) faq.noEntryReservation.push({ slug: r.slug, name: r.name, text: facts.entry.statement.value, checked });
      for (const a of seasonalAccess(facts).filter((x) => x.topic === "shuttle")) faq.shuttles.push({ slug: r.slug, name: r.name, text: a.text.value, checked });
      const fees = feesOneLine(facts);
      if (fees) faq.fees.push({ slug: r.slug, name: r.name, text: fees.text, checked });
    }
    return {
      slug: r.slug, name: r.name, country: (r.country_code ?? "us").toLowerCase(), heroImage: toCurrentOrigin(r.hero_image) ?? null,
      season: genuineSeason(r.best_season), bestMonths: seasonMonths(genuineSeason(r.best_season)),
      access: accessKind(r.slug, r.access_type), rv: rvCampingFamily(g).exists,
      reservation: res ? { text: res.text, checked } : null,
    };
  });
  return { parks, cover: featured[0]?.heroImage ?? null, featured, missing, faq };
}
