// Builds src/data/best-time-areas.json: the countries/regions whose "Best time to visit … : climate averages" page
// exists (≥ 10 distinct grid cells AND ≥ 250 unique data-derived words in en/de/fr). Small, browser-safe list used
// by the family decision (links, sitemap, routes). Run after build_climate.py:
//   npx tsx scripts/climate/build_best_time_areas.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { areaQualifies } from "../../src/lib/climate/areaBestTimeInput";
import { areaEligibility } from "../../src/lib/climate/countryBestTime";

const ROOT = join(new URL(".", import.meta.url).pathname, "../..");
const geo: Record<string, string> = JSON.parse(readFileSync(join(ROOT, "src/data/destination-geo.json"), "utf8"));
const climate = JSON.parse(readFileSync(join(ROOT, "src/data/climate.json"), "utf8"));
const countries = [...new Set(Object.values(geo).map((g) => g.split("/")[0]))].sort();
const regions = [...new Set(Object.values(geo))].sort();
const out = { rule: ">= 10 distinct grid cells and >= 250 unique data-derived words in en, de and fr", countries: [] as string[], regions: [] as string[], dropped: [] as { area: string; reason: string; words?: Record<string, number> }[] };
for (const c of countries) {
  if (!areaEligibility(geo, climate.places, c).eligible) continue;
  const q = areaQualifies(geo, climate, c, null);
  if (q.ok) out.countries.push(c); else out.dropped.push({ area: c, reason: q.reason!, words: q.words });
}
for (const g of regions) {
  const [c, r] = g.split("/");
  if (!areaEligibility(geo, climate.places, c, r).eligible) continue;
  const q = areaQualifies(geo, climate, c, r);
  if (q.ok) out.regions.push(g); else out.dropped.push({ area: g, reason: q.reason!, words: q.words });
}
writeFileSync(join(ROOT, "src/data/best-time-areas.json"), JSON.stringify(out, null, 1) + "\n");
console.log({ countries: out.countries.length, regions: out.regions.length, dropped: out.dropped.length });
for (const d of out.dropped) console.log(d.area, d.reason, JSON.stringify(d.words));
