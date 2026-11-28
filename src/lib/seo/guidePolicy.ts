// Which guide types may be indexable for which places. Owner decision 2026-11-28: glamping is US-only for now.
// Used by the guide route (robots), the guide sitemaps and the internal guide links, so they always agree.
import { destinationGeo } from "@/lib/routes/paths";

export const GLAMPING_COUNTRIES: ReadonlySet<string> = new Set(["us"]);

export function guideTypeAllowed(pageType: string, destinationSlug: string): boolean {
  if (pageType === "glamping") return GLAMPING_COUNTRIES.has(destinationGeo(destinationSlug)?.country ?? "");
  return true;
}
