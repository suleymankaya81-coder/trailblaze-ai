/**
 * Server-only access to src/data/park-facts/<slug>.json (official nps.gov / recreation.gov facts, built by
 * scripts/park-facts/extract.py). Imported only by server functions (destinations.functions.ts), so the files never
 * enter a client chunk; a page receives only its own park's validated facts.
 */
import { toView, validateParkFacts, type ParkFacts, type ParkFactsView } from "@/lib/data/parkFacts";

const FILES = import.meta.glob("../../data/park-facts/*.json", { eager: true, import: "default" }) as Record<string, unknown>;

const BY_SLUG: Record<string, ParkFacts> = {};
for (const [path, raw] of Object.entries(FILES)) {
  const facts = validateParkFacts(raw);
  const slug = path.split("/").pop()!.replace(/\.json$/, "");
  if (facts && facts.slug === slug) BY_SLUG[slug] = facts;
}

/** This place's facts with the freshness decision for `today`, or null when the place has none. */
export function parkFactsFor(slug: string, today: Date = new Date()): ParkFactsView | null {
  const f = BY_SLUG[slug];
  return f ? toView(f, today) : null;
}

/** Slugs with stored facts (build report and tests). */
export function parkFactSlugs(): string[] {
  return Object.keys(BY_SLUG).sort();
}

/** Slugs whose oldest shown fact is older than the stale threshold on `today`. */
export function staleParkFacts(today: Date = new Date()): { slug: string; checkedOn: string }[] {
  return parkFactSlugs()
    .map((slug) => parkFactsFor(slug, today))
    .filter((v): v is ParkFactsView => !!v && v.stale)
    .map((v) => ({ slug: v.slug, checkedOn: v.checkedOn }));
}
