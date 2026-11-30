// Topic-aware ordering of a place's Viator listings. The pool is the place's own cached, relevance-filtered listings
// (viatorRelevance / viatorPlaceIdentity checks already applied server-side); this only ranks and rotates them.
// Order: topic keyword score, then the provider's own rating, then its review count. Nothing is invented.
import type { PlaceExperience } from "./viatorPlace.functions";

export const TOUR_TOPICS = ["best_time", "things_to_do", "itinerary", "rv_camping", "access", "glamping"] as const;
export type TourTopic = (typeof TOUR_TOPICS)[number];

const KEYWORDS: Record<TourTopic, RegExp[]> = {
  // Season, foliage, wildlife and cruise tours.
  best_time: [/\b(fall|autumn|foliage|leaf|leaves|winter|snow|spring|summer|season(al)?)\b/, /\b(wildlife|whale|puffin|moose|bear|bird(ing)?|elk|bison)\b/, /\b(cruise|boat|sail|sunrise|sunset)\b/],
  // Top activities.
  things_to_do: [/\b(hik(e|ing)|trek|walk)\b/, /\b(kayak|canoe|paddle|raft(ing)?|snorkel)\b/, /\b(e-?bike|bike|cycl)/, /\b(cruise|boat|jeep|atv|zip ?line|horse(back)?)\b/, /\b(guided|tour|day tour|small group)\b/],
  // Generic itinerary words; the page's own stop names are added as extra terms.
  itinerary: [/\b(day tour|full-day|half-day|driving tour|self-guided|loop|stops?)\b/],
  // Camping, scenic and short drive tours.
  rv_camping: [/\b(camp(ing|ground)?|stargaz|night sky|dark sky)/, /\b(scenic|driving tour|self-guided|drive)\b/, /\b(sunset|sunrise|short|1[- ]hour|2[- ]hour|half-day)\b/],
  // Getting in: transfers, shuttles, timed entry and guided tours that handle access.
  access: [/\b(transfer|shuttle|from (the )?airport|round-?trip)\b/, /\b(entry|timed|admission|ticket|reservation|permit|skip)\b/, /\b(guided|small group|day tour|day trip|from [A-Z])/i],
  // Stargazing, sunset and nature experiences.
  glamping: [/\b(stargaz|star|night sky|dark sky|astronom)/, /\b(sunset|sunrise|evening)\b/, /\b(nature|wildlife|photograph|walk|hot spring)/],
};

const words = (t: string) => t.toLowerCase();
/** Keyword hits in the listing's title (double weight) and stored description, plus the page's own terms. */
export function topicScore(item: Pick<PlaceExperience, "title" | "relevanceText" | "summary">, topic: TourTopic, terms: string[] = []): number {
  const title = words(item.title), body = words(`${item.relevanceText ?? item.summary ?? ""}`);
  let score = 0;
  for (const re of KEYWORDS[topic]) score += (re.test(title) ? 2 : 0) + (re.test(body) ? 1 : 0);
  for (const t of terms.map(words).filter((x) => x.length > 3)) score += (title.includes(t) ? 3 : 0) + (body.includes(t) ? 1 : 0);
  return score;
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

const byProvider = (a: PlaceExperience, b: PlaceExperience) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviews ?? 0) - (a.reviews ?? 0) || a.code.localeCompare(b.code);

/** Listings ranked for one topic; only listings with a topic score > 0 count as topic-specific. */
export function rankForTopic(items: PlaceExperience[], topic: TourTopic, terms: string[] = []) {
  const scored = items.map((item) => ({ item, score: topicScore(item, topic, terms) }));
  scored.sort((a, b) => b.score - a.score || byProvider(a.item, b.item));
  return scored;
}

/**
 * The first card for every topic of one place, decided together: no listing leads more than two topics. Topics are
 * processed in a fixed order; ties between equally ranked listings rotate by hash(place + topic).
 */
export function firstCardPlan(items: PlaceExperience[], slug: string): Record<TourTopic, string | null> {
  const used = new Map<string, number>();
  const plan = {} as Record<TourTopic, string | null>;
  for (const topic of TOUR_TOPICS) {
    const ranked = rankForTopic(items, topic).filter((r) => r.score > 0);
    const free = ranked.filter((r) => (used.get(r.item.code) ?? 0) < 2);
    if (!free.length) { plan[topic] = null; continue; }
    const best = free.filter((r) => r.score === free[0].score);
    const pick = best[hashString(`${slug}:${topic}`) % best.length].item.code;
    used.set(pick, (used.get(pick) ?? 0) + 1);
    plan[topic] = pick;
  }
  return plan;
}

/**
 * Cards for a page: topic-specific listings (score > 0) led by the planned first card, up to six; when nothing
 * topic-specific passes, the place's listings in their existing order (the previous behaviour).
 */
export function topicListings(items: PlaceExperience[], slug: string, topic: TourTopic | null, terms: string[] = [], max = 6): { items: PlaceExperience[]; topical: boolean } {
  if (!topic) return { items: items.slice(0, max), topical: false };
  const ranked = rankForTopic(items, topic, terms).filter((r) => r.score > 0).map((r) => r.item);
  if (!ranked.length) return { items: items.slice(0, max), topical: false };
  const lead = firstCardPlan(items, slug)[topic];
  const ordered = lead && ranked.some((i) => i.code === lead) ? [ranked.find((i) => i.code === lead)!, ...ranked.filter((i) => i.code !== lead)] : ranked;
  return { items: ordered.slice(0, max), topical: true };
}

export const isTourTopic = (v: string | null | undefined): v is TourTopic => !!v && (TOUR_TOPICS as readonly string[]).includes(v);
