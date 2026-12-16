import { describe, expect, it } from "vitest";
import { fillParams, localTarget } from "./localPath";

describe("German link targets", () => {
  it("points place, road-trip and hub links to the German version", () => {
    expect(localTarget(fillParams("/destinations/$slug", { slug: "acadia" }), "de")).toBe("/de/destinations/us/maine/acadia");
    expect(localTarget("/road-trips/utah-mighty-5-loop", "de")).toBe("/de/road-trips/utah-mighty-5-loop");
    expect(localTarget("/trip-guides", "de")).toBe("/de/trip-guides");
    expect(localTarget("/", "de")).toBe("/de");
  });
  it("keeps saved search guides and untranslated pages in English", () => {
    // Guides have no German version: the link goes to the English guide at its new address.
    expect(localTarget("/acadia-best-time-to-visit", "de")).toBe("/destinations/us/maine/acadia/best-time");
    expect(localTarget("/contact", "de")).toBeNull();
    // Legal pages have German versions; the notice has its own German address.
    expect(localTarget("/privacy", "de")).toBe("/de/privacy");
    expect(localTarget("/legal-notice", "de")).toBe("/de/rechtliche-hinweise");
    expect(localTarget("/gear/category/bike", "de")).toBeNull();
  });
  it("rewrites old English addresses and leaves current ones unchanged", () => {
    expect(localTarget("/destinations/acadia", "en")).toBe("/destinations/us/maine/acadia");
    expect(localTarget("/about", "en")).toBeNull();
  });
});

describe("French link targets", () => {
  it("localizes home, country and park pages", () => {
    expect(localTarget("/", "fr")).toBe("/fr");
    expect(localTarget("/destinations/fr", "fr")).toBe("/fr/destinations/fr");
    expect(localTarget("/destinations/acadia", "fr")).toBe("/fr/destinations/us/maine/acadia");
  });
  it("does not invent French guide routes", () => {
    expect(localTarget("/road-trips", "fr")).toBeNull();
    expect(localTarget("/gear", "fr")).toBeNull();
    expect(localTarget("/acadia-best-time-to-visit", "fr")).toBe("/destinations/us/maine/acadia/best-time");
  });
});
