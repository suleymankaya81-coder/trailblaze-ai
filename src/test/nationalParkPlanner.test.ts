import { describe, expect, it } from "vitest";
import { groupParksByCountry, plannerLead } from "@/lib/seo/nationalParkPlanner";

const parks = [
  { slug: "zion", name: "Zion", country: "us" },
  { slug: "acadia", name: "Acadia", country: "us" },
  { slug: "banff", name: "Banff", country: "ca" },
];

describe("national park trip planner", () => {
  it("orders countries by park count and parks A–Z", () => {
    const g = groupParksByCountry(parks);
    expect(g.map((c) => c.code)).toEqual(["us", "ca"]);
    expect(g[0]?.parks.map((p) => p.slug)).toEqual(["acadia", "zion"]);
  });
  it("states only the stored counts in the lead", () => {
    expect(plannerLead(groupParksByCountry(parks))).toContain("3 national parks in 2 countries");
    expect(plannerLead([])).not.toMatch(/\d/);
  });
});
