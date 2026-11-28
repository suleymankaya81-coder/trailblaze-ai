// Read-only validation of src/data/climate.json (NASA POWER) and best-time review samples (gated, not published).
// No network, no AI. Run after scripts/climate/build_climate.py:
//   npx tsx scripts/audits/seo-structure-2/climate_audit.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bestTimeModel, sanityIssues, type ClimateMeta, type ClimatePlace } from "../../../src/lib/climate/bestTime";

const HERE = new URL(".", import.meta.url).pathname;
const ROOT = join(HERE, "../../..");
const geo: Record<string, string> = JSON.parse(readFileSync(join(ROOT, "src/data/destination-geo.json"), "utf8"));
const climate = JSON.parse(readFileSync(join(ROOT, "src/data/climate.json"), "utf8")) as { meta: ClimateMeta; places: Record<string, ClimatePlace> };
const names: Record<string, string> = {};
// Place names from every stored catalog (all countries).
const walk = (dir: string) => { for (const f of readdirSync(dir, { withFileTypes: true })) {
  const p = join(dir, f.name);
  if (f.isDirectory() && !/cache|completion|batches|source-packets|multiday/.test(f.name)) walk(p);
  else if (/(^|-)catalog\.json$/.test(f.name)) { try { for (const r of JSON.parse(readFileSync(p, "utf8"))) if (r?.slug && r.name && !names[r.slug]) names[r.slug] = r.name; } catch { /* not a list */ } }
} };
walk(join(ROOT, "scripts/content-pipeline"));
const nameOf = (s: string) => names[s] ?? s.replace(/-(nsw|vic|qld|wa|sa|tas|nt|act)$/, "").split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
const cc = (s: string) => geo[s]?.split("/")[0] ?? "?";
const group = (c: string) => (c === "au" ? "Australia" : c === "nz" ? "New Zealand" : c === "us" ? "United States" : c === "ca" ? "Canada" : "Europe");

