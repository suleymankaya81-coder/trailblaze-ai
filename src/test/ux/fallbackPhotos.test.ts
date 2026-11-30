// D1: generic tour/ticket partner cards ("Tours near X", "Tickets & attractions", "City attraction pass") may only
// show a photo tied to the place itself; no fallback photo is shared across countries and none comes from the
// shared stock pools (the Golden Gate-style bridge on Capri came from the "tour"/"attraction" pools).
import { describe, expect, it } from "vitest";
import geo from "@/data/destination-geo.json";
import servicePhotos from "@/data/servicePhotos.json";
import { tourFallbackPhoto } from "@/components/destination/TravelpayoutsCards";
import { placeCardPhotos } from "@/lib/data/cardPhotos.server";

describe("D1 tour/ticket fallback photos", () => {
  const pool = new Set(Object.values(servicePhotos as Record<string, { url: string }[]>).flat().map((p) => p.url));
  const byUrl = new Map<string, Set<string>>();
  let shown = 0, text = 0;
  for (const [slug, where] of Object.entries(geo as Record<string, string>)) {
    const country = where.split("/")[0];
    for (const brand of ["klook", "tiqets", "gocity"] as const) {
      const photo = tourFallbackPhoto(brand, slug, placeCardPhotos(slug));
      if (!photo) { text++; continue; }
      shown++;
      (byUrl.get(photo.url) ?? byUrl.set(photo.url, new Set()).get(photo.url)!).add(country);
    }
  }
  it("never uses the shared stock pools", () => {
    expect([...byUrl.keys()].filter((u) => pool.has(u))).toEqual([]);
  });
  // Reviewed exception: one landmark on a border, photographed once, listed as a place in both countries.
  const SAME_LANDMARK = { "/images/destination-cards/117b08b4452ee2fb.jpg": "Horseshoe Falls (niagara-falls, us / niagara-falls-ontario, ca)" };
  it("no fallback photo is shared across countries", () => {
    expect([...byUrl].filter(([u, cs]) => cs.size > 1 && !(u in SAME_LANDMARK)).map(([u, cs]) => `${u}: ${[...cs].join(",")}`)).toEqual([]);
  });
  it("places without their own photos get a text card (counted, not substituted)", () => {
    expect(shown + text).toBe(Object.keys(geo).length * 3);
    expect(text).toBeGreaterThan(0);
  });
}, 60000);
