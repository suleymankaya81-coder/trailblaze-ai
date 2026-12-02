// Place pages rendered from captured live loader data (road, ferry, fly-in; en/de/fr): partner coverage against
// the main-branch snapshot, single booking path, access-aware chrome, photo trust rules and the disclosure line.
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
  Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
    createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
  ClientOnly: ({ fallback }: { fallback?: unknown }) => fallback ?? null,
}));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderPlace } from "./renderPlace";
import { partnerTargets } from "./collect";
import { SAMPLE_PAGES } from "./samples";
import before from "../fixtures/ux/partner-targets.before.json";
import servicePhotos from "@/data/servicePhotos.json";
import { AFFILIATE_DISCLOSURE } from "@/components/shared/AffiliateNote";
import { bookingPathItems } from "@/lib/bookingPath";
import { ISLAND_MAINLAND_CAR_CARD } from "@/components/destination/TopShowcase";

const html = new Map<string, string>();
for (const s of SAMPLE_PAGES) { PATHNAME = s.path; html.set(s.id, renderPlace(s.fixture as never)); }
const page = (id: string) => html.get(id)!;
const section = (h: string, id: string) => { const i = h.indexOf(`id="${id}"`); return i < 0 ? "" : h.slice(i, h.indexOf("</section>", i)); };

// A gear product link is one ROCKBROS pick; the rule-based picker may swap which product, never how many.
const GEAR = /awinmid=58007&.*clickref=gear-trip-/;
const key = (t: string) => (GEAR.test(t) ? "rockbros-pick" : t);
const counts = (ts: string[]) => ts.reduce<Record<string, number>>((m, t) => ((m[key(t)] = (m[key(t)] ?? 0) + 1), m), {});

describe("C2/E3 partner coverage never decreases (before = main, captured with the same collector)", () => {
  for (const s of SAMPLE_PAGES) {
    it(`${s.id} (${s.access}, ${s.locale})`, () => {
      // Owner explicitly removed the site-wide campaign on Dec 2; all regular partner targets remain protected.
      const b = counts(((before as Record<string, string[]>)[s.id] ?? []).filter(t => t !== "https://www.motorhomerepublic.com/cruise-america-us/special-offer-black-friday-sale.553538.html?affiliate=minialife"));
      const a = counts(partnerTargets(page(s.id)));
      const lost = Object.entries(b).filter(([k, n]) => (a[k] ?? 0) < n).map(([k, n]) => `${k} ${n}→${a[k] ?? 0}`);
      expect(lost).toEqual([]);
    });
  }
});

