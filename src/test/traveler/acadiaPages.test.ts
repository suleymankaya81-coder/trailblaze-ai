// The Acadia pages (place, fly-and-drive, rv-camping, no-reservation, four guides, loop, corridor) rendered from
// captured live loader data with each route's own component: traveler-1 parts B, C, D and F.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("../ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderToStaticMarkup } from "react-dom/server";
import { renderRoute, type RouteFixture } from "../ux/familyHarness";
import { partnerTargets } from "../ux/collect";
import { arrivalService } from "@/lib/data/airports.server";
import { guideHeroPhoto, isExcludedPhoto, routeHeroImage } from "@/lib/data/guidePhotos";
import { familySnapshot } from "@/lib/data/familySnapshot";
import { campgroundSentences, isCampgroundNote, oneLine } from "@/lib/data/reservationText";
import { sectionReservationLink } from "@/lib/data/contextLinks";

const files = import.meta.glob("../fixtures/traveler/acadia/*.json", { eager: true, import: "default" });
const FX: Record<string, RouteFixture> = Object.fromEntries(Object.entries(files).map(([p, v]) => [p.split("/").pop()!.replace(/^acadia-|\.json$/g, ""), v as RouteFixture]));
// The server now adds `arrival` (scheduled-service check) to the place data; captured data predates it.
for (const fx of Object.values(FX)) {
  const d = (fx.loaderData as { dest?: { airportCode: string | null; lat: number | null; lng: number | null; arrival?: unknown } }).dest;
  if (d) d.arrival = arrivalService(d.airportCode, d.lat, d.lng);
}
const html: Record<string, string> = {};
beforeAll(async () => { for (const [k, fx] of Object.entries(FX)) html[k] = await renderRoute(fx); }, 120000);
const hero = (k: string) => { const h = html[k]; return h.slice(0, Math.max(h.indexOf("<main"), 2000)); };
const GERAKAS = "White_Sandstone_Mountains_Gerakas";
const CADILLAC = "driving to the summit of Cadillac Mountain requires a vehicle reservation purchased in advance";

describe("fixtures", () => {
  it("ten Acadia pages render", () => {
    expect(Object.keys(FX).sort()).toEqual(["best-time", "corridor", "fly-drive", "glamping", "itinerary", "loop", "no-res", "place", "rv", "things-to-do"]);
    for (const k of Object.keys(FX)) expect(html[k].length, k).toBeGreaterThan(3000);
  });
});

