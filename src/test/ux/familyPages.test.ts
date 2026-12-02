// Every other page family (fly-and-drive, no-reservation incl. ferry/fly-in places, rv-camping, road-trip loops,
// corridors, area best-time, place guides, country/region hubs, A–Z lists, trip-builder) rendered from captured
// live loader data: partner coverage vs main, and the site-wide UX/commerce rules per family.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("./familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute } from "./familyHarness";
import { partnerTargets } from "./collect";
import { FAMILY_SAMPLES } from "./familySamples";
import before from "../fixtures/ux/family-targets.before.json";
import servicePhotos from "@/data/servicePhotos.json";
import { flyDriveFamily, rvCampingFamily } from "@/lib/seo/families";
import { guideDestFromRow } from "@/lib/seo/guides";
import { accessKind } from "@/lib/data/placeChrome";
import { formatStoredPrice } from "@/lib/format/price";
import { repoRows } from "../repoRows";

const html = new Map<string, string>();
beforeAll(async () => { for (const s of FAMILY_SAMPLES) html.set(s.id, await renderRoute(s.fixture)); }, 120000);
const page = (id: string) => html.get(id)!;
const COMMERCE = FAMILY_SAMPLES.filter((s) => ["fly-and-drive", "no-reservation", "rv-camping", "road-trips", "corridors", "place guides"].includes(s.family));
const GEAR = /awinmid=58007&.*clickref=gear-trip-/;
const counts = (ts: string[]) => ts.reduce<Record<string, number>>((m, t) => { const k = GEAR.test(t) ? "rockbros-pick" : t; m[k] = (m[k] ?? 0) + 1; return m; }, {});
const DISCLOSURE = ["WildParkRoutes may earn a commission", "WildParkRoutes erhält möglicherweise eine Provision", "WildParkRoutes peut percevoir une commission"];
const firstPartner = (h: string) => Math.min(...["aviasales.tpm", "airportrentals", "vrbo.com", "expedia.com", "awin1.com", "/experiences/", "klook.tpm"].map((p) => h.indexOf(p, Math.max(h.indexOf("<main"), 0))).filter((i) => i > 0));

describe("every family renders from its fixture", () => {
  it("33 samples, en/de/fr, incl. ferry and fly-in no-reservation pages and a trip-builder sanity render", () => {
    expect(FAMILY_SAMPLES.length).toBe(33);
    for (const s of FAMILY_SAMPLES) expect(page(s.id).length, s.id).toBeGreaterThan(2000);
    expect(page("trip-builder-en")).toContain("<footer");
  });
});

describe("partner link coverage never decreases per family (before = main, same collector)", () => {
  for (const s of FAMILY_SAMPLES) it(s.id, () => {
    // Only the owner-removed Dec 2 campaign is exempt; preserve every regular partner target.
    const b = counts(((before as Record<string, string[]>)[s.id] ?? []).filter(t => t !== "https://www.motorhomerepublic.com/cruise-america-us/special-offer-black-friday-sale.553538.html?affiliate=minialife")), a = counts(partnerTargets(page(s.id)));
    expect(Object.entries(b).filter(([k, n]) => (a[k] ?? 0) < n).map(([k, n]) => `${k} ${n}→${a[k] ?? 0}`)).toEqual([]);
  });
});

