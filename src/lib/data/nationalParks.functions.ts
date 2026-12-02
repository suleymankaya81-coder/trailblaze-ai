import { createServerFn } from "@tanstack/react-start";

import { loadPublishedRows } from "@/lib/data/publishedRows.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { buildPlannerData, type PlannerData } from "@/lib/data/plannerData";

export type { FeaturedPark, NationalParkEntry, PlannerData, PlannerFaq, PlannerFaqLine } from "@/lib/data/plannerData";

// The planner page: every published national park (browse list) + the curated featured cards and FAQ facts.
// Rows come from the same loader every count uses (publishedRows.server.ts).
export const getNationalParkIndex = createServerFn({ method: "GET" }).handler(async (): Promise<PlannerData> => {
  const data = buildPlannerData(await loadPublishedRows(), (slug) => parkFactsFor(slug));
  if (data.missing.length) console.warn("[getNationalParkIndex] featured parks not resolved:", data.missing.join(", "));
  return data;
});
