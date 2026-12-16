import { SITE_ORIGIN } from "@/config/site";
import { legalSitemapEntries } from "@/lib/legal/legalPages";
import { canonicalPath, COUNTRIES, GUIDES, countryPath, destinationGeo, destinationPath, parseLegacyGuidePath, regionPath, regionSlugsOf } from "@/lib/routes/paths";
import { CORRIDORS } from "@/lib/seo/corridors";
// Server-only: sitemap index at /sitemap.xml plus child sitemaps under
// /sitemaps/*.xml, built live from published rows — never edited by hand.

import { landingCoverAssets } from "@/lib/data/landingCoverAssets";
import { toAbsoluteImageUrl } from "./imageCredit";
import { LOOPS, guideDestFromRow } from "./guides";
import { hreflangLocales, localeIndexing } from "./localeGate";
import { areaBestTimeFamily, flyDriveFamily, noReservationFamily, noReservationHubFamily, placeGuideFamily, placePageFamily, rvCampingFamily } from "./families";
import bestTimeAreas from "@/data/best-time-areas.json";

const STATIC_PATHS = ["/", "/destinations", "/about", "/contact", "/data-sources", "/road-trips", "/corridors", "/trip-guides", "/national-park-trip-planner", "/fly-and-drive", "/rv-camping", noReservationHubFamily("en").path!, noReservationHubFamily("de").path!, "/airport-to-park", "/de/airport-to-park", ...CORRIDORS.filter((c) => !c.pilot).map((c) => `/corridors/${c.slug}`), "/gear", "/gear/7-bikepacking-essentials", "/gear/best-cycling-accessories", "/gear/bike-repair-kit-essentials", ...["camping", "hiking", "cycling", "lights", "apparel", "eyewear", "bags"].map((k) => `/gear/category/${k}`)];
// de-nores-seo-fix: /de/no-reservation is now listed too (it previously was not, so it never reached the
// sitemap even though the route itself answers 200 with a correct canonical and hreflang pair).
// airport-guide-1: /de/airport-to-park is listed explicitly too, same reasoning.
const BASE_URL = SITE_ORIGIN;
const GUIDE_TYPES = ["best-time-to-visit", "things-to-do", "itinerary", "glamping"] as const;

type Url = { loc: string; lastmod?: string; images?: string[]; alternates?: { lang: string; href: string }[] };
const MAX_IMAGES = 10;

export function uniqueImages(urls: (string | null | undefined)[]): string[] {
  const out: string[] = [];
  for (const raw of urls) {
    const url = toAbsoluteImageUrl(raw);
    if (url && !out.includes(url)) out.push(url);
    if (out.length >= MAX_IMAGES) break;
  }
  return out;
}

// Same precedence as the guide page: verified asset, own cover, then that destination's hero.
export function guideCover(path: string, cover: string | null, destinationHero: string | null | undefined): string | null {
  return toAbsoluteImageUrl(landingCoverAssets[path] ?? cover ?? destinationHero ?? null);
}

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