describe("D1 hero photos", () => {
  it("guides without their own cover rotate through the place's credited gallery; the place photo stays visible", () => {
    const images = ["best-time", "itinerary", "glamping", "rv", "no-res", "fly-drive"].map((k) => /<img[^>]*src="([^"]+)"[^>]*class="absolute inset-0/.exec(hero(k))?.[1] ?? /src="([^"]+)"[^>]*class="absolute inset-0/.exec(hero(k))?.[1]);
    expect(new Set(images).size).toBeGreaterThanOrEqual(3);
    // Wherever the banner is a gallery image, the place's own photo is still on the page (structured data names it).
    for (const k of ["best-time", "itinerary", "glamping", "rv", "no-res", "fly-drive"]) expect(html[k], k).toContain("Acadia_National_Park_Beach.jpg");
  });
  it("the place page keeps the place's own photo; things-to-do keeps its own cover", () => {
    expect(hero("place")).toContain("Acadia_National_Park_Beach.jpg");
    expect(hero("things-to-do")).toContain("Park_Loop_Road");
  });
  it("New England corridor: the Zakynthos photo stored for 'White Mountains' is never shown; hero = next stop's photo", () => {
    expect(isExcludedPhoto("white-mountains", "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/White_Sandstone_Mountains_Gerakas_4.jpg/1920px-White_Sandstone_Mountains_Gerakas_4.jpg")).toBe(true);
    const visible = html.corridor.replace(/<script[\s\S]*?<\/script>/g, "");
    expect(visible).not.toContain(GERAKAS);
    expect(hero("corridor")).toContain("Acadia_National_Park_Beach");
    expect(hero("loop")).toContain("Kennebunkport_Dock_Square");
  });
  it("places without a gallery rotate through their own activity photos, with credit, skipping photos shown on the page", () => {
    const act = (n: number) => ({ url: `/images/destination-cards/a${n}.jpg`, source: `https://commons.wikimedia.org/wiki/File:A${n}.jpg`, credit: `Author ${n}`, license: "CC BY-SA 4.0", subject: "s" });
    const d = { slug: "x", heroImage: "https://a/hero.jpg", gallery: [], photoCredit: null, cardPhotos: { activity: [act(1), act(2), act(3)], toolkit: [] } };
    const urls = (["rv_camping", "no_reservation", "fly_and_drive", "best_time"] as const).map((f) => guideHeroPhoto(d, f)!.url);
    expect(urls).toEqual(["/images/destination-cards/a1.jpg", "/images/destination-cards/a2.jpg", "/images/destination-cards/a3.jpg", "https://a/hero.jpg"]);
    expect(guideHeroPhoto(d, "rv_camping")!.credit).toEqual({ creator: "Author 1", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/", sourceUrl: "https://commons.wikimedia.org/wiki/File:A1.jpg" });
    expect(guideHeroPhoto(d, "rv_camping", ["/images/destination-cards/a1.jpg"])!.url).toBe("/images/destination-cards/a2.jpg");
    expect(guideHeroPhoto({ ...d, cardPhotos: null }, "rv_camping")!.isPlaceHero).toBe(true);
  });
  it("rotation never picks another place's photo and is stable", () => {
    const d = { slug: "x", heroImage: "https://a/hero.jpg", gallery: ["https://a/g1.jpg", "https://a/g2.jpg"], photoCredit: null };
    expect(guideHeroPhoto(d, "rv_camping")!.url).toBe("https://a/g1.jpg");
    expect(guideHeroPhoto(d, "no_reservation")!.url).toBe("https://a/g2.jpg");
    expect(guideHeroPhoto(d, "fly_and_drive")!.isPlaceHero).toBe(true);
    expect(guideHeroPhoto({ ...d, gallery: [] }, "best_time")!.url).toBe("https://a/hero.jpg");
    expect(routeHeroImage([{ slug: "a", heroImage: "" }, { slug: "white-mountains", heroImage: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/White_Sandstone_Mountains_Gerakas_4.jpg/1920px-White_Sandstone_Mountains_Gerakas_4.jpg" }, { slug: "c", heroImage: "https://c.jpg" }], true)).toBe("https://c.jpg");
  });
});

describe("D2 hero/snapshot strip per family", () => {
  const strip = (k: string) => { const h = html[k], i = h.indexOf('aria-label="Trip snapshot"'); return i < 0 ? "" : h.slice(i, h.indexOf("</section>", i)); };
  it("RV: camping score and camping facts, no vehicle note", () => {
    expect(strip("rv")).toContain("Camping score");
    expect(strip("rv")).not.toMatch(/Vehicle notes|Compact cars are ideal/);
  });
  it("no-reservation: what needs booking + season; itinerary: days and stops; best-time: warmest/driest; fly-and-drive: closest airport", () => {
    expect(strip("no-res")).toContain("What needs booking");
    expect(strip("itinerary")).toMatch(/Days[\s\S]*Stops in the plan/);
    expect(strip("best-time")).toMatch(/Warmest month[\s\S]*Driest month/);
    expect(strip("fly-drive")).toContain("Closest airport");
  });
  it("the five family strips are not the same five items", () => {
    const labels = (k: string) => [...strip(k).matchAll(/<dt[^>]*>[\s\S]*?<\/dt>/g)].map((m) => m[0].replace(/<[^>]+>/g, "").trim()).join("|");
    expect(new Set(["rv", "no-res", "itinerary", "best-time", "fly-drive"].map(labels)).size).toBe(5);
  });
  it("fly-and-drive lists scheduled alternatives when the closest airport has none (computed, labelled)", () => {
    const items = familySnapshot("fly_and_drive", { airportCode: "BJC", driveMinutes: 77, arrival: arrivalService("BJC", 40.3772, -105.5217) });
    expect(items.find((i) => i.label === "Alternatives with scheduled flights")?.value).toMatch(/DEN/);
  });
});

describe("D3 reservation callouts", () => {
  it("RV page: the Cadillac Mountain vehicle reservation is not shown as 'Campground reservations'", () => {
    expect(html.rv).not.toContain("Campground reservations");
    expect(html.rv).toContain("data-reservation-line");
    expect(html.rv).toMatch(/href="\/no-reservation\/acadia"[^>]*>[^<]*(<!-- -->)?Full reservation guide/);
    expect(isCampgroundNote("Campgrounds book out six months ahead on Recreation.gov.")).toBe(true);
    expect(isCampgroundNote("Driving to the summit requires a vehicle reservation.")).toBe(false);
    // The stored Acadia note mentions campgrounds only in passing next to the summit-road reservation.
    expect(isCampgroundNote("Systems for campgrounds and summit access change annually; check the official NPS vehicle reservation page.")).toBe(false);
    expect(campgroundSentences("Driving up needs a permit. Blackwoods Campground sites are reservable on Recreation.gov.")).toBe("Blackwoods Campground sites are reservable on Recreation.gov.");
  });
  it("the full callout appears only on no-reservation; fly-and-drive and RV show one line with a link", () => {
    // The FAQ answers (mirrored by FAQPage JSON-LD, SEO output) are left as they are; the callout blocks are compared.
    const noFaq = (h: string) => h.slice(0, h.indexOf("Quick answers") > 0 ? h.indexOf("Quick answers") : h.length).replace(/<script[\s\S]*?<\/script>/g, "");
    expect(noFaq(html["no-res"])).toContain(CADILLAC);
    expect(noFaq(html["fly-drive"])).not.toContain(CADILLAC);
    expect(noFaq(html.rv)).not.toContain(CADILLAC);
    expect(html["fly-drive"]).toContain("data-reservation-line");
    expect(oneLine(null, "One. Two three.")).toBe("One.");
    expect(oneLine("x".repeat(200), null)!.length).toBeLessThanOrEqual(140);
  });
});

describe("D4 climate on guides", () => {
  it("best-time: full table right after the answer; itinerary, things-to-do, glamping: compact", () => {
    const b = html["best-time"];
    expect(b.indexOf('id="climate"')).toBeGreaterThan(b.indexOf('id="answer"'));
    expect(b.indexOf('id="climate"')).toBeLessThan(b.indexOf("<article"));
    expect(b).not.toMatch(/id="climate"[^>]*data-compact/);
    for (const k of ["itinerary", "things-to-do", "glamping"]) expect(html[k], k).toMatch(/id="climate"[^>]*data-compact="true"/);
    for (const k of ["best-time", "itinerary"]) expect(html[k]).toContain("NASA");
  });
  it("Plan deeper links to the page's own table and labels the area page by its real level", () => {
    for (const k of ["best-time", "itinerary", "place"]) expect(html[k], k).toMatch(/href="#climate"[^>]*>[\s\S]{0,40}Climate averages for Acadia National Park/);
    for (const k of ["best-time", "rv", "place"]) expect(html[k], k).toMatch(/Regional climate averages: Maine|National climate overview: United States/);
    for (const k of Object.keys(html)) expect(html[k], k).not.toMatch(/>Climate averages: United States</);
  });
});

describe("D5 contextual links between guides", () => {
  it("guide section that mentions booking ahead links once to the no-reservation guide; best-time links to its climate table", () => {
    for (const k of ["best-time", "itinerary", "things-to-do"]) {
      const sections = (FX[k].loaderData as { bundle: { sections: { heading: string; body: string }[] } }).bundle.sections;
      const dest = (FX[k].loaderData as { dest: never }).dest;
      const expectLink = sectionReservationLink(sections, dest);
      const count = (html[k].match(/data-context-links[^>]*>[\s\S]{0,200}?href="\/no-reservation\/acadia"/g) ?? []).length;
      expect(count, k).toBe(expectLink ? 1 : 0);
    }
    expect(html["best-time"]).toMatch(/data-context-links[\s\S]{0,200}href="#climate"/);
  });
  it("RV page links to the no-reservation and best-time guides (from the family decision and the guide list)", () => {
    expect(html.rv).toMatch(/data-context-links[\s\S]{0,400}\/no-reservation\/acadia[\s\S]{0,400}\/destinations\/us\/maine\/acadia\/best-time/);
  });
});

describe("B/C topic-aware tours and gear across the Acadia pages", () => {
  it("guide tour frames carry their topic", () => {
    expect(html["best-time"]).toContain("/experiences/place/acadia?topic=best_time");
    expect(html["things-to-do"]).toContain("/experiences/place/acadia?topic=things_to_do");
    expect(html.itinerary).toMatch(/\/experiences\/place\/acadia\?topic=itinerary&amp;terms=/);
    expect(html.glamping).toContain("/experiences/place/acadia?topic=glamping");
    expect(html.rv).toContain("/experiences/place/acadia?topic=rv_camping");
    expect(html["no-res"]).toContain("/experiences/place/acadia?topic=access");
  });
  it("C4: the gear picks of the Acadia guides differ from each other", () => {
    const gear = (k: string) => { const h = html[k]; const i = h.indexOf('id="trip-gear"'); return [...h.slice(i).matchAll(/data-product-id="([^"]+)"/g)].map((m) => m[1]).join(","); };
    const lists = ["best-time", "things-to-do", "itinerary", "glamping", "rv", "fly-drive", "place"].map(gear);
    expect(new Set(lists).size).toBeGreaterThanOrEqual(4);
    for (const l of lists) expect(l.split(",").length).toBeLessThanOrEqual(5);
  });
});

describe("F glamping guide stays", () => {
  it("Vrbo and Expedia search cards labelled as search results, a how-to-choose list, no availability claim", () => {
    const g = html.glamping, i = g.indexOf("data-glamping-stays"), s = g.slice(i, g.indexOf("</section>", i));
    expect(s).toContain("Cabins &amp; glamping stays near Acadia National Park · search results");
    expect(s).toMatch(/vrbo\.com/);
    expect(s).toMatch(/expedia\.com/);
    expect(s).toContain("How to choose a glamping stay");
    expect(s).not.toMatch(/available now|in stock|book now/i);
    expect(s).not.toMatch(/hipcamp|glampinghub/i);
    expect(partnerTargets(g).some((t) => t.includes("vrbo.com"))).toBe(true);
    expect(renderToStaticMarkup).toBeTypeOf("function");
  });
});

import beforeTargets from "../fixtures/traveler/acadia-targets.before.json";
describe("partner link coverage per Acadia page type never decreases (before = main)", () => {
  // Gear product links count per partner: the picker shows 3–5 relevant products (never padded), so which and how
  // many ROCKBROS products appear may change; the partner itself and every other link must stay.
  const key = (t: string) => (/awinmid=58007&.*clickref=gear-trip/.test(t) ? "partner:rockbros" : /awinmid=126831/.test(t) ? "partner:wildguarder" : t);
  for (const [id, before] of Object.entries(beforeTargets as Record<string, string[]>)) {
    it(id, () => {
      const after = new Set(partnerTargets(html[id.replace(/^acadia-/, "")]).map(key));
      expect([...new Set(before.map(key))].filter((k) => !after.has(k))).toEqual([]);
    });
  }
});
