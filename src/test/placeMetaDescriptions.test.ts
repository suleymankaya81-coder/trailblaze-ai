// Reviewed search descriptions: 70–160 chars, unique, only for published repo places, and every multi-day
// description names only stops that are in that place's own stored plan.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { repoRows } from "./repoRows";

const stored = JSON.parse(readFileSync("src/data/place-meta-descriptions.json", "utf8")) as Record<string, string>;
const norm = (s: string) => s.normalize("NFC").replace(/’/g, "'").toLowerCase();

describe("reviewed place search descriptions", () => {
  it("are 70–160 characters, unique and belong to known places", () => {
    const slugs = new Set(repoRows().map((r) => r.slug));
    const values = Object.values(stored);
    expect(new Set(values).size).toBe(values.length);
    for (const [slug, d] of Object.entries(stored)) {
      expect(slugs.has(slug), slug).toBe(true);
      expect(d.length, slug).toBeGreaterThanOrEqual(70);
      expect(d.length, slug).toBeLessThanOrEqual(160);
    }
  });
  it("name only stops from the place's own stored plan", () => {
    for (const [slug, d] of Object.entries(stored)) {
      const m = d.match(/: (\d)-day plan with (.+?)\. Map/);
      if (!m) continue;
      const file = JSON.parse(readFileSync(`scripts/content-pipeline/oceania/completion/${slug}.json`, "utf8"));
      const days = file.payload.travel_plan.days as { stops: { name: string }[] }[];
      expect(days.length, slug).toBe(Number(m[1]));
      const stops = days.flatMap((x) => x.stops.map((s) => norm(s.name)));
      // Longest stop names first, so a name containing " and " is consumed whole.
      let rest = norm(m[2]);
      for (const s of [...stops].sort((a, b) => b.length - a.length)) rest = rest.split(s).join("");
      for (const s of stops) for (const part of s.split(" / ")) rest = rest.split(part).join("");
      expect(rest.replace(/,| and /g, "").trim(), `${slug}: ${d}`).toBe("");
    }
  });
});
