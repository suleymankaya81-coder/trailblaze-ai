// internal-links-1: read-only link-graph extraction.
//
// trust-1 hygiene fix: this file's own name matches vitest's default test-file glob
// (**/*.{test,spec}.ts, which is NOT scoped to src/test/ -- an earlier assumption here was wrong),
// so a bare `vitest run` picked it up and re-wrote its own raw/*.json output as a side effect on
// every run. A vitest config `test.exclude` override was tried and rejected: adding one caused an
// unrelated, severe blow-up in test discovery (1286 files / 12700 tests instead of ~130/~925) in
// this repo's bundled @lovable.dev/vite-tanstack-config setup, for reasons not safe to chase down
// inside this task. Renaming the file away from *.test.ts was also rejected: vitest then refuses to
// run it even when given as an explicit path (it checks the include glob before honouring a direct
// file argument). The fix that actually works, and matches this repo's own existing convention for
// scratch/audit tests (see UX_DUMP_DIR in src/test/ux/dumpFamilies.test.ts): self-skip unless an
// explicit env var says otherwise. Run it on purpose with:
//   RUN_EXTRACT=1 npx vitest run scripts/audits/internal-links-1/extract.test.ts
// A bare `vitest run` now always skips it (describe.skipIf below), so the default suite has no file
// side effects. It writes inbound.csv, families.csv, depth.csv and raw/*.json next to itself when
// run; it changes nothing else.
//
// Methodology (every number below is fixture/repo-derived, never a live DB read -- this sandbox
// cannot reach the project's current database host, same constraint as every other audit task this
// session):
//  - Sitewide chrome (Footer, Header): rendered once each via renderToStaticMarkup. Both are the
//    SAME component tree on every page (confirmed by reading their source), so one render gives an
//    exact per-page link count/href list; no need to re-render per page.
//  - Page population per family: the real sitemap builder (`buildChildSitemap`, src/lib/seo/
//    sitemap.server.ts) run against the same fakeFetch/WORLD_ROWS fixture the existing
//    linkGraph.test.ts and seoInvariants.test.ts suites already use -- WORLD_ROWS enriches the
//    on-disk destination-geo.json/content-pipeline rows with real live-sitemap evidence captured
//    2026-11-27 (src/test/fixtures/live-family-pages.json), so family-eligibility counts match the
//    last known-real counts rather than this sandbox's incomplete per-row data.
//  - Per-family outgoing-link stats: rendered from the existing captured "live loader data" fixtures
//    this repo already maintains for UX/partner-coverage testing (FAMILY_SAMPLES, SAMPLE_PAGES) plus
//    one new render each for home, the gear hub/guides/one category, and the three legal pages
//    (none of which need loader data beyond what their own route files already provide offline).
//  - Click depth / low-inbound / orphans: computed structurally. Reading the country-hub route
//    (destinations.$slug.index.tsx) and CountryExplorationMap.tsx confirms the country hub's place
//    list has no slice/cap in the component -- `visible` defaults (no search/region filter applied
//    in SSR) to the FULL `places` array, so every place gets a direct link from its own country hub
//    on every real page. Depth from home is therefore uniformly 2 (home -> country hub -> place) for
//    every place with a representable country (all of them: COUNTRY_DIRECTORY covers exactly the 40
//    countries destination-geo.json uses). Reciprocal NearbyPlaces inbound counts are computed
//    directly from the committed src/data/nearby.json (6 nearest per place; symmetry is NOT
//    guaranteed, so a place's inbound-from-neighbors count can be 0-6 independent of its own list).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { describe, it, vi } from "vitest";

const DIR = "scripts/audits/internal-links-1";
mkdirSync(`${DIR}/raw`, { recursive: true });

