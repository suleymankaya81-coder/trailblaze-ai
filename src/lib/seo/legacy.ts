import { AUTHORITY_HOSTS, LEGACY_HOSTS, MIGRATED, REDIRECT_HOSTS, SITE_ORIGIN } from "@/config/site";
import { canonicalPath, destinationPath, parseLegacyGuidePath } from "@/lib/routes/paths";
import { hasTranslatedDirectoryPage } from "@/lib/i18n/localPath";
import destinationGeo from "@/data/destination-geo.json";
// Addresses from the previous site design (deleted on purpose). Answer them
// with 301 (clear modern equivalent) or 410 Gone so Google drops them fast.
export const REDIRECTS: Record<string, string> = {
  "/disclaimer": "/affiliate-disclosure",
  // legal-de-1: the German legal notice lives at /de/rechtliche-hinweise (it is not a full Impressum).
  "/de/impressum": "/de/rechtliche-hinweise",
  "/de/legal-notice": "/de/rechtliche-hinweise",
  "/planner": "/destinations",
  "/guides": "/destinations",
  // smokies-merge: great-smoky-mountains-national-park (Tennessee gateway slug) merged into the canonical
  // great-smoky-mountains (North Carolina gateway slug) -- same park, one page. Every address ever derived
  // from the retired slug (en/de/fr) goes in ONE hop to the matching canonical page, which must answer 200
  // (guarded by legacyRedirects.test.ts). Targets are never another key of this table and never the home page.
  // Place page (German/French go to the published German/French canonical page).
  "/destinations/us/tennessee/great-smoky-mountains-national-park": "/destinations/us/north-carolina/great-smoky-mountains",
  "/de/destinations/us/tennessee/great-smoky-mountains-national-park": "/de/destinations/us/north-carolina/great-smoky-mountains",
  "/fr/destinations/us/tennessee/great-smoky-mountains-national-park": "/fr/destinations/us/north-carolina/great-smoky-mountains",
  // Flat and root place addresses: the slug is no longer in destination-geo.json, so canonicalPath() no longer rewrites them.
  "/destinations/great-smoky-mountains-national-park": "/destinations/us/north-carolina/great-smoky-mountains",
  "/de/destinations/great-smoky-mountains-national-park": "/de/destinations/us/north-carolina/great-smoky-mountains",
  "/fr/destinations/great-smoky-mountains-national-park": "/fr/destinations/us/north-carolina/great-smoky-mountains",
  "/great-smoky-mountains-national-park": "/destinations/us/north-carolina/great-smoky-mountains",
  // Place guides. Guides are English-only, so /de and /fr go to the English canonical guide.
  "/destinations/us/tennessee/great-smoky-mountains-national-park/best-time": "/destinations/us/north-carolina/great-smoky-mountains/best-time",
  "/destinations/us/tennessee/great-smoky-mountains-national-park/things-to-do": "/destinations/us/north-carolina/great-smoky-mountains/things-to-do",
  "/destinations/us/tennessee/great-smoky-mountains-national-park/itinerary": "/destinations/us/north-carolina/great-smoky-mountains/itinerary",
  "/destinations/us/tennessee/great-smoky-mountains-national-park/glamping": "/destinations/us/north-carolina/great-smoky-mountains/glamping",
  "/de/destinations/us/tennessee/great-smoky-mountains-national-park/best-time": "/destinations/us/north-carolina/great-smoky-mountains/best-time",
  "/de/destinations/us/tennessee/great-smoky-mountains-national-park/things-to-do": "/destinations/us/north-carolina/great-smoky-mountains/things-to-do",
  "/de/destinations/us/tennessee/great-smoky-mountains-national-park/itinerary": "/destinations/us/north-carolina/great-smoky-mountains/itinerary",
  "/de/destinations/us/tennessee/great-smoky-mountains-national-park/glamping": "/destinations/us/north-carolina/great-smoky-mountains/glamping",
  "/fr/destinations/us/tennessee/great-smoky-mountains-national-park/best-time": "/destinations/us/north-carolina/great-smoky-mountains/best-time",
  "/fr/destinations/us/tennessee/great-smoky-mountains-national-park/things-to-do": "/destinations/us/north-carolina/great-smoky-mountains/things-to-do",
  "/fr/destinations/us/tennessee/great-smoky-mountains-national-park/itinerary": "/destinations/us/north-carolina/great-smoky-mountains/itinerary",
  "/fr/destinations/us/tennessee/great-smoky-mountains-national-park/glamping": "/destinations/us/north-carolina/great-smoky-mountains/glamping",
  // Old root guide addresses stored in seo_landing_pages (now archived).
  "/great-smoky-mountains-national-park-best-time-to-visit": "/destinations/us/north-carolina/great-smoky-mountains/best-time",
  "/great-smoky-mountains-national-park-things-to-do": "/destinations/us/north-carolina/great-smoky-mountains/things-to-do",
  "/great-smoky-mountains-national-park-itinerary": "/destinations/us/north-carolina/great-smoky-mountains/itinerary",
  "/great-smoky-mountains-national-park-glamping": "/destinations/us/north-carolina/great-smoky-mountains/glamping",
  // Guide families. German has its own route; French has none, so /fr goes to the English family page.
  "/rv-camping/great-smoky-mountains-national-park": "/rv-camping/great-smoky-mountains",
  "/de/rv-camping/great-smoky-mountains-national-park": "/de/rv-camping/great-smoky-mountains",
  "/fr/rv-camping/great-smoky-mountains-national-park": "/rv-camping/great-smoky-mountains",
  "/no-reservation/great-smoky-mountains-national-park": "/no-reservation/great-smoky-mountains",
  "/de/no-reservation/great-smoky-mountains-national-park": "/de/no-reservation/great-smoky-mountains",
  "/fr/no-reservation/great-smoky-mountains-national-park": "/no-reservation/great-smoky-mountains",
  "/trip-builder/great-smoky-mountains-national-park": "/trip-builder/great-smoky-mountains",
  "/de/trip-builder/great-smoky-mountains-national-park": "/de/trip-builder/great-smoky-mountains",
  "/fr/trip-builder/great-smoky-mountains-national-park": "/trip-builder/great-smoky-mountains",
  // Fly & drive: "mcghee-tys-" was in the live sitemap (stored airport name "McGhee Tyson Airport");
  // "knoxville-tys-" is the canonical place's airport-city form applied to the old slug.
  "/fly-and-drive/mcghee-tys-great-smoky-mountains-national-park": "/fly-and-drive/knoxville-tys-great-smoky-mountains",
  "/de/fly-and-drive/mcghee-tys-great-smoky-mountains-national-park": "/de/fly-and-drive/knoxville-tys-great-smoky-mountains",
  "/fr/fly-and-drive/mcghee-tys-great-smoky-mountains-national-park": "/fly-and-drive/knoxville-tys-great-smoky-mountains",
  "/fly-and-drive/knoxville-tys-great-smoky-mountains-national-park": "/fly-and-drive/knoxville-tys-great-smoky-mountains",
  "/de/fly-and-drive/knoxville-tys-great-smoky-mountains-national-park": "/de/fly-and-drive/knoxville-tys-great-smoky-mountains",
  "/fr/fly-and-drive/knoxville-tys-great-smoky-mountains-national-park": "/fly-and-drive/knoxville-tys-great-smoky-mountains",
};

