// facts-pilot-1 part C/D: Acadia pages rendered from captured live loader data with and without the official facts.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("../ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute, routeFile, type RouteFixture } from "../ux/familyHarness";
import { partnerTargets } from "../ux/collect";
import { arrivalService } from "@/lib/data/airports.server";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import type { ParkFactsView } from "@/lib/data/parkFacts";
import { CampgroundFactsTable } from "@/components/guides/ParkFacts";
import { FIXTURE } from "../ux/familyState";
import { createElement } from "react";
import { renderToPipeableStream } from "react-dom/server";
import { Writable } from "node:stream";

const files = import.meta.glob("../fixtures/traveler/acadia/*.json", { eager: true, import: "default" });
const FX: Record<string, RouteFixture> = Object.fromEntries(Object.entries(files).map(([p, v]) => [p.split("/").pop()!.replace(/^acadia-|\.json$/g, ""), v as RouteFixture]));
const PAGES = ["no-res", "rv", "fly-drive", "itinerary", "things-to-do", "best-time"] as const;
const DAY = new Date("2026-12-01T12:00:00Z");

type Dest = { slug: string; airportCode: string | null; lat: number | null; lng: number | null; arrival?: unknown; parkFacts?: ParkFactsView | null };
function variant(fx: RouteFixture, facts: ParkFactsView | null, path?: { path: string; routeId: string }): RouteFixture {
  const c = structuredClone(fx);
  const d = (c.loaderData as { dest?: Dest }).dest!;
  d.arrival = arrivalService(d.airportCode, d.lat, d.lng);
  d.parkFacts = facts;
  return path ? { ...c, ...path } : c;
}
const facts = parkFactsFor("acadia", DAY)!;
const stale = parkFactsFor("acadia", new Date("2027-12-01T00:00:00Z"))!;
const before: Record<string, string> = {};
const after: Record<string, string> = {};
let staleHtml = "";
let deHtml = "";
let frHtml = "";
let deRvHtml = "";
function stream(el: React.ReactElement): Promise<string> {
  return new Promise((resolve, reject) => {
    let html = "";
    const sink = new Writable({ write(chunk, _e, cb) { html += chunk.toString(); cb(); } });
    sink.on("finish", () => resolve(html));
    const s = renderToPipeableStream(el, { onAllReady() { s.pipe(sink); }, onShellError: reject });
  });
}
beforeAll(async () => {
  for (const k of PAGES) {
    before[k] = await renderRoute(variant(FX[k], null));
    after[k] = await renderRoute(variant(FX[k], facts));
  }
  staleHtml = await renderRoute(variant(FX["no-res"], stale));
  deHtml = await renderRoute(variant(FX["no-res"], facts, { path: "/de/no-reservation/acadia", routeId: "/de/no-reservation/$slug" }));
  deRvHtml = await renderRoute(variant(FX.rv, facts, { path: "/de/rv-camping/acadia", routeId: "/de/rv-camping/$slug" }));
  // No French guide-family route exists yet; the shared block is rendered in a French location directly.
  FIXTURE.current = { ...FX.rv, path: "/fr/rv-camping/acadia" };
  frHtml = await stream(createElement(CampgroundFactsTable, { view: facts }));
}, 180000);

const text = (h: string) => h.replace(/<!-- -->/g, "").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");
const section = (h: string, title: string) => { const t = text(h); const i = t.indexOf(title); return i < 0 ? "" : t.slice(i, i + 2500); };

describe("C1 no-reservation: Reservation facts table", () => {
  it("replaces the generic access cards with the sourced table", () => {
    expect(text(before["no-res"])).toContain("How to still get in");
    expect(after["no-res"]).toContain('data-park-facts="reservations"');
    expect(after["no-res"]).toContain('id="reservation-facts"');
    expect(text(after["no-res"])).not.toContain("How to still get in");
    // the stored "check the official page" panel gives way to the sourced facts
    expect(text(before["no-res"])).toContain("What needs booking Cadillac Mountain");
    expect(text(after["no-res"])).not.toContain("check the official NPS vehicle reservation page for your specific dates before travel. Official source");
    const t = section(after["no-res"], "Reservation facts");
    for (const s of ["Cadillac Summit Road Vehicle Reservations", "Required to drive Cadillac Summit Road", "from Wed May 20 through Sun Oct 25, 2026", "$6.00", "90 days in advance", "two days in advance", "recreation.gov"]) expect(t, s).toContain(s);
    expect(after["no-res"]).toContain('href="https://www.recreation.gov/timed-entry/400000"');
    expect(after["no-res"]).toContain('href="https://www.nps.gov/acad/planyourvisit/vehicle_reservations.htm"');
  });
  it("C4 the block ends with the source line and its date", () => {
    expect(text(after["no-res"])).toMatch(/Source: nps\.gov \/ recreation\.gov, checked Nov 30, 2026/);
    expect(after["no-res"]).not.toContain("data-facts-stale");
  });
  it("parks without facts keep the current content and show no facts block", () => {
    expect(before["no-res"]).not.toContain("data-park-facts");
    for (const k of PAGES) expect(before[k], k).not.toContain("data-facts-source");
  });
});

