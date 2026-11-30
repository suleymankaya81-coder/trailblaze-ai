// Captured live loader data per page family (src/test/fixtures/ux/families). Lists longer than 40 were trimmed.
const files = import.meta.glob("../fixtures/ux/families/*.json", { eager: true, import: "default" });
export type FamilySample = { id: string; family: string; locale: string; access?: string; fixture: { path: string; routeId: string; params: Record<string, string>; loaderData: unknown } };
const FAMILY: Record<string, string> = { "fly-drive": "fly-and-drive", "rv-camping": "rv-camping", "no-res": "no-reservation", loop: "road-trips", corridor: "corridors", besttime: "area best-time", guide: "place guides", hub: "country/region hubs", az: "A–Z / list pages", "trip-builder": "trip-builder" };
export const FAMILY_SAMPLES: FamilySample[] = Object.entries(files).map(([p, fixture]) => {
  const id = p.split("/").pop()!.replace(/\.json$/, "");
  const key = Object.keys(FAMILY).find((k) => id.startsWith(k))!;
  const access = id.includes("ferry") ? "ferry" : id.includes("flyin") ? "fly-in" : undefined;
  return { id, family: FAMILY[key], locale: id.split("-").pop()!, access, fixture: fixture as FamilySample["fixture"] };
}).sort((a, b) => a.id.localeCompare(b.id));
