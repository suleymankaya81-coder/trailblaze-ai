// planner-1: /national-park-trip-planner — featured list, lead, grouping, picker logic and the server-rendered page,
// from a read-only snapshot of published rows (src/test/fixtures/planner/published-snapshot.json).
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("./ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute, routeFile } from "./ux/familyHarness";
import snapshot from "./fixtures/planner/published-snapshot.json";
import { EMPTY_PICKER, FEATURED_PARKS, featuredItemList, filterFeatured, groupParksByCountry, plannerLead, resolveFeatured, seasonMonths } from "@/lib/seo/nationalParkPlanner";
import { buildPlannerData, type PlannerRow } from "@/lib/data/plannerData";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { SITE } from "@/lib/seo/flyDrive";

const DAY = new Date("2026-12-02T12:00:00Z");
const rows = snapshot.rows as unknown as PlannerRow[];
const data = buildPlannerData(rows, (s) => parkFactsFor(s, DAY));

describe("featured parks (curated, resolved from stored rows by name)", () => {
  it("all 16 resolve to one published row each, in list order", () => {
    expect(FEATURED_PARKS).toHaveLength(16);
    expect(data.missing).toEqual([]);
    expect(data.featured.map((f) => f.slug)).toEqual([
      "yellowstone", "yosemite", "zion", "grand-canyon", "glacier", "acadia", "rocky-mountain", "grand-teton", "arches-national-park",
      "great-smoky-mountains", "banff-national-park", "jasper-national-park", "plitvice-lakes-national-park", "lake-district-national-park",
      "fiordland-national-park", "uluru-kata-tjuta-national-park-nt",
    ]);
  });
  it("duplicates resolve to the canonical row (exact stored name), other countries never match", () => {
    expect(data.featured.find((f) => f.name.startsWith("Great Smoky"))!.slug).toBe("great-smoky-mountains");
    expect(data.featured.find((f) => f.name === "Glacier National Park")!.country).toBe("us");
  });
  it("an entry that disappears is reported, not thrown", () => {
    const r = resolveFeatured(rows, [...FEATURED_PARKS, { name: "Nowhere Peak", country: "us" }]);
    expect(r.missing).toEqual(["Nowhere Peak (us)"]);
    expect(r.resolved).toHaveLength(16);
    expect(resolveFeatured(rows.filter((x) => x.slug !== "zion")).missing).toEqual(["Zion (us)"]);
  });
  it("cards carry only stored facts: season text, months it names, access, RV guide, dated reservations", () => {
    const by = Object.fromEntries(data.featured.map((f) => [f.slug, f]));
    expect(by.zion.season).toBe("March – May, September – November");
    expect(by.zion.bestMonths).toEqual([2, 3, 4, 8, 9, 10]);
    expect(by["fiordland-national-park"].season).toBeNull();
    expect(by["fiordland-national-park"].bestMonths).toEqual([]);
    expect(data.featured.filter((f) => f.reservation).map((f) => f.slug).sort()).toEqual(["acadia", "arches-national-park", "rocky-mountain", "zion"]);
    expect(by.acadia.reservation!.text).toContain("Cadillac Summit Road Vehicle Reservations");
    expect(by.acadia.reservation!.checked).toMatch(/^[A-Z][a-z]{2} \d{1,2}, 20\d\d$/);
    for (const f of data.featured) expect(f.heroImage, f.slug).toMatch(/^(https:\/\/|\/__l5e\/)/);
  });
});

describe("lead and grouping", () => {
  const groups = groupParksByCountry(data.parks);
  it("United States, Canada, then the rest by park count", () => {
    expect(groups.slice(0, 3).map((g) => g.code)).toEqual(["us", "ca", "au"]);
    expect(groupParksByCountry([{ slug: "a", name: "A", country: "ca" }, { slug: "b", name: "B", country: "ca" }, { slug: "c", name: "C", country: "us" }, { slug: "d", name: "D", country: "fi" }, { slug: "e", name: "E", country: "fi" }, { slug: "f", name: "F", country: "fi" }]).map((g) => g.code)).toEqual(["us", "ca", "fi"]);
  });
  it("names featured countries in featured order and only stored totals", () => {
    const lead = plannerLead(groups, data.featured);
    expect(lead).toMatch(/^Plan a national park trip for free\. Start with featured parks in the United States, Canada, Croatia, the United Kingdom, New Zealand and Australia, /);
    expect(lead).toContain(`browse all ${snapshot.counts.national_parks} national parks in ${groups.length} countries`);
    expect(lead.indexOf("Australia")).toBeGreaterThan(lead.indexOf("Canada"));
  });
  it("states no counts when the list is empty", () => {
    expect(plannerLead([], [])).not.toMatch(/\d/);
    expect(plannerLead([], data.featured)).not.toMatch(/\d/);
  });
});

describe("season months and the quick picker (pure)", () => {
  it("parses stored season ranges, qualifiers and year wrap", () => {
    expect(seasonMonths("Late June – September")).toEqual([5, 6, 7, 8]);
    expect(seasonMonths("June – September, December – March")).toEqual([0, 1, 2, 5, 6, 7, 8, 11]);
    expect(seasonMonths("April – June, October")).toEqual([3, 4, 5, 9]);
    expect(seasonMonths(null)).toEqual([]);
    expect(seasonMonths("Summer")).toEqual([]);
  });
  const cards = [
    { slug: "a", country: "us", bestMonths: [5, 6, 7], access: "road" as const, rv: true },
    { slug: "b", country: "ca", bestMonths: [0, 1], access: "road" as const, rv: false },
    { slug: "c", country: "nz", bestMonths: [], access: "ferry" as const, rv: false },
  ];
  it("filters by month, vehicle and country; empty state", () => {
    expect(filterFeatured(cards, EMPTY_PICKER).map((c) => c.slug)).toEqual(["a", "b", "c"]);
    expect(filterFeatured(cards, { ...EMPTY_PICKER, month: 6 }).map((c) => c.slug)).toEqual(["a"]);
    expect(filterFeatured(cards, { ...EMPTY_PICKER, vehicle: "car" }).map((c) => c.slug)).toEqual(["a", "b"]);
    expect(filterFeatured(cards, { ...EMPTY_PICKER, vehicle: "rv" }).map((c) => c.slug)).toEqual(["a"]);
    expect(filterFeatured(cards, { ...EMPTY_PICKER, country: "ca" }).map((c) => c.slug)).toEqual(["b"]);
    expect(filterFeatured(cards, { month: 0, vehicle: "rv", country: null })).toEqual([]);
  });
  it("works on the real featured cards", () => {
    expect(filterFeatured(data.featured, { ...EMPTY_PICKER, month: 7 }).length).toBeGreaterThan(5);
    expect(filterFeatured(data.featured, { ...EMPTY_PICKER, country: "nz", month: 0 })).toEqual([]);
  });
});

describe("server HTML", () => {
  let html = "";
  let head: { scripts?: { type?: string; children?: string }[]; links?: { rel: string; href: string }[] } = {};
  beforeAll(async () => {
    const fx = { path: "/national-park-trip-planner", routeId: "/national-park-trip-planner", params: {}, loaderData: data };
    html = await renderRoute(fx);
    const mod = (await import(/* @vite-ignore */ routeFile(fx.routeId).replace("/src/", "../"))) as { Route: { options: { head: (c: unknown) => typeof head } } };
    head = mod.Route.options.head({ loaderData: data });
  }, 60000);
  it("one h1, no duplicate h2, closed <details> that still hold every park link", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    const h2 = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
    expect(new Set(h2).size).toBe(h2.length);
    const details = [...html.matchAll(/<details\b([^>]*id="parks-[a-z]{2}"[^>]*)>([\s\S]*?)<\/details>/g)];
    expect(details.length).toBe(groupParksByCountry(data.parks).length);
    for (const d of details) expect(d[1]).not.toMatch(/\bopen\b/);
    const inside = details.map((d) => d[2]).join("");
    for (const p of data.parks) expect(inside, p.slug).toContain(`href="/destinations/`);
    const linked = new Set([...inside.matchAll(/href="(\/destinations\/[^"]+)"/g)].map((m) => m[1].split("/").pop()));
    for (const p of data.parks) expect(linked.has(p.slug), p.slug).toBe(true);
    expect(data.parks.length).toBe(snapshot.counts.national_parks);
  });
  it("featured cards come first and link to their place pages; reservation notes only with dated facts", () => {
    expect(html.indexOf('data-featured="yellowstone"')).toBeLessThan(html.indexOf('id="planner-steps"'));
    expect(html.indexOf('id="planner-steps"')).toBeLessThan(html.indexOf('id="all-parks"'));
    expect(html.match(/data-featured="/g)).toHaveLength(16);
    expect(html.match(/data-reservation-note/g)).toHaveLength(4);
    expect(html).toContain('data-match-count="16"');
  });
  it("JSON-LD: breadcrumb + ItemList of the featured parks with absolute URLs; no FAQPage", () => {
    const blocks = (head.scripts ?? []).filter((s) => s.type === "application/ld+json").map((s) => JSON.parse(s.children!));
    expect(blocks.map((b) => b["@type"])).toEqual(["BreadcrumbList", "ItemList"]);
    const list = blocks[1].itemListElement as { url: string; position: number }[];
    expect(list).toHaveLength(16);
    for (const i of list) expect(i.url).toMatch(new RegExp(`^${SITE}/destinations/[a-z]{2}/[a-z0-9-]+/[a-z0-9-]+$`));
    expect(JSON.stringify(blocks)).not.toContain("FAQPage");
    expect(featuredItemList([], SITE).itemListElement).toEqual([]);
    expect(head.links).toEqual([{ rel: "canonical", href: `${SITE}/national-park-trip-planner` }]);
  });
  it("FAQ answers come only from dated official facts", () => {
    expect(html).toContain("Which featured parks need a reservation to enter or drive a road?");
    expect(html).toContain("Which featured parks say no entry reservation is needed?");
    expect(html).not.toMatch(/easiest without a car/i);
  });
});
