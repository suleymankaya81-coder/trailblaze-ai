import { describe, expect, it } from "vitest";
import { HUB_SEO } from "./hubSeo";
import { CORRIDOR_KEYWORDS, DESCRIPTION_MAX, LOOP_KEYWORDS, TITLE_MAX } from "./routeSeo";
import { deHead } from "@/lib/i18n/deTemplate";

describe("hub SEO metadata", () => {
  it("keeps every title within the Google title limit", () => {
    for (const seo of Object.values(HUB_SEO)) {
      expect(seo.title.length).toBeLessThanOrEqual(TITLE_MAX);
    }
  });

  it("keeps every description within the Google description limit", () => {
    for (const seo of Object.values(HUB_SEO)) {
      expect(seo.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    }
  });

  it("gives every hub a unique title and description", () => {
    const titles = Object.values(HUB_SEO).map((s) => s.title);
    const descriptions = Object.values(HUB_SEO).map((s) => s.description);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("does not reuse loop or corridor keyword phrases", () => {
    const taken = [...Object.values(LOOP_KEYWORDS), ...Object.values(CORRIDOR_KEYWORDS)].map((k) => k.toLowerCase());
    for (const seo of Object.values(HUB_SEO)) {
      expect(taken).not.toContain(seo.keyword.toLowerCase());
    }
  });

  it("targets a real search phrase in each title", () => {
    for (const seo of Object.values(HUB_SEO)) {
      expect(seo.title.toLowerCase()).toContain(seo.keyword.toLowerCase().split(" ")[0]);
    }
  });

  it("translates fly-and-drive and RV hub search metadata into German", () => {
    for (const seo of [HUB_SEO.flyAndDrive, HUB_SEO.rvCamping]) {
      const head = deHead({
        meta: [
          { title: seo.title },
          { name: "description", content: seo.description },
          { property: "og:title", content: seo.title },
          { property: "og:description", content: seo.description },
        ],
      });
      const title = head.meta.find((tag: Record<string, unknown>) => typeof tag.title === "string")?.title as string;
      const description = head.meta.find((tag: Record<string, unknown>) => tag.name === "description")?.content as string;
      expect(title).not.toBe(seo.title);
      expect(description).not.toBe(seo.description);
      expect(title.length).toBeLessThanOrEqual(TITLE_MAX);
      expect(description.length).toBeGreaterThanOrEqual(70);
      expect(description.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
      expect(head.meta.find((tag: Record<string, unknown>) => tag.property === "og:title")?.content).toBe(title);
      expect(head.meta.find((tag: Record<string, unknown>) => tag.property === "og:description")?.content).toBe(description);
    }
  });
});