let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => (await import("../../../src/test/ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { COUNTRY_DIRECTORY } from "@/lib/data/countryDirectory";
import { renderRoute } from "../../../src/test/ux/familyHarness";
import { FAMILY_SAMPLES } from "../../../src/test/ux/familySamples";
import { SAMPLE_PAGES } from "../../../src/test/ux/samples";
import { renderPlace } from "../../../src/test/ux/renderPlace";
import { WORLD_ROWS, fakeFetch } from "../../../src/test/fixtureWorld";
import { GEO, TRANSLATED, repoRows } from "../../../src/test/repoRows";
import { setResolverRows } from "../../../src/test/resolveUrl";
import { CHILDREN, buildChildSitemap } from "@/lib/seo/sitemap.server";
import cyclingCategory from "@/data/gear-categories/cycling.json";
import nearby from "@/data/nearby.json";

const SITE = "https://wildparkroutes.com";
const hrefs = (html: string) => [...html.matchAll(/<a\s[^>]*\bhref="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const isInternal = (h: string) => h.startsWith("/") || h.startsWith(SITE);
const asPath = (h: string) => (h.startsWith(SITE) ? h.slice(SITE.length) || "/" : h);
const internalPaths = (html: string) => hrefs(html).filter(isInternal).map(asPath);

describe.skipIf(!process.env.RUN_EXTRACT)("internal-links-1 extraction", () => {
  it("renders sitewide chrome, family samples, sitemaps, and writes CSVs", async () => {
    // --- A. Sitewide chrome (Footer/Header): exact per-page link table ---
    PATHNAME = "/";
    const footerHtml = renderToStaticMarkup(createElement(Footer));
    const headerHtml = renderToStaticMarkup(createElement(Header));
    const footerLinks = internalPaths(footerHtml);
    const headerLinks = internalPaths(headerHtml);
    const countFreq = (paths: string[]) => paths.reduce<Record<string, number>>((m, p) => ((m[p] = (m[p] ?? 0) + 1), m), {});
    const footerFreq = countFreq(footerLinks), headerFreq = countFreq(headerLinks);
    writeFileSync(`${DIR}/raw/sitewide.json`, JSON.stringify({
      countryDirectoryLength: COUNTRY_DIRECTORY.length,
      footer: { totalLinks: footerLinks.length, byTarget: footerFreq },
      header: { totalLinks: headerLinks.length, byTarget: headerFreq, mobileNavInSsr: headerHtml.includes('<nav class="border-t border-border bg-background md:hidden">') },
    }, null, 1));

    // --- B. Page population per family: real sitemap builder against WORLD_ROWS fixture ---
    setResolverRows(WORLD_ROWS);
    vi.stubEnv("SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    vi.stubGlobal("fetch", vi.fn(async (u: string) => fakeFetch(u)));
    const sitemapCounts: Record<string, number> = {};
    for (const child of CHILDREN) {
      const res = await buildChildSitemap(child);
      if (!res) continue;
      const xml = await res.text();
      sitemapCounts[child] = (xml.match(/<loc>/g) ?? []).length;
    }
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    writeFileSync(`${DIR}/raw/sitemap-counts.json`, JSON.stringify(sitemapCounts, null, 1));

    // --- C. Per-family outgoing-link stats: render every available real fixture ---
    const perPage: { id: string; family: string; locale: string; internalLinks: number; totalLinks: number; html: string }[] = [];
    for (const s of FAMILY_SAMPLES) {
      try {
        const html = await renderRoute(s.fixture);
        perPage.push({ id: s.id, family: s.family, locale: s.locale, internalLinks: internalPaths(html).length, totalLinks: hrefs(html).length, html });
      } catch (e) { perPage.push({ id: s.id, family: s.family, locale: s.locale, internalLinks: -1, totalLinks: -1, html: `RENDER-FAIL ${String(e).slice(0, 200)}` }); }
    }
    for (const s of SAMPLE_PAGES) {
      const html = renderPlace(s.fixture as never);
      perPage.push({ id: s.id, family: `place (${s.access})`, locale: s.locale, internalLinks: internalPaths(html).length, totalLinks: hrefs(html).length, html });
    }
    // Home page: minimal real loader shape (HomepageDestination[]), empty is a valid real state (catch-fallback in index.tsx).
    {
      PATHNAME = "/";
      const html = await renderRoute({ path: "/", routeId: "/", params: {}, loaderData: { homeDestinations: [] } });
      perPage.push({ id: "home-en", family: "home", locale: "en", internalLinks: internalPaths(html).length, totalLinks: hrefs(html).length, html });
    }
    // Gear hub + 3 guide articles + 1 category: none of these routes need DB loader data (confirmed by reading each route file).
    for (const [id, routeId, params] of [
      ["gear-index-en", "/gear/", {}], ["gear-bikepacking-en", "/gear/7-bikepacking-essentials", {}],
      ["gear-cycling-en", "/gear/best-cycling-accessories", {}], ["gear-repair-en", "/gear/bike-repair-kit-essentials", {}],
      ["gear-category-cycling-en", "/gear/category/$key", { key: "cycling" }],
    ] as [string, string, Record<string, string>][]) {
      try {
        PATHNAME = routeId.replace("$key", params.key ?? "");
        const loaderData = params.key ? cyclingCategory : {};
        const html = await renderRoute({ path: PATHNAME, routeId, params, loaderData });
        perPage.push({ id, family: "gear", locale: "en", internalLinks: internalPaths(html).length, totalLinks: hrefs(html).length, html });
      } catch (e) { perPage.push({ id, family: "gear", locale: "en", internalLinks: -1, totalLinks: -1, html: `RENDER-FAIL ${String(e).slice(0, 200)}` }); }
    }
    // Legal/static pages: StaticPageLayout, no loader.
    for (const [id, routeId] of [["legal-about-en", "/about"], ["legal-privacy-en", "/privacy"], ["legal-terms-en", "/terms"]] as [string, string][]) {
      try {
        PATHNAME = routeId;
        const html = await renderRoute({ path: routeId, routeId, params: {}, loaderData: {} });
        perPage.push({ id, family: "legal", locale: "en", internalLinks: internalPaths(html).length, totalLinks: hrefs(html).length, html });
      } catch (e) { perPage.push({ id, family: "legal", locale: "en", internalLinks: -1, totalLinks: -1, html: `RENDER-FAIL ${String(e).slice(0, 200)}` }); }
    }
    writeFileSync(`${DIR}/raw/per-page.json`, JSON.stringify(perPage.map(({ html, ...rest }) => rest), null, 1));
    // Rendered HTML itself is intentionally not written to disk (debugging scratch, several MB);
    // per-page.json's link counts are the only thing report.md/families.csv draw from.

    // --- D. Depth / inbound-from-neighbors (pure data, no rendering) ---
    const rows = repoRows();
    const nb = nearby as Record<string, [string, number][]>;
    const inboundFromNeighbors: Record<string, number> = {};
    for (const slug of Object.keys(nb)) inboundFromNeighbors[slug] = 0;
    for (const [, list] of Object.entries(nb)) for (const [target] of list) inboundFromNeighbors[target] = (inboundFromNeighbors[target] ?? 0) + 1;
    const depthRows = rows.map((r) => {
      const hasCountryHub = COUNTRY_DIRECTORY.some((c) => c.code === r.country_code);
      const inboundHub = (hasCountryHub ? 1 : 0) + 1 /* region hub always links its own places */;
      const inboundNeighbors = inboundFromNeighbors[r.slug] ?? 0;
      return { slug: r.slug, country: r.country_code, region: r.region_slug, depthFromHome: hasCountryHub ? 2 : null, inboundHubLinks: inboundHub, inboundNeighborLinks: inboundNeighbors, inboundTotalStructural: inboundHub + inboundNeighbors };
    });
    writeFileSync(`${DIR}/raw/depth-rows.json`, JSON.stringify(depthRows, null, 1));

    // --- E. en/de/fr destination counts for the write-up ---
    writeFileSync(`${DIR}/raw/translated-counts.json`, JSON.stringify({ en: rows.length, de: TRANSLATED.de.length, fr: TRANSLATED.fr.length }, null, 1));
    void GEO;
  }, 180_000);
});