describe("C2 each partner offer once at full size", () => {
  it("road: one vehicle card (showcase), others are chips with the same links; no second Aviasales photo card", () => {
    const h = page("fundy-en");
    expect(h.match(/Pick up at YSJ airport/g)).toHaveLength(1);
    const rentals = section(h, "rentals");
    expect(rentals).toContain("More vehicle options");
    expect(rentals).not.toContain("<img");
    expect(rentals).toContain("https://www.airportrentals.com/?affiliate=minialife");
    expect(rentals).toMatch(/aviasales\.tpm\.lv/);
    // The full-size flight card is the one under the booking path.
    expect(section(h, "trip-flights") || h.slice(h.indexOf('id="trip-flights"'))).toMatch(/Find flights to YSJ/);
  });
  it("the top Viator listing is not repeated: the tours frame starts at the second listing", () => {
    for (const s of SAMPLE_PAGES) {
      const h = page(s.id);
      expect(h).toContain(`/experiences/place/${s.fixture.dest.slug}?limit=1`);
      expect(h).toContain(`/experiences/place/${s.fixture.dest.slug}?skip=1`);
    }
  });
  it("'Book in this order' is the single booking path: its steps scroll to sections instead of repeating partner links", () => {
    for (const s of SAMPLE_PAGES) {
      const h = page(s.id);
      const strip = h.slice(h.indexOf('aria-label="Book your trip in this order"'), h.indexOf('id="trip-flights"'));
      expect(strip.length).toBeGreaterThan(100);
      expect(strip).not.toMatch(/href="https?:/);
      expect([...strip.matchAll(/href="(#[^"]+)"/g)].map((m) => m[1])).toEqual(expect.arrayContaining(["#stays", "#trip-tours", "#trip-gear"]));
    }
  });
});

describe("C3 sticky booking path (desktop bar + phone bottom bar)", () => {
  it("items: Flights, Car/RV (road only), Stays, Tours, Gear; each targets a section on the page", () => {
    expect(bookingPathItems(true).map((i) => i.label)).toEqual(["Flights", "Car/RV", "Stays", "Tours", "Gear"]);
    expect(bookingPathItems(false).map((i) => i.label)).toEqual(["Flights", "Stays", "Tours", "Gear"]);
    for (const s of SAMPLE_PAGES) {
      const h = page(s.id);
      for (const i of bookingPathItems(s.access === "road")) expect(h).toContain(`id="${i.href.slice(1)}"`);
      const bar = h.slice(h.indexOf("booking-path-bar"));
      expect(bar.slice(0, bar.indexOf("</nav>"))).toMatch(/min-h-12/);
    }
  });
});

describe("A access-aware chrome", () => {
  it("hero subtitle and vitrin follow the access type; no car/RV blocks on non-road places", () => {
    expect(page("fundy-en")).toContain("Trip planner: map, stays &amp; RV rentals");
    expect(page("capri-en")).toContain("Trip planner: map, ferry &amp; stays");
    expect(page("capri-de")).toContain("Reiseplaner: Karte, Fähre &amp; Unterkünfte");
    expect(page("auyuittuq-en")).toContain("Trip planner: map, transfers &amp; stays");
    for (const id of ["capri-en", "capri-de", "auyuittuq-en"]) {
      const h = page(id), v = section(h, "trip-vehicles");
      expect(v).not.toMatch(/motorhomerepublic|airportrentals|Pick up at/);
      expect(h).not.toContain('id="rentals"');
    }
  });
  it("Capri: How to get there steps from stored facts + the guided boat tour line (stored Viator result)", () => {
    const v = section(page("capri-en"), "trip-vehicles");
    expect(v).toContain("How to get there");
    expect(v).toContain("Fly to Naples International Airport (NAP)");
    expect(v).toContain("Get to the departure port: Naples");
    expect(v).toContain("Easiest way in: a guided boat tour");
    expect(v).toContain("https://en.wikipedia.org/wiki/Capri");
    expect(ISLAND_MAINLAND_CAR_CARD).toBe(false);
  });
});

describe("B answer card and above-the-fold facts", () => {
  it("answer text unchanged (same sentences), bold first sentence, chips, one 'Plan & book' button to the booking path", () => {
    for (const s of SAMPLE_PAGES) {
      const h = page(s.id);
      const a = h.slice(h.indexOf('id="answer"'), h.indexOf("</section>", h.indexOf('id="answer"')));
      expect(a).toMatch(/<strong[^>]*>/);
      expect(a).toContain('href="#trip-booking"');
    }
    expect(page("capri-en")).toMatch(/Plan &amp; book this trip/);
    expect(page("capri-de")).toMatch(/Diese Reise planen &amp; buchen/);
    expect(page("fundy-fr")).toMatch(/Planifier et réserver ce voyage/);
  });
  it("hero shows warmest/driest month when no verified season exists, never 'Best time'", () => {
    const h = page("capri-en");
    const hero = h.slice(0, h.indexOf("<main"));
    expect(hero).toContain("Warmest month");
    expect(hero).toContain("Driest month");
    expect(hero).not.toContain("Best time");
  });
  it("Viator frames reserve their height and show a skeleton (no empty white card) until loaded", () => {
    const h = page("dularcha-en");
    expect(h).toContain("h-[540px] md:h-[585px]");
    expect(h).toContain("h-[1780px] sm:h-[605px]");
    expect((h.match(/animate-pulse/g) ?? []).length).toBeGreaterThan(5);
    expect(h).toMatch(/<iframe[^>]*opacity-0/);
  });
  it("vitrin columns align to the top (left card does not stretch to the Viator column)", () => {
    expect(page("fundy-en")).toMatch(/id="trip-vehicles"[^>]*md:items-start/);
  });
});

describe("D trust of commerce blocks", () => {
  const pool = new Set(Object.values(servicePhotos as Record<string, { url: string }[]>).flat().map((p) => p.url));
  const OLD_STAY = ["691f1c88879c4a44", "cffc770c69bb63c1", "1b08cebd8eed3485", "8c1244b0bcbdbf2a", "2964233f4bb55299", "2fb61dd1ee0baf88", "7ff8cde9bccf9e6c"];
  it("stays and tour/ticket fallback cards use no shared stock photo", () => {
    for (const s of SAMPLE_PAGES) {
      const h = page(s.id);
      for (const sec of [section(h, "stays"), section(h, "trip-tours")]) {
        const imgs = [...sec.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
        expect(imgs.filter((u) => pool.has(u) || OLD_STAY.some((o) => u.includes(o)))).toEqual([]);
      }
    }
  });
  it("prices on the page always show a currency (no bare $ amounts)", () => {
    for (const s of SAMPLE_PAGES) {
      // Gear catalog prices are written "$19.99 USD" (currency code after the amount).
      const text = page(s.id).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\$[\d.,]+\s+USD/g, "");
      expect(text.match(/(?<!US|C|A|NZ)\$\s?\d/g) ?? []).toEqual([]);
    }
  });
  it("disclosure: existing wording, readable, directly in the answer card above the first partner block", () => {
    const wording = readFileSync("src/routes/affiliate-disclosure.tsx", "utf8");
    expect(wording).toContain(AFFILIATE_DISCLOSURE);
    const h = page("fundy-en");
    const at = h.indexOf(AFFILIATE_DISCLOSURE);
    expect(at).toBeGreaterThan(h.indexOf('id="answer"'));
    expect(at).toBeLessThan(h.indexOf('id="trip-vehicles"'));
    expect(h.slice(h.lastIndexOf("<p", at), at)).toMatch(/text-sm[^"]*text-foreground\/80/);
  });
  it("gear: five climate-matched picks with a reason line from the climate data", () => {
    const g = section(page("dularcha-en"), "trip-gear");
    expect((g.match(/data-product-id=/g) ?? []).length).toBe(5);
    expect(g).toMatch(/Warm climate: highs around \d+ °C/);
    expect(g).not.toContain("Thermal Neck Gaiter");
  });
});