// Broad plausibility bands (my own expectations from general climatology, not reference data).
type Check = { slug: string; label: string; ok: (p: ClimatePlace) => boolean };
const hi = (p: ClimatePlace, m: number) => p.months[m].high, lo = (p: ClimatePlace, m: number) => p.months[m].low;
const year = (p: ClimatePlace) => p.months.reduce((a, m) => a + m.precipMm, 0);
const wettest = (p: ClimatePlace) => p.months.reduce((b, m, i) => (m.precipMm > p.months[b].precipMm ? i : b), 0);
const between = (x: number, a: number, b: number) => x >= a && x <= b;
const CHECKS: Record<string, Check[]> = {
  "United States": [
    { slug: "death-valley-national-park", label: "July average high ≥ 38 °C", ok: (p) => hi(p, 6) >= 38 },
    { slug: "yellowstone", label: "January average high ≤ 2 °C", ok: (p) => hi(p, 0) <= 2 },
    { slug: "denali-national-park", label: "January average high ≤ −5 °C", ok: (p) => hi(p, 0) <= -5 },
    { slug: "everglades-national-park", label: "January average low ≥ 8 °C and wettest month Jun–Sep", ok: (p) => lo(p, 0) >= 8 && between(wettest(p), 5, 8) },
    { slug: "hawaii-volcanoes-national-park", label: "Average highs vary < 6 °C through the year", ok: (p) => Math.max(...p.months.map((m) => m.high)) - Math.min(...p.months.map((m) => m.high)) < 6 },
    { slug: "zion", label: "July average high 28–42 °C", ok: (p) => between(hi(p, 6), 28, 42) },
    { slug: "acadia", label: "January average high ≤ 3 °C, July 19–30 °C", ok: (p) => hi(p, 0) <= 3 && between(hi(p, 6), 19, 30) },
    { slug: "olympic", label: "Wettest month Oct–Jan", ok: (p) => [9, 10, 11, 0].includes(wettest(p)) },
    { slug: "joshua-tree", label: "Annual precipitation < 350 mm", ok: (p) => year(p) < 350 },
    { slug: "glacier", label: "January average high ≤ 2 °C", ok: (p) => hi(p, 0) <= 2 },
  ],
  Europe: [
    { slug: "amalfi-coast", label: "July average high 25–33 °C", ok: (p) => between(hi(p, 6), 25, 33) },
    { slug: "cliffs-of-moher", label: "July average high 14–22 °C, annual precipitation > 700 mm", ok: (p) => between(hi(p, 6), 14, 22) && year(p) > 700 },
    { slug: "thingvellir-national-park", label: "July average high 9–17 °C", ok: (p) => between(hi(p, 6), 9, 17) },
    { slug: "abisko-national-park", label: "January average high ≤ −3 °C", ok: (p) => hi(p, 0) <= -3 },
    { slug: "lofoten", label: "January average low ≥ −9 °C (mild for its latitude)", ok: (p) => lo(p, 0) >= -9 },
    { slug: "swiss-national-park", label: "January average high ≤ 3 °C", ok: (p) => hi(p, 0) <= 3 },
    { slug: "berchtesgaden-national-park", label: "January average high ≤ 4 °C", ok: (p) => hi(p, 0) <= 4 },
    { slug: "plitvice-lakes-national-park", label: "July average high 21–31 °C", ok: (p) => between(hi(p, 6), 21, 31) },
    { slug: "lake-bled", label: "January average high −2–7 °C", ok: (p) => between(hi(p, 0), -2, 7) },
    { slug: "peak-district-national-park", label: "July average high 16–24 °C", ok: (p) => between(hi(p, 6), 16, 24) },
  ],
  Australia: [
    { slug: "uluru-kata-tjuta-national-park-nt", label: "January average high ≥ 33 °C, annual precipitation < 450 mm", ok: (p) => hi(p, 0) >= 33 && year(p) < 450 },
    { slug: "karijini-national-park-wa", label: "January average high ≥ 33 °C", ok: (p) => hi(p, 0) >= 33 },
    { slug: "nitmiluk-national-park-nt", label: "Wettest month Dec–Mar (tropical wet season)", ok: (p) => [11, 0, 1, 2].includes(wettest(p)) },
    { slug: "royal-national-park-nsw", label: "January average high 22–30 °C, July 14–21 °C", ok: (p) => between(hi(p, 0), 22, 30) && between(hi(p, 6), 14, 21) },
    { slug: "freycinet-national-park-tas", label: "January average high 17–26 °C", ok: (p) => between(hi(p, 0), 17, 26) },
    { slug: "grampians-national-park-vic", label: "January average high 23–32 °C", ok: (p) => between(hi(p, 0), 23, 32) },
    { slug: "wilsons-promontory-national-park-vic", label: "January average high 17–26 °C", ok: (p) => between(hi(p, 0), 17, 26) },
    { slug: "lamington-national-park-qld", label: "Wettest month Dec–Mar", ok: (p) => [11, 0, 1, 2].includes(wettest(p)) },
    { slug: "ikara-flinders-ranges-national-park-sa", label: "Annual precipitation < 500 mm", ok: (p) => year(p) < 500 },
    { slug: "springbrook-national-park-qld", label: "Annual precipitation > 1,000 mm", ok: (p) => year(p) > 1000 },
  ],
  "New Zealand": [
    { slug: "fiordland-national-park", label: "Annual precipitation > 1,200 mm", ok: (p) => year(p) > 1200 },
    { slug: "franz-josef-glacier", label: "Annual precipitation > 1,500 mm", ok: (p) => year(p) > 1500 },
    { slug: "aoraki-mount-cook-national-park", label: "January average high ≤ 22 °C", ok: (p) => hi(p, 0) <= 22 },
    { slug: "tongariro-national-park", label: "July average high ≤ 10 °C", ok: (p) => hi(p, 6) <= 10 },
    { slug: "mount-aspiring-national-park", label: "July average high ≤ 8 °C", ok: (p) => hi(p, 6) <= 8 },
    { slug: "kepler-track", label: "July average high ≤ 10 °C", ok: (p) => hi(p, 6) <= 10 },
    { slug: "abel-tasman-national-park", label: "January average high 18–26 °C", ok: (p) => between(hi(p, 0), 18, 26) },
    { slug: "waitomo-caves", label: "January average high 20–27 °C", ok: (p) => between(hi(p, 0), 20, 27) },
    { slug: "cathedral-cove", label: "January average high 20–27 °C", ok: (p) => between(hi(p, 0), 20, 27) },
    { slug: "banks-peninsula", label: "January average high 17–25 °C", ok: (p) => between(hi(p, 0), 17, 25) },
  ],
};

