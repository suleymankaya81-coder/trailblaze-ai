import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import fixture from "@/test/fixtures/traveler/viator-places.json";
import { firstCardPlan, rankForTopic, TOUR_TOPICS, topicListings, topicScore, type TourTopic } from "./viatorTopics";
import type { PlaceExperience } from "./viatorPlace.functions";

const PLACES = (fixture as { places: Record<string, { items: PlaceExperience[] }> }).places;
const PAGES: { page: string; topic: TourTopic | null }[] = [
  { page: "place page", topic: null }, { page: "best-time", topic: "best_time" }, { page: "things-to-do", topic: "things_to_do" },
  { page: "itinerary", topic: "itinerary" }, { page: "rv-camping", topic: "rv_camping" }, { page: "fly-and-drive / no-reservation", topic: "access" }, { page: "glamping", topic: "glamping" },
];

describe("B1 topic ranking", () => {
  it("keywords per topic score the matching listing higher", () => {
    const t = (title: string) => ({ title, relevanceText: "" });
    expect(topicScore(t("Banff Night Sky Stargazing Tour"), "glamping")).toBeGreaterThan(topicScore(t("Whitewater Rafting"), "glamping"));
    expect(topicScore(t("Shuttle from Banff to Moraine Lake"), "access")).toBeGreaterThan(topicScore(t("Hot Springs Soak"), "access"));
    expect(topicScore(t("Fall Foliage Cruise"), "best_time")).toBeGreaterThan(topicScore(t("E-Bike Tour"), "best_time"));
    expect(topicScore(t("2 Hour Rafting on the River"), "things_to_do")).toBeGreaterThan(0);
    expect(topicScore(t("Self-Guided Driving Tour"), "rv_camping")).toBeGreaterThan(0);
    expect(topicScore(t("Tour of Cadillac Mountain"), "itinerary", ["Cadillac Mountain"])).toBeGreaterThan(topicScore(t("Tour of Cadillac Mountain"), "itinerary"));
  });
  it("ties break on the provider's stored rating, then review count (never invented)", () => {
    const items = [
      { code: "a", title: "Guided hike", rating: 4.5, reviews: 10 }, { code: "b", title: "Guided hike", rating: 4.9, reviews: 5 }, { code: "c", title: "Guided hike", rating: 4.9, reviews: 50 },
    ] as PlaceExperience[];
    expect(rankForTopic(items, "things_to_do").map((r) => r.item.code)).toEqual(["c", "b", "a"]);
  });
});

describe("B2 de-duplication and fallback", () => {
  for (const [slug, { items }] of Object.entries(PLACES)) {
    it(`${slug}: no listing leads more than two topics; deterministic; up to six cards`, () => {
      const plan = firstCardPlan(items, slug);
      const counts = Object.values(plan).filter(Boolean).reduce<Record<string, number>>((m, c) => ((m[c!] = (m[c!] ?? 0) + 1), m), {});
      expect(Math.max(...Object.values(counts))).toBeLessThanOrEqual(2);
      expect(firstCardPlan(items, slug)).toEqual(plan);
      for (const topic of TOUR_TOPICS) {
        const r = topicListings(items, slug, topic);
        expect(r.items.length).toBeLessThanOrEqual(6);
        if (r.topical && plan[topic]) expect(r.items[0].code).toBe(plan[topic]);
      }
    });
  }
  it("nothing topic-specific → the place's listings in their existing order", () => {
    const items = [{ code: "x", title: "Museum entry", rating: 4, reviews: 1 }, { code: "y", title: "Gift shop voucher", rating: 4, reviews: 1 }] as PlaceExperience[];
    expect(topicListings(items, "p", "glamping")).toEqual({ items, topical: false });
    expect(topicListings(items, "p", null).items).toEqual(items);
  });
  it("B3: the guide pages of each sample place no longer share one tour list", () => {
    const rows: string[] = [];
    for (const [slug, { items }] of Object.entries(PLACES)) {
      const firsts = new Set<string>();
      for (const p of PAGES) {
        const r = topicListings(items, slug, p.topic);
        if (p.topic) firsts.add(r.items[0]?.code ?? "");
        rows.push(`| ${slug} | ${p.page} | ${r.topical || !p.topic ? "" : "fallback: "}${r.items.slice(0, 3).map((i) => i.title.replace(/\|/g, "/")).join(" · ")} |`);
      }
      expect(firsts.size).toBeGreaterThanOrEqual(3);
    }
    if (process.env.TRAVELER_REPORT) writeFileSync(process.env.TRAVELER_REPORT, rows.join("\n"));
  });
});
