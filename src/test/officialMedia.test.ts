import { describe, expect, it } from "vitest";
import { npsCopyrightFlag } from "@/lib/official/npsCredit";

describe("NPS image copyright flag", () => {
  it("is false for credits naming only NPS", () => {
    for (const c of ["NPS Photo", "NPS", "NPS / Jane Doe", "NPS Photo by Kelsey Graczyk", "National Park Service", "NPS Photo/J. Smith"])
      expect(npsCopyrightFlag(c), c).toBe(false);
  });
  it("is true when the credit contains ©", () => {
    expect(npsCopyrightFlag("© Jane Doe")).toBe(true);
    expect(npsCopyrightFlag("NPS Photo © Jane Doe")).toBe(true);
  });
  it("is true when the credit names an entity other than NPS", () => {
    for (const c of ["Friends of Acadia", "Jane Doe", "NPS / Friends of Acadia", "NPS/USGS", "Courtesy of Xanterra", "NPS / Library of Congress collection", "", null])
      expect(npsCopyrightFlag(c), String(c)).toBe(true);
  });
});