describe("C2 rv-camping: Campgrounds table", () => {
  it("lists the park's campgrounds with sourced season, system/window, RV limit and hookups", () => {
    expect(after.rv).toContain('data-park-facts="campgrounds"');
    const t = section(after.rv, "Campgrounds listed on Recreation.gov");
    for (const s of ["Blackwoods Campground", "May 1 to Oct 19 @ 10 am (2026)", "released six months in advance", "Seawall Campground", "RVs up to 35 ft.", "Schoodic Woods Campground", "79 of 90 listed sites are electric sites", "Dump station listed", "281 sites listed on Recreation.gov"]) expect(t, s).toContain(s);
    expect(after.rv.match(/data-campground="/g)).toHaveLength(4);
  });
  it('"Campground reservations" never carries the summit-road permit; that stays a sourced one-liner', () => {
    expect(text(after.rv)).not.toContain("Campground reservations");
    const line = text(after.rv).slice(text(after.rv).indexOf("Reservation needed:"), text(after.rv).indexOf("Reservation needed:") + 300);
    expect(line).toContain("Cadillac Summit Road Vehicle Reservations: Required to drive Cadillac Summit Road");
    expect(after.rv).toContain('href="/no-reservation/acadia#reservation-facts"');
  });
});

describe("C3 one-line versions on other families", () => {
  it("fly-and-drive, itinerary and things-to-do link the reservation line to the full table", () => {
    for (const k of ["fly-drive", "itinerary", "things-to-do"]) {
      expect(text(after[k]), k).toContain("Reservation needed: Cadillac Summit Road Vehicle Reservations: Required to drive Cadillac Summit Road");
      expect(after[k], k).toContain('href="/no-reservation/acadia#reservation-facts"');
      expect(text(after[k]), k).toContain("checked Nov 30, 2026");
    }
  });
  it("things-to-do gets the fees/passes line; best-time the seasonal closures line", () => {
    expect(text(after["things-to-do"])).toContain("Entrance fees: Private Vehicle $35.00 · Motorcycle $30.00 · Per Person $20.00 · Park annual pass $70.00");
    expect(text(after.itinerary)).not.toContain("Entrance fees:");
    expect(text(after["best-time"])).toContain("Seasonal roads and shuttles:");
    expect(text(after["best-time"])).toContain("Park Loop Road & Paved Roads: open Apr 15, close Dec 1");
    expect(text(after["best-time"])).not.toContain("Reservation needed:");
  });
});

describe("C5 stale facts", () => {
  it("older than 180 days: 'last checked …, confirm on the official page'", () => {
    expect(staleHtml).toContain("data-facts-stale");
    expect(text(staleHtml)).toContain("last checked Nov 30, 2026, confirm on the official page");
  });
});

describe("de/fr fallback", () => {
  it("German/French pages show the English facts with translated labels and a note", () => {
    expect(deHtml).toContain("data-facts-english");
    expect(text(deHtml)).toContain("Fakten zu Reservierungen");
    expect(text(deHtml)).toContain("Required to drive Cadillac Summit Road");
    expect(text(deHtml)).toContain("geprüft am Nov 30, 2026");
    expect(deRvHtml).toContain("data-facts-english");
    expect(text(deRvHtml)).toContain("Längenlimit für Wohnmobile");
    expect(text(deRvHtml)).toContain("Blackwoods Campground");
    expect(frHtml).toContain("data-facts-english");
    expect(text(frHtml)).toContain("Longueur maximale des camping-cars");
    expect(text(frHtml)).toContain("Blackwoods Campground");
  });
});

describe("C6 / SEO output unchanged", () => {
  const ld = (h: string) => (h.match(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g) ?? []).join("\n");
  const faq = (h: string) => { const t = text(h); const i = t.indexOf("Quick answers"); return i < 0 ? "" : t.slice(i, i + 3000); };
  it("JSON-LD, FAQ answers and head tags are identical with and without the facts", async () => {
    for (const k of PAGES) {
      expect(ld(after[k]), k).toBe(ld(before[k]));
      expect(faq(after[k]), k).toBe(faq(before[k]));
      const mod = (await import(/* @vite-ignore */ routeFile(FX[k].routeId).replace("/src/", "../../"))) as { Route: { options: { head?: (c: unknown) => unknown } } };
      const head = (fx: RouteFixture) => JSON.stringify(mod.Route.options.head?.({ loaderData: fx.loaderData, params: fx.params, match: {} } as never));
      expect(head(variant(FX[k], facts)), k).toBe(head(variant(FX[k], null)));
    }
  });
  it("partner link coverage does not decrease", () => {
    for (const k of PAGES) {
      const was = new Set(partnerTargets(before[k]));
      const now = new Set(partnerTargets(after[k]));
      for (const t of was) expect(now.has(t), `${k}: ${t}`).toBe(true);
    }
  });
});