async function fetchAll<T>(query: string): Promise<T[]> {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!SUPABASE_URL || !KEY) throw new Error("Missing SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY");
  const headers: Record<string, string> = { apikey: KEY };
  if (!isNewSupabaseApiKey(KEY)) headers.Authorization = `Bearer ${KEY}`;
  // The API caps each response at 1000 rows, so page through all of them.
  const PAGE = 1000;
  const out: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${query}&limit=${PAGE}&offset=${offset}`, { headers });
    if (!res.ok) throw new Error(`sitemap fetch failed: ${res.status}`);
    const rows = (await res.json()) as T[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

export function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function xml(body: string): Response {
  return new Response(body, {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

/** Every listed address is emitted in its canonical (country/region) form. */
function canonicalLoc(loc: string): string {
  return loc.startsWith(SITE_ORIGIN) ? SITE_ORIGIN + canonicalPath(loc.slice(SITE_ORIGIN.length) || "/") : loc;
}

// No country page (or region pages) once a country has zero published places: avoids an empty /destinations/{cc} URL in the sitemap.
const geoPathsOf = (c: string, locale: "en" | "de" | "fr") => (regionSlugsOf(c).length === 0 ? [] : [countryPath(c, locale), ...regionSlugsOf(c).map((r) => regionPath(c, r, locale))]);
const geoPaths = (locale: "en" | "de" | "fr") => Object.keys(COUNTRIES).flatMap((c) => geoPathsOf(c, locale));
const inCountry = (slug: string, country: string | null) => !country || destinationGeo(slug)?.country === country;

/** en / de / x-default alternates for a destination with a published German version. */
export function destinationAlternates(slug: string, locales: ("de" | "fr")[] = ["de"]): { lang: string; href: string }[] {
  const en = SITE_ORIGIN + destinationPath(slug, "en");
  return [{ lang: "en", href: en }, ...locales.map(lang => ({ lang, href: SITE_ORIGIN + destinationPath(slug, lang) })), { lang: "x-default", href: en }];
}

/** More URLs than this sharing one lastmod day in a sitemap file means a bulk write, not content changes. */
export const BULK_LASTMOD_THRESHOLD = 20;

/**
 * lastmod only from real content dates: a day shared by more than BULK_LASTMOD_THRESHOLD URLs in one
 * file is a bulk timestamp (batch scripts, migrations), so those URLs get no lastmod at all.
 */
export function realLastmods(urls: Url[]): Url[] {
  const perDay = new Map<string, number>();
  for (const u of urls) if (u.lastmod) perDay.set(u.lastmod.slice(0, 10), (perDay.get(u.lastmod.slice(0, 10)) ?? 0) + 1);
  return urls.map((u) => (u.lastmod && (perDay.get(u.lastmod.slice(0, 10)) ?? 0) > BULK_LASTMOD_THRESHOLD ? { ...u, lastmod: undefined } : u));
}

export function urlsetXml(input: Url[]): string {
  const urls = realLastmods(input);
  return (
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ...urls.map(
        (u) =>
          `  <url><loc>${xmlEscape(canonicalLoc(u.loc))}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}${(u.images ?? [])
            .map((i) => `<image:image><image:loc>${xmlEscape(i)}</image:loc></image:image>`)
            .join("")}${(u.alternates ?? []).map((a) => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${xmlEscape(a.href)}"/>`).join("")}</url>`,
      ),
      "</urlset>",
    ].join("\n")
  );
}

function urlset(urls: Url[]): Response {
  return xml(urlsetXml(urls));
}

type ChangedPage = { loc: string; updatedAt: string };

/** RSS is accepted by Google as a recent-URL feed; dates belong to the stored page, never the run. */
export function changeLogXml(pages: ChangedPage[]): string {
  const unique = new Map<string, ChangedPage>();
  for (const page of pages) {
    if (!Number.isFinite(Date.parse(page.updatedAt))) continue;
    const loc = canonicalLoc(page.loc);
    if (new URL(loc).origin !== BASE_URL) continue;
    const previous = unique.get(loc);
    if (!previous || Date.parse(page.updatedAt) > Date.parse(previous.updatedAt)) unique.set(loc, { ...page, loc });
  }
  const recent = [...unique.values()].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 1000);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    '<title>WildParkRoutes — published page updates</title>',
    `<link>${BASE_URL}/</link>`,
    '<description>Recent updates to published destination and guide records.</description>',
    `<atom:link href="${BASE_URL}/change-log.xml" rel="self" type="application/rss+xml"/>`,
    ...recent.map(page => `<item><title>${xmlEscape(new URL(page.loc).pathname)}</title><link>${xmlEscape(page.loc)}</link><guid isPermaLink="true">${xmlEscape(page.loc)}</guid><pubDate>${new Date(page.updatedAt).toUTCString()}</pubDate></item>`),
    '</channel></rss>',
  ].join('\n');
}