const places = climate.places;
const slugs = Object.keys(places);
const issues = Object.fromEntries(slugs.map((s) => [s, sanityIssues(places[s])]).filter(([, v]) => (v as string[]).length));
const highGrid = slugs.filter((s) => (places[s].gridElevationM ?? 0) >= 1200);
const mountainName = /mount|mt-|glacier|peak|summit|alps|alpine|teide|zugspitze|jungfrau|matterhorn|aoraki|tongariro|ruapehu|kosciuszko|snowy/;
const lowGridMountains = slugs.filter((s) => mountainName.test(s) && (places[s].gridElevationM ?? 0) < 600);
const byGroup: Record<string, { places: number; withClimate: number; sanityFail: number; highGrid: number }> = {};
for (const s of Object.keys(geo)) {
  const g = group(cc(s));
  byGroup[g] ??= { places: 0, withClimate: 0, sanityFail: 0, highGrid: 0 };
  byGroup[g].places++;
  if (places[s]) byGroup[g].withClimate++;
  if (issues[s]) byGroup[g].sanityFail++;
  if (highGrid.includes(s)) byGroup[g].highGrid++;
}
const fmt = (p: ClimatePlace) => `Jan ${p.months[0].low}/${p.months[0].high} °C, Jul ${p.months[6].low}/${p.months[6].high} °C, ${year(p)} mm/yr, grid ${p.gridElevationM} m`;
const known = Object.fromEntries(Object.entries(CHECKS).map(([g, cs]) => [g, cs.map((c) => {
  const p = places[c.slug];
  return { slug: c.slug, expectation: c.label, result: p ? (c.ok(p) ? "plausible" : "OUTLIER") : "no data", values: p ? fmt(p) : null };
})]));
writeFileSync(join(HERE, "climate_validation.json"), JSON.stringify({ meta: climate.meta, byGroup, sanityFailures: issues, highGridCells: highGrid.length, lowGridMountains, known }, null, 1));

// Samples: 30 per group, spread across countries (round-robin), deterministic order.
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
let md = "# Best-time samples (gated, not published)\n\n";
md += "**Status.** These are review samples only. The model is `indexable=false` and no route renders it.\n\n";
md += `**Data.** The text comes from NASA POWER climate averages (${climate.meta.period}) plus daylight computed from the coordinates.\n\n`;
md += "**Wording.** The text says \"climate averages\". It never claims a verified or recommended season.\n\n";
md += "**Excluded from these samples.** Places that failed a sanity check, and mountain-named places in low grid cells (grid elevation under 600 m), where grid averages would overstate warmth.\n\n";
md += "**Grid resolution.** NASA POWER meteorology is at the source grid's native resolution, so nearby places often share identical values (see report).\n\n";
md += `**Attribution included in every model:**\n\n> ${climate.meta.attribution}\n>\n> ${climate.meta.dataReference}\n\n`;
for (const g of ["Europe", "Australia", "New Zealand"]) {
  const pool = slugs.filter((s) => group(cc(s)) === g && !issues[s] && !lowGridMountains.includes(s)).sort((a, b) => hash(a) - hash(b));
  const byC = new Map<string, string[]>();
  for (const s of pool) byC.set(cc(s), [...(byC.get(cc(s)) ?? []), s]);
  const picked: string[] = [];
  while (picked.length < 30 && [...byC.values()].some((v) => v.length)) for (const v of byC.values()) if (v.length && picked.length < 30) picked.push(v.shift()!);
  md += `## ${g}\n\n**${pool.length}** places with plausible climate data; **${picked.length}** samples shown.\n\n`;
  for (const s of picked) {
    const m = bestTimeModel(nameOf(s), places[s], climate.meta);
    md += `### ${m.name} (${cc(s).toUpperCase()})\n\n${m.summary.join(" ")}\n\n`;
    if (m.caveats.length) md += `> ${m.caveats.join(" ")}\n\n`;
    md += "| | " + m.months.map((x) => x.month.slice(0, 3)).join(" | ") + " |\n|---|" + m.months.map(() => "---").join("|") + "|\n";
    md += "| High °C | " + m.months.map((x) => x.highC).join(" | ") + " |\n| Low °C | " + m.months.map((x) => x.lowC).join(" | ") + " |\n";
    md += "| Rain mm | " + m.months.map((x) => x.precipMm).join(" | ") + " |\n| Daylight h | " + m.months.map((x) => x.daylightH).join(" | ") + " |\n\n";
  }
}
writeFileSync(join(HERE, "best-time-samples.md"), md);
console.log(JSON.stringify({ byGroup, sanityFailures: Object.keys(issues).length, highGrid: highGrid.length, lowGridMountains: lowGridMountains.length }, null, 1));
for (const [g, rows] of Object.entries(known)) for (const r of rows) console.log(g, r.result, r.slug, r.values ?? "");