const GONE_PREFIXES = [
  "/plans",
  "/blog",
  "/curated-plans",
  "/returns",
  // Old e-commerce era
  "/product-category",
  "/product",
  "/products",
  "/shop",
  "/cart",
  "/checkout",
  "/my-account",
  "/list-example",
  "/item",
  "/category",
  "/tag",
  "/author",
  "/feed",
  "/collections",
  "/wp-content",
  "/wp-json",
];

/**
 * Pages of the old world-national-parks.net directory (1998–2024 archive):
 * Verified country paths → live country directories; unpublished countries keep the directory fallback.
 * Root "/" only maps on the authority host itself.
 */
/** Switch on once the first UK places are published, so old UK pages land on the UK country page. */
export const UK_PAGES_LIVE = true;

/**
 * Old directory country pages (archive-verified codes) → our live country pages. "/eu/au" is Austria, "/eu/es" Estonia, "/au" Australia.
 * "/eu/pr" is Portugal, not "/eu/pt". The recovered Europe menu incorrectly reused
 * Slovenia's "/eu/sl" link for Switzerland: do not guess a Swiss path or overwrite Slovenia.
 */
export const AUTHORITY_COUNTRY: Record<string, string> = {
  "/eu/au": "at", "/eu/ge": "de", "/eu/it": "it", "/eu/sp": "es", "/eu/uk": "gb", "/ca": "ca", "/us": "us",
  "/eu/pr": "pt", "/eu/gr": "gr", "/eu/fr": "fr",
  "/eu/no": "no", "/eu/sw": "se", "/eu/fi": "fi", "/eu/ic": "is",
  "/eu/ir": "ie", "/eu/ne": "nl",
  "/eu/cr": "hr", "/eu/es": "ee", "/eu/hu": "hu", "/eu/la": "lv",
  "/eu/li": "lt", "/eu/po": "pl", "/eu/ro": "ro", "/eu/sl": "si",
};

