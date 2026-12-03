import { describe, expect, it } from "vitest";
import { SITE_ORIGIN } from "@/config/site";
import { guideHeroPhoto, guideShareImage, shareRendition } from "./guidePhotos";

const W = "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab";
const place = {
  slug: "test-place-without-card-photos",
  heroImage: `${W}/Hero.jpg/1920px-Hero.jpg`,
  gallery: [`${W}/One.jpg/1920px-One.jpg`, `${W}/Two.jpg/1280px-Two.jpg`, "/__l5e/assets-v1/x/three.jpg"],
  photoCredit: null,
};

describe("guide share image", () => {
  it("is the photo the guide hero shows, for every guide family", () => {
    for (const family of ["rv_camping", "no_reservation", "fly_and_drive", "best_time", "things_to_do", "trip_planner", "glamping"] as const) {
      expect(guideShareImage(place, family)).toBe(shareRendition(guideHeroPhoto(place, family)!.url));
    }
  });
  it("requests wide Wikimedia thumbnails at 1280 px and leaves smaller ones alone", () => {
    expect(shareRendition(`${W}/One.jpg/1920px-One.jpg`)).toBe(`${W}/One.jpg/1280px-One.jpg`);
    expect(shareRendition(`${W}/Two.jpg/1280px-Two.jpg`)).toBe(`${W}/Two.jpg/1280px-Two.jpg`);
    expect(shareRendition(`${W}/S.jpg/960px-S.jpg`)).toBe(`${W}/S.jpg/960px-S.jpg`);
  });
  it("makes site-hosted photos absolute and rejects unusable addresses", () => {
    expect(shareRendition("/__l5e/assets-v1/x/three.jpg")).toBe(`${SITE_ORIGIN}/__l5e/assets-v1/x/three.jpg`);
    expect(shareRendition("http://example.com/a.jpg")).toBeNull();
    expect(shareRendition(null)).toBeNull();
  });
  it("gives neighbouring guide families different photos when the place has a gallery", () => {
    expect(guideShareImage(place, "rv_camping")).not.toBe(guideShareImage(place, "no_reservation"));
  });
});
