// Every legacy address pattern answers with ONE 301 hop to a final 200 page (locale kept when that page exists),
// or with 404/410 when it cannot be mapped — never a redirect chain, a loop or a redirect to an unrelated page.
import { describe, expect, it } from "vitest";
import { GUIDES, destinationPath } from "@/lib/routes/paths";
import { GEO, TRANSLATED } from "./repoRows";
import { resolveUrl, setResolverRows } from "./resolveUrl";
import { repoRows } from "./repoRows";
import { WORLD_ROWS } from "./fixtureWorld";
import { REDIRECTS } from "@/lib/seo/legacy";

function hops(url: string) {
  const seen: string[] = [];
  let r = resolveUrl(url), at = url;
  while (r.status === 301 || r.status === 302) {
    seen.push(`${r.status} ${at}`);
    if (seen.length > 3 || !r.location) break;
    at = r.location; r = resolveUrl(at);
  }
  return { final: at, status: r.status, redirects: seen.length };
}
const slugs = Object.keys(GEO);
const sample = (xs: string[], n: number) => xs.filter((_, i) => i % Math.max(1, Math.floor(xs.length / n)) === 0);

describe("legacy URLs: one 301 to the final page, or 404", () => {
  it("/destinations/<slug> (en) for every place → one 301 to the place page", () => {
    for (const s of slugs) {
      const h = hops(`/destinations/${s}`);
      if (/^[a-z]{2}$/.test(s)) continue; // two-letter place slugs collide with country codes and are served as countries
      expect([h.redirects, h.status, h.final], s).toEqual([1, 200, destinationPath(s)]);
    }
  });
  it("/de|fr/destinations/<slug> → one 301, to the localized page when translated, else the English page", () => {
    for (const l of ["de", "fr"] as const) for (const s of slugs) {
      if (/^[a-z]{2}$/.test(s)) continue;
      const h = hops(`/${l}/destinations/${s}`);
      const want = TRANSLATED[l].includes(s) ? destinationPath(s, l) : destinationPath(s);
      expect([h.redirects, h.status, h.final], `${l} ${s}`).toEqual([1, 200, want]);
    }
  });
  it("old root guide addresses (/<slug>-glamping, -best-time-to-visit, …) → one 301 when the guide exists, else 404", () => {
    let redirected = 0, gone = 0;
    for (const s of slugs.filter((x) => GEO[x].startsWith("us/"))) for (const g of GUIDES) {
      const h = hops(`/${s}-${g.legacySuffix}`);
      if (h.redirects) { redirected++; expect([h.redirects, h.status], `${s} ${g.segment}`).toEqual([1, 200]); }
      else { gone++; expect(h.status).toBe(404); }
    }
    // smokies-merge-1: great-smoky-mountains-national-park is no longer in GEO (merged into the
    // canonical great-smoky-mountains), so its 4 old-style guide addresses are no longer iterated here
    // at all (not reclassified to "gone" -- simply outside the `slugs` list this test walks).
    expect(redirected).toBe(1852);
    expect(gone).toBe(144);
  });
  it("root single-segment place slugs → one 301; unknown slugs → 404", () => {
    for (const s of sample(slugs.filter((x) => !/^[a-z]{2}$/.test(x)), 300)) expect(hops(`/${s}`).redirects, s).toBe(1);
    expect(resolveUrl("/destinations/not-a-place").status).toBe(404);
    expect(resolveUrl("/de/destinations/not-a-place").status).toBe(404);
    expect(resolveUrl("/not-a-place-glamping").status).toBe(404);
  });
  it("old fly-and-drive slugs from an earlier slugify redirect once or 404", () => {
    const h = hops("/fly-and-drive/r-ros-rrs-femundsmarka-national-park");
    expect(h.redirects <= 1 && (h.status === 200 || h.status === 404)).toBe(true);
  });
  it("old-links-map-1: the authority archive's /index.html|.htm → one 301 to our real homepage (200), not /destinations", () => {
    for (const p of ["/index.html", "/index.htm", "/INDEX.HTML"]) {
      const h = hops(p);
      expect([h.redirects, h.status, h.final], p).toEqual([1, 200, "/"]);
    }
  });
  it("old-links-map-1: archive-verified African/Asian country codes with zero published places still land on the /destinations hub (200), not an invented country page", () => {
    for (const p of ["/af/zimb.htm", "/af/zamb.htm", "/af/ugan.htm", "/in/in.htm"]) {
      const h = hops(p);
      expect([h.redirects, h.status, h.final], p).toEqual([1, 200, "/destinations"]);
    }
  });
  it("every address derived from the retired Great Smoky duplicate slug → one 301 to a canonical 200 page", () => {
    const OLD = "great-smoky-mountains-national-park";
    const entries = Object.entries(REDIRECTS).filter(([from]) => from.includes(OLD));
    // 38 = place page 3 (en/de/fr) + flat /destinations/<slug> 3 + root /<slug> 1 + four place guides × en/de/fr 12
    // + four old root guide addresses 4 + rv-camping 3 + no-reservation 3 + trip-builder 3
    // + fly-and-drive 6 (mcghee-tys- from the live sitemap and knoxville-tys-, each en/de/fr).
    // It was 7 (place en/de/fr + four English guides) before the full enumeration; raise it only with a
    // new address pattern that really derives from the retired slug.
    expect(entries.length).toBe(38);
    // Family targets (rv-camping, no-reservation, fly-and-drive) depend on stored facts the repo lacks, so
    // resolve against the same live-sitemap-proven rows linkGraph and seoInvariants use.
    setResolverRows(WORLD_ROWS);
    try { for (const [from, to] of entries) {
      expect(to.includes(OLD), from).toBe(false);
      expect(to in REDIRECTS, from).toBe(false); // no chain inside the table
      expect(to === "/" || to === "/de" || to === "/fr", from).toBe(false); // never the home page
      expect(to.includes("great-smoky-mountains"), from).toBe(true);
      const h = hops(from);
      expect([h.redirects, h.status, h.final], from).toEqual([1, 200, to]);
    } } finally { setResolverRows(repoRows()); }
  });
});
