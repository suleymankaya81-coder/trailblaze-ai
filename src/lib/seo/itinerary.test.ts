import { describe, expect, it } from "vitest";
import { itineraryIndexing, realDayCount } from "./itinerary";

const real = (name: string) => ({ name, detail: `${name} is a medieval town on the coast with a cathedral and a cloister from the 13th century.` });
// Real stored boilerplate stop detail and day.
const boiler = { name: "Helvetinjärvi National Park", detail: "The reviewed sources do not establish current parking conditions for Helvetinjärvi National Park." };

describe("itinerary eligibility: at least 2 days of real content (gated)", () => {
  it("two days with real sourced stops qualify, but stay noindex and out of the sitemap", () => {
    const ix = itineraryIndexing([{ title: "Day 1", stops: [real("Amalfi")] }, { title: "Day 2", stops: [real("Positano")] }]);
    expect(ix).toMatchObject({ eligible: true, realDays: 2, indexable: false, inSitemap: false });
  });
  it("boilerplate-only or too-short details do not count as a day", () => {
    expect(realDayCount([{ stops: [real("Amalfi")] }, { stops: [boiler] }])).toBe(1);
    expect(realDayCount([{ stops: [real("Amalfi")] }, { stops: [{ name: "Ravello", detail: "A town." }] }])).toBe(1);
  });
  it("a second day repeating the same stops does not count", () => {
    expect(realDayCount([{ stops: [real("Amalfi")] }, { stops: [real("Amalfi")] }])).toBe(1);
  });
  it("single-day plans never qualify", () => {
    expect(itineraryIndexing([{ stops: [real("Amalfi"), real("Positano")] }]).eligible).toBe(false);
  });
});
