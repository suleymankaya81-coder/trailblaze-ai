// Gated draft samples + counts for country/region best-time guides (no route, no sitemap, indexable=false).
// Run: npx tsx scripts/audits/seo-structure-3/country_best_time.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MIN_DISTINCT_CELLS, areaBestTime, areaEligibility, areaSummary, type AreaBestTime } from "../../../src/lib/climate/countryBestTime";
import { monthName, fmtNumber, toF } from "../../../src/lib/climate/placeClimate";
import { countryLabel } from "../../../src/lib/data/countryDirectory";
import { regionName } from "../../../src/lib/seo/breadcrumbs";

const HERE = new URL(".", import.meta.url).pathname;
const ROOT = join(HERE, "../../..");
const climate = JSON.parse(readFileSync(join(ROOT, "src/data/climate.json"), "utf8"));
const geo: Record<string, string> = JSON.parse(readFileSync(join(ROOT, "src/data/destination-geo.json"), "utf8"));
const countries = [...new Set(Object.values(geo).map((g) => g.split("/")[0]))].sort();
const regions = [...new Set(Object.values(geo))].sort();

const countryRows = countries.map((c) => ({ c, ...areaEligibility(geo, climate.places, c) }));
const regionRows = regions.map((g) => { const [c, r] = g.split("/"); return { c, r, ...areaEligibility(geo, climate.places, c, r) }; });
const okC = countryRows.filter((x) => x.eligible), okR = regionRows.filter((x) => x.eligible);
const linked = new Set<string>();
for (const x of okC) areaBestTime(geo, climate, x.c)!.children.forEach((ch) => linked.add(ch.slug));
const linkedR = new Set<string>();
for (const x of okR) areaBestTime(geo, climate, x.c, x.r)!.children.forEach((ch) => linkedR.add(ch.slug));
const counts = {
  rule: `>= ${MIN_DISTINCT_CELLS} distinct grid cells (identical monthly values count once; excluded places not counted)`,
  countries: { total: countries.length, eligible: okC.length, linkedPlaces: linked.size, notEligible: countryRows.filter((x) => !x.eligible).map((x) => `${x.c} (${x.distinctCells})`) },
  regions: { total: regions.length, eligible: okR.length, linkedPlaces: linkedR.size, eligibleList: okR.map((x) => `${x.c}/${x.r} (${x.distinctCells})`) },
  pagesIfEnabled: okC.length + okR.length,
  placePagesLinked: new Set([...linked, ...linkedR]).size,
};
writeFileSync(join(HERE, "country_best_time_counts.json"), JSON.stringify(counts, null, 1));

const table = (a: AreaBestTime, l: "en" | "de" | "fr") => {
  const f = a.country === "us";
  const t = (c: number) => `${fmtNumber(c, l)}${f ? ` / ${toF(c)} °F` : ""}`;
  const head = { en: ["Median high °C", "Median low °C", "Median rain mm", "High °C, 10th–90th pct"], de: ["Median Höchstwert °C", "Median Tiefstwert °C", "Median Niederschlag mm", "Höchstwert °C, 10.–90. Perz."], fr: ["Maximale médiane °C", "Minimale médiane °C", "Pluie médiane mm", "Maximale °C, 10e–90e cent."] }[l];
  let md = "| | " + a.months.map((_, i) => monthName(i, l, "short")).join(" | ") + " |\n|---|" + a.months.map(() => "---").join("|") + "|\n";
  md += `| ${head[0]} | ` + a.months.map((m) => t(m.high)).join(" | ") + " |\n";
  md += `| ${head[1]} | ` + a.months.map((m) => t(m.low)).join(" | ") + " |\n";
  md += `| ${head[2]} | ` + a.months.map((m) => m.precipMm).join(" | ") + " |\n";
  md += `| ${head[3]} | ` + a.months.map((m) => `${fmtNumber(m.highP10, l)}–${fmtNumber(m.highP90, l)}`).join(" | ") + " |\n";
  return md;
};
const SAMPLE = ["us", "ca", "au", "nz", "it", "es", "fr", "no", "gb", "is"];
const LOCALIZED = ["it", "no", "au"];
let md = `# Country best-time guide samples (gated draft, not published)\n\n`;
md += `**Status.** These are review samples only. Each model is \`indexable=false\`, has no route and is not in any sitemap.\n\n`;
md += `**Data.** Monthly medians and the 10th–90th percentile spread are computed across distinct NASA POWER grid cells. Places with identical stored values count once, and excluded places (sanity failures, mountain names in low grid cells) are left out.\n\n`;
md += `**Rule.** ${counts.rule}.\n\n`;
md += `**If enabled.** ${counts.pagesIfEnabled} pages (${okC.length} countries + ${okR.length} regions), linking to ${counts.placePagesLinked} place pages.\n\n`;
for (const c of SAMPLE) {
  const a = areaBestTime(geo, climate, c);
  if (!a) continue;
  const langs = LOCALIZED.includes(c) ? (["en", "de", "fr"] as const) : (["en"] as const);
  for (const l of langs) {
    md += `## ${countryLabel(c, l)} (${l})\n\n${areaSummary(a, countryLabel(c, l), l).join(" ")}\n\n${table(a, l)}\n`;
  }
  md += `**Child places linked:** ${a.children.length} (for example ${a.children.slice(0, 5).map((x) => x.path).join(", ")}).\n\n`;
  md += `**Attribution:** ${a.attribution} ${a.dataReference}\n\n`;
}
writeFileSync(join(HERE, "country-best-time-samples.md"), md);
console.log(JSON.stringify({ ...counts, regions: { ...counts.regions, eligibleList: counts.regions.eligibleList.length } }, null, 1));
void regionName;