export async function buildChangeLogResponse(): Promise<Response> {
  try {
    const [destinations, translations, guides] = await Promise.all([
      fetchAll<{ slug: string; updated_at: string }>('destinations?select=slug,updated_at&status=eq.published&order=slug.asc'),
      fetchAll<{ entity_id: string; locale: string; updated_at: string }>('content_translations?select=entity_id,locale,updated_at&entity_type=eq.destination&status=eq.published&locale=in.(de,fr)&order=entity_id.asc,locale.asc'),
      fetchAll<{ path: string; updated_at: string }>('seo_landing_pages?select=path,updated_at&status=eq.published&indexable=eq.true&order=path.asc'),
    ]);
    const published = new Set(destinations.map(page => page.slug));
    const pages: ChangedPage[] = [
      ...destinations.filter(page => destinationGeo(page.slug)).map(page => ({ loc: BASE_URL + destinationPath(page.slug), updatedAt: page.updated_at })),
      ...translations.filter(page => published.has(page.entity_id) && destinationGeo(page.entity_id) && (page.locale === 'de' || page.locale === 'fr')).map(page => ({ loc: BASE_URL + destinationPath(page.entity_id, page.locale === 'fr' ? 'fr' : 'de'), updatedAt: page.updated_at })),
      ...guides.map(page => ({ loc: BASE_URL + page.path, updatedAt: page.updated_at })),
    ];
    return new Response(changeLogXml(pages), { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  } catch (error) {
    console.error('[change-log]', error);
    return new Response('Change log temporarily unavailable', { status: 503 });
  }
}

// Destination and guide sitemaps are split per country (us-destinations, de-us-destinations, us-guides-glamping, ...).
const PER_COUNTRY = ["destinations", "de-destinations", "fr-destinations", ...GUIDE_TYPES.map((t) => `guides-${t}`)];
export const CHILDREN = ["pages", "fly-and-drive", "no-reservation", "rv-camping", "road-trips", "best-time", ...Object.keys(COUNTRIES).flatMap((c) => PER_COUNTRY.map((n) => (/^(de|fr)-/.test(n) ? `${n.slice(0, 2)}-${c}-${n.slice(3)}` : `${c}-${n}`)))];
// Pre-split names stay answerable for crawlers that cached them; they are no longer listed.
const ALIASES: Record<string, string> = { de: "de-destinations", destinations: "destinations", ...Object.fromEntries(GUIDE_TYPES.map((t) => [`guides-${t}`, `guides-${t}`])) };

/** "us-guides-glamping" → { country: "us", kind: "guides-glamping" }; legacy names have no country. */
export function parseChild(name: string): { country: string | null; kind: string } | null {
  if (name in ALIASES) return { country: null, kind: ALIASES[name] };
  if (!CHILDREN.includes(name)) return null;
  if (["pages", "fly-and-drive", "no-reservation", "rv-camping", "road-trips", "best-time"].includes(name)) return { country: null, kind: name };
  const locale = /^(de|fr)-[a-z]{2}-/.test(name) ? name.slice(0, 2) : null;
  const rest = locale ? name.slice(3) : name;
  const country = rest.split("-")[0];
  if (!(country in COUNTRIES)) return { country: null, kind: name };
  const kind = rest.slice(country.length + 1);
  return { country, kind: locale ? `${locale}-${kind}` : kind };
}

// A country keeps its sitemap children out of the index until it has at least one published
// place; parseChild/buildChildSitemap stay generic so the file is served (empty) if hit directly,
// and starts listing real URLs the moment destination-geo.json picks up its first published row.
const hasPublishedPlaces = (country: string | null) => !country || regionSlugsOf(country).length > 0;
export async function buildSitemapResponse(_origin?: string): Promise<Response> {
  const french = await fetchAll<{ entity_id: string }>("content_translations?select=entity_id&entity_type=eq.destination&locale=eq.fr&status=eq.published&order=entity_id.asc");
  const frenchCountries = new Set(french.map(row => destinationGeo(row.entity_id)?.country));
  return xml(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...CHILDREN.filter((c) => {
        const child = parseChild(c);
        return hasPublishedPlaces(child?.country ?? null) && (child?.kind !== "fr-destinations" || frenchCountries.has(child.country ?? ""));
      }).map((c) => `  <sitemap><loc>${BASE_URL}/sitemaps/${c}.xml</loc></sitemap>`),
      "</sitemapindex>",
    ].join("\n"),
  );
}

/** Country/region climate-average pages in every language they exist in, with hreflang; no lastmod (no per-page content date). */
export function bestTimeSitemapUrls(): Url[] {
  const areas = [...bestTimeAreas.countries.map((c) => ({ country: c, region: null as string | null })), ...bestTimeAreas.regions.map((g) => ({ country: g.split("/")[0], region: g.split("/")[1] }))];
  const out: Url[] = [];
  for (const a of areas) {
    const langs = (["en", "de", "fr"] as const).map((l) => [l, areaBestTimeFamily(a, l)] as const).filter(([, f]) => f.inSitemap && f.path);
    const alternates = langs.length > 1 ? [...langs.map(([l, f]) => ({ lang: l, href: `${BASE_URL}${f.path}` })), { lang: "x-default", href: `${BASE_URL}${langs.find(([l]) => l === "en")?.[1].path ?? langs[0][1].path}` }] : undefined;
    for (const [, f] of langs) out.push({ loc: `${BASE_URL}${f.path}`, alternates });
  }
  return out;
}

// Returns null for unknown child names (caller falls through to 404).
export async function buildChildSitemap(name: string): Promise<Response | null> {
  const parsed = parseChild(name);
  if (!parsed) return null;
  const { country } = parsed;
  name = parsed.kind;
  // Legal pages (en + de) carry their own language pair; see legalPages.ts.
  if (name === "pages") return urlset([...legalSitemapEntries().map((e) => ({ loc: `${BASE_URL}${e.path}`, alternates: e.alternates })), ...[...STATIC_PATHS, "/de", "/de/destinations", "/fr", "/fr/destinations"].map((p) => ({ loc: `${BASE_URL}${p}`, ...(["/", "/destinations", "/de", "/de/destinations", "/fr", "/fr/destinations"].includes(p) ? { alternates: ["en", "de", "fr", "x-default"].map(lang => ({ lang, href: `${BASE_URL}${lang === "en" || lang === "x-default" ? (p.endsWith("destinations") ? "/destinations" : "/") : `/${lang}${p.endsWith("destinations") ? "/destinations" : ""}`}` })) } : {}) }))]);
  if (name === "best-time") return urlset(bestTimeSitemapUrls());
  try {
    if (name === "de-destinations" || name === "fr-destinations") {
      const locale = name === "fr-destinations" ? "fr" : "de";
      const otherLocale = locale === "fr" ? "de" : "fr";
      const other = new Set((await fetchAll<{ entity_id: string }>(`content_translations?select=entity_id&entity_type=eq.destination&locale=eq.${otherLocale}&status=eq.published&order=entity_id.asc`)).map(r => r.entity_id));
      const rows = await fetchAll<{ entity_id: string; updated_at: string }>(
        `content_translations?select=entity_id,updated_at&entity_type=eq.destination&locale=eq.${locale}&status=eq.published&order=entity_id.asc`,
      );
      // The optional locale index gate (localeGate.ts) keeps thin translations out of the sitemap.
      const publishedRows = rows.filter(r => destinationGeo(r.entity_id) && inCountry(r.entity_id, country) && localeIndexing(r.entity_id, locale).indexable);
      const translatedGeo = new Set<string>();
      for (const row of publishedRows) {
        const geo = destinationGeo(row.entity_id);
        if (!geo) continue;
        translatedGeo.add(countryPath(geo.country, locale));
        translatedGeo.add(regionPath(geo.country, geo.region, locale));
      }
      return urlset([
        ...(country ? [...translatedGeo] : [`/${locale}`, `/${locale}/destinations`, ...(locale === "de" ? ["/de/road-trips"] : []), ...translatedGeo]).map((p) => ({ loc: `${BASE_URL}${p}` })),
        ...publishedRows.map((r) => ({ loc: `${BASE_URL}${destinationPath(r.entity_id, locale)}`, lastmod: new Date(r.updated_at).toISOString(), alternates: destinationAlternates(r.entity_id, hreflangLocales(r.entity_id, (["de", "fr"] as const).filter(l => l === locale || other.has(r.entity_id)))) })),
      ]);
    }
    if (name === "destinations") {
      const de = new Set((await fetchAll<{ entity_id: string }>("content_translations?select=entity_id&entity_type=eq.destination&locale=eq.de&status=eq.published")).map((r) => r.entity_id));
      const fr = new Set((await fetchAll<{ entity_id: string }>("content_translations?select=entity_id&entity_type=eq.destination&locale=eq.fr&status=eq.published&order=entity_id.asc")).map((r) => r.entity_id));
      const rows = (await fetchAll<{ slug: string; updated_at: string; hero_image: string | null; gallery: string[] | null; tagline: string | null }>(
        "destinations?select=slug,updated_at,hero_image,gallery,tagline&status=eq.published&order=slug.asc",
      )).filter((d) => placePageFamily({ slug: d.slug, tagline: d.tagline, heroImage: d.hero_image }).inSitemap);
      return urlset([
        ...(country ? geoPathsOf(country, "en") : geoPaths("en")).map((p) => ({ loc: `${BASE_URL}${p}` })),
        ...rows.filter((d) => inCountry(d.slug, country)).map((d) => ({
          loc: `${BASE_URL}/destinations/${d.slug}`,
          lastmod: new Date(d.updated_at).toISOString(),
          images: uniqueImages([d.hero_image, ...(d.gallery ?? [])]),
          alternates: (() => { const ls = hreflangLocales(d.slug, (["de", "fr"] as const).filter(l => (l === "de" ? de : fr).has(d.slug))); return ls.length ? destinationAlternates(d.slug, ls) : undefined; })(),
        })),
      ]);
    }
    if (name === "fly-and-drive") {
      const rows = await fetchAll<{ slug: string; name: string; updated_at: string; hero_image: string | null; nearest_airport_code: string | null; nearest_airport_name: string | null; drive_minutes: number | null; drive_miles: number | null; access_type: string | null }>(
        "destinations?select=slug,name,updated_at,hero_image,nearest_airport_code,nearest_airport_name,drive_minutes,drive_miles,access_type&status=eq.published&order=slug.asc",
      );
      const urls: Url[] = [];
      for (const d of rows) {
        const f = flyDriveFamily({ slug: d.slug, name: d.name, airportCode: d.nearest_airport_code, airportName: d.nearest_airport_name, driveMinutes: d.drive_minutes, driveMiles: d.drive_miles, accessType: d.access_type });
        if (f.inSitemap && f.path) urls.push({ loc: `${BASE_URL}${f.path}`, images: uniqueImages([d.hero_image]) });
      }
      return urlset(urls);
    }
    if (name === "road-trips") return urlset([{ loc: `${BASE_URL}/road-trips/north-coast-500` }, ...LOOPS.map((l) => ({ loc: `${BASE_URL}/road-trips/${l.slug}` }))]);
    if (name === "no-reservation" || name === "rv-camping") {
      const rows = await fetchAll<{ slug: string; name: string; updated_at: string; hero_image: string | null; nearest_airport_code: string | null; nearest_airport_name: string | null; drive_minutes: number | null; permit_level: "high" | "moderate" | "none" | null; permit_note: string | null; permit_headline: string | null; camping_score: number | null; best_season: string | null; access_type: string | null }>(
        "destinations?select=slug,name,updated_at,hero_image,nearest_airport_code,nearest_airport_name,drive_minutes,permit_level,permit_note,permit_headline,camping_score,best_season,access_type&status=eq.published&order=slug.asc",
      );
      const decide = name === "no-reservation" ? noReservationFamily : rvCampingFamily;
      return urlset(rows.flatMap((d) => {
        const f = decide(guideDestFromRow(d));
        return f.inSitemap && f.path ? [{ loc: `${BASE_URL}${f.path}`, images: uniqueImages([d.hero_image]) }] : [];
      }));
    }
    const suffix = name.slice("guides-".length);
    const rows = await fetchAll<{ path: string; updated_at: string; cover_image: string | null; destinations: { hero_image: string | null } | null }>(
      `seo_landing_pages?select=path,updated_at,cover_image,destinations(hero_image)&status=eq.published&indexable=eq.true&path=like.*-${suffix}&order=path.asc`,
    );
    const pageType = GUIDES.find((g) => g.legacySuffix === suffix)?.pageType ?? suffix;
    return urlset(rows.flatMap((p) => {
      const slug = parseLegacyGuidePath(p.path)?.slug ?? "";
      if (country && !inCountry(slug, country)) return [];
      const f = placeGuideFamily({ pageType, published: true, storedIndexable: true, destinationSlug: slug, destinationPublished: !!destinationGeo(slug), path: p.path });
      if (!f.inSitemap || !f.path) return [];
      const cover = guideCover(p.path, p.cover_image, p.destinations?.hero_image);
      return [{ loc: `${BASE_URL}${f.path}`, lastmod: new Date(p.updated_at).toISOString(), images: cover ? [cover] : [] }];
    }));
  } catch (err) {
    console.error("[sitemap]", err);
    return new Response("Sitemap temporarily unavailable", { status: 503 });
  }
}
