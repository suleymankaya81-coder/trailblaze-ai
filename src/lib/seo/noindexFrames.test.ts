import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Noindex pages must stay crawlable: a robots.txt Disallow would hide their noindex from crawlers.
describe("trip-builder and experience frames use meta noindex, not robots.txt", () => {
  const robots = readFileSync("public/robots.txt", "utf8");
  it("robots.txt does not block them", () => {
    expect(robots).not.toMatch(/Disallow:\s*\/(de\/)?trip-builder/);
    expect(robots).not.toMatch(/Disallow:\s*\/experiences/);
  });
  it("each route emits a robots noindex meta", () => {
    expect(readFileSync("src/routes/trip-builder.$slug.tsx", "utf8")).toContain('{ name: "robots", content: "noindex, follow" }');
    for (const f of ["experiences.place.$slug.tsx", "experiences.home.tsx", "experiences.$corridor.tsx"])
      expect(readFileSync(`src/routes/${f}`, "utf8")).toContain('{ name: "robots", content: "noindex, nofollow, nosnippet" }');
    // German trip-builder reuses the English head (deHead keeps the robots tag).
    expect(readFileSync("src/routes/de.trip-builder.$slug.tsx", "utf8")).toContain("deHead(en.head?.(ctx))");
  });
});
