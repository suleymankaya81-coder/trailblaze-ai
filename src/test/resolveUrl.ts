// Test-only route resolver: answers what the live routes would return for an internal URL, using the same
// family decisions, geo data and translation list as the code. 200 = final page; 301/302 = redirect; 404.
import { readFileSync } from "node:fs";
import { canonicalPath, destinationPath, guidePath, isCountry, parseLegacyGuidePath, regionSlugsOf } from "@/lib/routes/paths";
import { areaBestTimeFamily, flyDriveFamily, noReservationFamily, rvCampingFamily } from "@/lib/seo/families";
import { parseFlyDriveCandidates } from "@/lib/seo/flyDrive";
import { guideDestFromRow, LOOPS } from "@/lib/seo/guides";
import { CORRIDORS } from "@/lib/seo/corridors";
import { hasTranslatedDirectoryPage } from "@/lib/i18n/localPath";
import { STATIC_TRANSLATED_PATHS } from "@/lib/seo/hreflang";
import { legacyResponse } from "@/lib/seo/legacy";
import { GEO, repoRows, type RepoRow } from "./repoRows";
import guides from "./fixtures/indexable-guides.json";

export type Resolution = { status: 200 | 301 | 302 | 404 | 410; location?: string; indexable?: boolean };

// Parameter-free routes from the generated route tree.
const STATIC = new Set(
  [...readFileSync("src/routeTree.gen.ts", "utf8").matchAll(/^ {2}'(\/[^'$]*)': typeof/gm)].map((m) => (m[1].length > 1 ? m[1].replace(/\/$/, "") : m[1])),
);
const GUIDES = new Set((guides as { paths: string[] }).paths);
const BY_SLUG = new Map<string, RepoRow>();
/** Rows the resolver answers from (tests that override stored facts pass the same rows they emit from). */
export function setResolverRows(rows: RepoRow[]) { BY_SLUG.clear(); for (const r of rows) BY_SLUG.set(r.slug, r); }
const bySlug = (s: string) => { if (!BY_SLUG.size) setResolverRows(repoRows()); return BY_SLUG.get(s); };
const GEAR_CATEGORIES = new Set(["camping", "hiking", "cycling", "lights", "apparel", "eyewear", "bags"]);
/** Static assets (images, icons, feeds) are not pages. */
export const isAsset = (u: string) => /\.(jpe?g|png|webp|svg|ico|gif|avif|txt|xml|json|css|js)(\?|$)/i.test(u);

export function resolveUrl(url: string): Resolution {
  const raw = url.replace(/^https:\/\/wildparkroutes\.com/, "");
  if (!raw.startsWith("/")) return { status: 404 };
  const [path] = raw.split(/[?#]/);
  if (path !== "/" && path.endsWith("/")) return { status: 301, location: path.slice(0, -1) };
  // Legacy addresses answered by the server before routing (410 / 301).
  const legacy = legacyResponse(new URL(`https://wildparkroutes.com${path}`));
  if (legacy) return legacy.status === 410 ? { status: 410 } : { status: 301, location: (legacy.headers.get("location") ?? "").replace("https://wildparkroutes.com", "") };
  // $landing: a root guide address 301s only to a guide that exists.
  const lg = parseLegacyGuidePath(path);
  if (lg) { const to = guidePath(lg.slug, lg.guide.segment); return GUIDES.has(to) ? { status: 301, location: to } : { status: 404 }; }
  const canon = canonicalPath(path);
  if (canon !== path) return { status: 301, location: canon };
  const m = path.match(/^\/(de|fr)(?=\/|$)/);
  const locale = (m?.[1] ?? "en") as "en" | "de" | "fr";
  const p = locale === "en" ? path : path.slice(3) || "/";
  const parts = p.split("/").filter(Boolean);
  // Country/region climate-average pages: the family decision is the single source.
  if (parts[0] === "destinations" && parts[parts.length - 1] === "best-time" && (parts.length === 3 || parts.length === 4)) {
    const f = areaBestTimeFamily({ country: parts[1], region: parts.length === 4 ? parts[2] : null }, locale);
    return f.exists && f.path === path ? { status: 200, indexable: f.indexable } : { status: 404 };
  }
  if (parts[0] === "destinations" && parts.length >= 2) {
    const [, c, r, place, guide] = parts;
    const ok = parts.length === 2 ? isCountry(c) && regionSlugsOf(c).length > 0
      : parts.length === 3 ? regionSlugsOf(c).includes(r)
      : parts.length === 4 ? GEO[place] === `${c}/${r}`
      : parts.length === 5 && locale === "en" ? GUIDES.has(p) : false;
    if (!ok) return { status: 404 };
    if (locale !== "en" && parts.length <= 4 && !hasTranslatedDirectoryPage(parts, locale)) return { status: 302, location: p };
    return { status: 200, indexable: true };
  }
  if (locale === "fr" && p !== "/" && p !== "/destinations") return { status: 404 };
  const fam = parts[0];
  if (parts.length === 2 && ["fly-and-drive", "rv-camping", "no-reservation"].includes(fam)) {
    if (fam === "fly-and-drive") {
      const row = parseFlyDriveCandidates(parts[1]).map((c) => bySlug(c.destinationSlug)).find(Boolean);
      if (!row) return { status: 404 };
      const f = flyDriveFamily({ ...guideDestFromRow(row), driveMiles: row.drive_miles });
      if (!f.exists || !f.path) return { status: 404 };
      return f.path === p ? { status: 200, indexable: f.indexable } : { status: 301, location: f.path };
    }
    const row = bySlug(parts[1]);
    if (!row) return { status: 404 };
    const f = (fam === "rv-camping" ? rvCampingFamily : noReservationFamily)(guideDestFromRow(row));
    return f.exists ? { status: 200, indexable: f.indexable } : { status: 404 };
  }
  if (parts.length === 2 && fam === "road-trips") return LOOPS.some((l) => l.slug === parts[1]) || STATIC.has(p) ? { status: 200, indexable: true } : { status: 404 };
  if (parts.length === 2 && fam === "corridors") { const c = CORRIDORS.find((x) => x.slug === parts[1]); return c ? { status: 200, indexable: !c.pilot } : { status: 404 }; }
  if (parts.length === 3 && fam === "gear" && parts[1] === "category") return GEAR_CATEGORIES.has(parts[2]) ? { status: 200, indexable: true } : { status: 404 };
  if (parts.length === 2 && fam === "trip-builder") return bySlug(parts[1]) ? { status: 200, indexable: false } : { status: 404 };
  // $landing: a root single-segment place slug 301s to its place page.
  if (parts.length === 1 && locale === "en" && !STATIC.has(path)) return GEO[parts[0]] ? { status: 301, location: destinationPath(parts[0]) } : { status: 404 };
  if (STATIC.has(path)) {
    if (locale === "de" && !STATIC.has(path)) return { status: 404 };
    return { status: 200, indexable: !path.includes("/search") };
  }
  if (locale !== "en" && (STATIC_TRANSLATED_PATHS as readonly string[]).includes(p)) return { status: 200, indexable: true };
  return { status: 404 };
}
