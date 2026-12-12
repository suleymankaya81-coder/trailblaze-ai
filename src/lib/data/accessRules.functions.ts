import { createServerFn } from "@tanstack/react-start";
import { loadPublishedRows } from "@/lib/data/publishedRows.server";
import { loadAccessRulesFile } from "@/lib/data/accessRules.server";
import { buildAccessSections, type AccessSections } from "@/lib/data/accessRules";

// access-table-1: the no-reservation hub's entry/reservation rules table (EN + DE), 60 NPS parks.
export const getAccessTable = createServerFn({ method: "GET" }).handler(async (): Promise<AccessSections> => {
  const rows = await loadPublishedRows();
  const names: Record<string, string> = {};
  for (const r of rows) names[r.slug] = r.name;
  return buildAccessSections(names, loadAccessRulesFile());
});