const LIVE_AUTHORITY_COUNTRIES = new Set(Object.values(destinationGeo).map((location) => location.split("/")[0]));

export function authorityTarget(path: string, onAuthorityHost: boolean): string | null {
  // old-links-map-1: the archive's own homepage file, not a generic page -- answer with the real homepage,
  // not the generic /destinations fallback the broader `.html?|asp` rule below gives every other page.
  if (/^\/index\.html?$/i.test(path)) return "/";
  const p = path.toLowerCase().replace(/\.html?$/, "");
  for (const [prefix, cc] of Object.entries(AUTHORITY_COUNTRY)) {
    if (p === prefix || p.startsWith(prefix + "/") || p.startsWith(prefix + ".")) {
      if (cc === "gb" && !UK_PAGES_LIVE) return "/trip-guides";
      return LIVE_AUTHORITY_COUNTRIES.has(cc) ? `/destinations/${cc}` : "/destinations";
    }
  }
  if (p === "/eu" || p.startsWith("/eu/")) return "/destinations";
  if (/^\/(af|as|au|sa|ru|ce|me|in|ne|so)(\/|$)/.test(p) || /\.(html?|asp)$/.test(path.toLowerCase())) return "/destinations";
  if (onAuthorityHost && p === "/") return "/";
  return null;
}

const moved301 = (location: string) =>
  new Response(null, { status: 301, headers: { location, "cache-control": "public, max-age=86400" } });

export const isLegacyHost = (host: string) => LEGACY_HOSTS.includes(host.toLowerCase());

/** On the old domain: forward a page that exists now (200) to the new domain, answer anything else with 410. */
export function legacyHostResponse(url: URL, status: number): Response {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  return status === 200 ? moved301(`${SITE_ORIGIN}${canonicalPath(path)}${url.search}`) : goneResponse();
}

function goneResponse(): Response {
  return new Response(
    '<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page removed</title></head><body style="font-family:sans-serif;padding:3rem;text-align:center"><h1>This page has been permanently removed</h1></body></html>',
    { status: 410, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow", "cache-control": "public, max-age=86400" } },
  );
}

/** A localized directory path whose translation is not published resolves to the English page (no 301 → 302 chain). */
export function finalPlacePath(path: string): string {
  const m = path.match(/^\/(de|fr)(\/destinations\/.+)$/);
  if (!m) return path;
  const parts = m[2].split("/").filter(Boolean);
  if (hasTranslatedDirectoryPage(parts, m[1] as "de" | "fr")) return path;
  return parts.length === 4 ? destinationPath(parts[3]) : m[2];
}

export function legacyResponse(url: URL): Response | null {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const host = url.hostname.toLowerCase();
  const onAuthority = AUTHORITY_HOSTS.includes(host);
  const mapped = authorityTarget(path, onAuthority);
  if (mapped) return moved301(`${SITE_ORIGIN}${mapped}`);
  // Old/extra domains → primary domain, same (canonical) address.
  if (REDIRECT_HOSTS.includes(host)) return moved301(`${SITE_ORIGIN}${canonicalPath(path)}${url.search}`);
  // Flat destination addresses → country/region structure, in ONE hop to the final page: a German/French
  // address for a place without a published translation goes straight to the English page.
  // Root guide addresses (/zion-glamping) are left to the $landing route, which redirects only to guides that exist.
  const rewritten = parseLegacyGuidePath(path) ? path : canonicalPath(path);
  const moved = rewritten === path ? path : finalPlacePath(rewritten);
  if (moved !== path) {
    return new Response(null, {
      status: 301,
      headers: { location: `${SITE_ORIGIN}${moved}${url.search}`, "cache-control": "public, max-age=86400" },
    });
  }
  const to = REDIRECTS[path];
  if (to) {
    return new Response(null, {
      status: 301,
      headers: { location: `${SITE_ORIGIN}${to}`, "cache-control": "public, max-age=86400" },
    });
  }
  // The new domain never had the old-design addresses: they are plain 404s there, not kept rules.
  if (MIGRATED && !LEGACY_HOSTS.includes(host)) return null;
  if (GONE_PREFIXES.some((p) => path === p || path.startsWith(p + "/"))) {
    return new Response(
      '<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page removed — WildParkRoutes</title></head><body style="font-family:sans-serif;padding:3rem;text-align:center"><h1>This page has been permanently removed</h1><p><a href="/destinations">Explore our destination guides</a></p></body></html>',
      {
        status: 410,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "x-robots-tag": "noindex, nofollow",
          "cache-control": "public, max-age=86400",
        },
      },
    );
  }
  return null;
}
