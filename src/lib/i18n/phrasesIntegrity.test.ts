// The generated phrase tables must map each English phrase to ITS translation. In 2026-11 the French table had
// 120 shifted values (each key showed another phrase's text, or English), so French pages printed wrong sentences.
import { describe, expect, it } from "vitest";
import fr from "./phrases.fr.generated.json";
import de from "./phrases.de.generated.json";

for (const [locale, table] of [["fr", fr], ["de", de]] as const) {
  describe(`phrases.${locale}.generated.json integrity`, () => {
    const entries = Object.entries(table as Record<string, string>);
    it("no value is another key's untranslated text", () => {
      const t = table as Record<string, string>;
      // A value that is itself a key with a DIFFERENT translation is a shifted (wrong) entry.
      expect(entries.filter(([k, v]) => v !== k && v in t && t[v] !== v).map(([k]) => k)).toEqual([]);
    });
    it("every number in the English phrase survives in the translation", () => {
      const nums = (x: string): string[] => x.replace(/(\d)[\s,.\u00a0\u202f](?=\d{3}(?!\d))/g, "$1").match(/\d+/g) ?? [];
      const bad = entries.filter(([k, v]) => { const vd = nums(v); return nums(k).some((n) => !vd.includes(n)); }).map(([k, v]) => `${k} => ${v}`);
      expect(bad).toEqual([]);
    });
  });
}
describe("French phrases recovered from the shifted block", () => {
  it("maps the first keys to their own translations", () => {
    const t = fr as Record<string, string>;
    expect(t["3 · Where to park the rig near Yellowstone National Park"]).toMatch(/^3 · Où garer .*Yellowstone/);
    expect(t["2026 Entry and Separate Stay Reservations"]).toMatch(/2026/);
    expect(t["Denver International Airport"]).toBe("Aéroport international de Denver");
  });
});

describe("fixed product and booking strings are translated (they appeared in English on every de/fr page)", () => {
  it("every trip-essentials purpose, name and description has a German and French phrase", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync("src/lib/data/tripEssentials.catalog.ts", "utf8");
    const vals = new Set<string>();
    for (const f of ["purpose", "name", "description"]) for (const m of src.matchAll(new RegExp(`"${f}":\\s*"((?:[^"\\\\]|\\\\.)*)"`, "g"))) vals.add(JSON.parse(`"${m[1]}"`));
    const missing = [...vals].flatMap((v) => [["de", de], ["fr", fr]].filter(([, t]) => !(v in (t as Record<string, string>))).map(([l]) => `${l}: ${v}`));
    expect(missing).toEqual([]);
    expect((de as Record<string, string>)["Or choose an RV · Motorhome Republic"]).toBeTruthy();
  });
});
