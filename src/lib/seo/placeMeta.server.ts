// Server-only: reviewed search descriptions written from a place's own stored plan
// (scripts/content-pipeline/oceania/nz-replan/build_meta_descriptions.py). Pages receive only their own entry.
import stored from "@/data/place-meta-descriptions.json";

const STORED = stored as Record<string, string>;

export function placeMetaDescription(slug: string): string | null {
  return STORED[slug] ?? null;
}