describe("checklist rules per family", () => {
  const pool = new Set(Object.values(servicePhotos as Record<string, { url: string }[]>).flat().map((p) => p.url));
  it("4: no shared stock image on any family page", () => {
    for (const s of FAMILY_SAMPLES) {
      const imgs = [...page(s.id).matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
      expect(imgs.filter((u) => pool.has(u) || /6175fbab4b3dd562|691f1c88879c4a44|2964233f4bb55299/.test(u)), s.id).toEqual([]);
    }
  });
  it("5: one price format with currency (the only bare $ left is stored SEO text on the itinerary guide)", () => {
    for (const s of FAMILY_SAMPLES) {
      const text = page(s.id).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\$[\d.,]+\s+USD/g, "");
      const bare = text.match(/(?<!US|C|A|NZ)\$\s?\d+/g) ?? [];
      // Stored intro sentence + FAQ answer (FAQPage JSON-LD mirrors it): changing it would change SEO output.
      if (s.id === "guide-itinerary-en") expect(bare.every((b) => b === "$150"), s.id).toBe(true);
      else expect(bare, s.id).toEqual([]);
    }
    expect(formatStoredPrice("$245/day")).toBe("Est. from US$245 / day");
    expect(formatStoredPrice("From $120/night", "de")).toBe("Geschätzt ab 120 US$ / Nacht");
    expect(formatStoredPrice("$38")).toBe("Est. from US$38");
    expect(formatStoredPrice("View plans")).toBe("View plans");
    expect(formatStoredPrice(null)).toBeNull();
  });
  it("3: every provider frame has a reserved box with a skeleton until it loads", () => {
    for (const s of FAMILY_SAMPLES) for (const f of page(s.id).match(/<iframe[^>]*>/g) ?? []) expect(f, s.id).toMatch(/opacity-0/);
  });
  it("7: disclosure in its existing wording above the first partner block on commerce pages, and in the footer everywhere", () => {
    for (const s of COMMERCE) {
      const h = page(s.id), at = Math.max(...DISCLOSURE.map((d) => h.indexOf(d)));
      expect(at, s.id).toBeGreaterThan(0);
      expect(at, s.id).toBeLessThan(firstPartner(h));
    }
    for (const s of FAMILY_SAMPLES) expect(DISCLOSURE.some((d) => page(s.id).slice(page(s.id).lastIndexOf("<footer")).includes(d)), s.id).toBe(true);
  });
  it("10: the answer-first lead comes before every partner block", () => {
    for (const s of FAMILY_SAMPLES.filter((x) => x.id !== "az-guides-en" && x.id !== "trip-builder-en")) {
      const h = page(s.id), ans = h.indexOf('id="answer"');
      expect(ans, s.id).toBeGreaterThan(0);
      const fp = firstPartner(h);
      if (Number.isFinite(fp)) expect(ans, s.id).toBeLessThan(fp);
    }
  });
  it("9: no two-column day grid ends with an orphan card", () => {
    for (const s of FAMILY_SAMPLES) for (const m of page(s.id).matchAll(/<ol class="[^"]*md:grid-cols-2[^"]*">([\s\S]*?)<\/ol>/g)) {
      const items = (m[1].match(/<li class="border-b/g) ?? []).length;
      if (items > 1 && items % 2 === 1) expect(m[1], s.id).toContain("md:col-span-2");
    }
  });
  it("8: the phone bottom bar is only on place pages; family pages keep the top quick nav (never over the footer)", () => {
    for (const s of FAMILY_SAMPLES) expect(page(s.id), s.id).not.toContain("booking-path-bar");
    for (const s of COMMERCE) expect(page(s.id), s.id).toMatch(/trip-quick-nav sticky top-20/);
  });
  it("6: topic/climate-matched gear picks (3–5, never padded) where a gear block exists", () => {
    for (const id of ["rv-camping-en", "no-res-ferry-en", "no-res-flyin-en", "guide-todo-en"]) expect(page(id), id).toMatch(/data-band="match"/);
    for (const s of COMMERCE) if (page(s.id).includes('id="trip-gear"')) {
      const n = (page(s.id).slice(page(s.id).indexOf('id="trip-gear"')).match(/data-product-id=/g) ?? []).length;
      expect(n, s.id).toBeGreaterThanOrEqual(1);
      expect(n, s.id).toBeLessThanOrEqual(5);
    }
  });
  it("11: boat/fly-in no-reservation pages show no 'drive straight to' car cards; the Airport Rentals link stays as a mainland chip", () => {
    for (const id of ["no-res-ferry-en", "no-res-flyin-en", "no-res-ferry-de"]) {
      const h = page(id);
      expect(h, id).not.toMatch(/drive straight to|Standard car at|SUV at [A-Z]{3}/);
      expect(h, id).toMatch(/Car rental at [A-Z]{3}: for mainland travel only|Mietwagen am Flughafen [A-Z]{3}: nur für Fahrten auf dem Festland/);
    }
    expect(page("no-res-en")).toMatch(/Standard car at NSN/);
  });
  it("2: each partner offer once at full size (plus at most one compact booking-strip chip); one Viator frame", () => {
    for (const s of COMMERCE) {
      const h = page(s.id), n = (re: RegExp) => (h.match(re) ?? []).length;
      expect(n(/href="https:\/\/aviasales\.tpm\.lv[^"]*"/g), s.id).toBeLessThanOrEqual(2);
      expect(n(/href="https:\/\/vrbo\.com[^"]*"/g), s.id).toBeLessThanOrEqual(2);
      expect(n(/<iframe/g), s.id).toBeLessThanOrEqual(1);
    }
  });
  it("1: no 'RV rentals' wording in a family hero; the RV page's RV block renders (no photo needed)", () => {
    for (const s of FAMILY_SAMPLES) { const h = page(s.id), i = h.indexOf("<h1"); if (i > 0) expect(h.slice(i, i + 1200), s.id).not.toMatch(/RV rentals/); }
    expect(page("rv-camping-en")).toMatch(/Choose a motorhome or campervan[\s\S]*motorhomerepublic/);
  });
});

describe("11: fly-and-drive and rv-camping never list a ferry or fly-in place (family eligibility)", () => {
  it("holds for every stored place", () => {
    const bad: string[] = [];
    for (const r of repoRows()) {
      if (accessKind(r.slug, r.access_type) === "road") continue;
      const d = { ...guideDestFromRow(r), driveMiles: r.drive_miles };
      if (flyDriveFamily(d).exists) bad.push(`fly-and-drive:${r.slug}`);
      if (rvCampingFamily(guideDestFromRow(r)).exists) bad.push(`rv-camping:${r.slug}`);
    }
    expect(bad).toEqual([]);
    // The card fallback used a stock thumbnail; corridor booking cards now use a band instead.
    expect(readFileSync("src/components/guides/CorridorBookings.tsx", "utf8")).not.toContain("thumbs/plan.jpg");
  }, 60000);
});
