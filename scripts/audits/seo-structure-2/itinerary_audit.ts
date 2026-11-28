// Read-only: count itinerary-eligible places (>= 2 real days after boilerplate filtering) in Europe and AU/NZ
// from the stored plans in the repo, and write review samples. No DB, no network, no AI.
// Run: npx tsx scripts/audits/seo-structure-2/itinerary_audit.ts
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { itineraryIndexing, realStops, type PlanDayLike } from "../../../src/lib/seo/itinerary";

const HERE = new URL(".", import.meta.url).pathname;
const ROOT = join(HERE, "../../..");
const CP = join(ROOT, "scripts/content-pipeline");
const geo: Record<string, string> = JSON.parse(readFileSync(join(ROOT, "src/data/destination-geo.json"), "utf8"));
const cc = (s: string) => geo[s].split("/")[0];
const group = (c: string) => (c === "au" ? "Australia" : c === "nz" ? "New Zealand" : c === "us" || c === "ca" ? null : "Europe");

type Rec = { name: string; days: PlanDayLike[]; source: string; airport?: string; airportName?: string; drive?: number };
const recs = new Map<string, Rec>();
const read = (p: string) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; } };
const take = (slug: string, j: any, source: string, force = false) => {
  if (!geo[slug] || !group(cc(slug)) || !j || typeof j !== "object") return;
  const b = j.bundle ?? {}, plan = b.travel?.plan, s = { ...(j.payload ?? {}), ...(b.summary ?? {}) };
  if (!plan?.days) return;
  const prev = recs.get(slug);
  if (prev && !force) { prev.airport ??= j.airport?.code ?? s.nearest_airport_code; prev.airportName ??= j.airport?.name ?? s.nearest_airport_name; prev.drive ??= j.route?.minutes ?? s.drive_minutes; return; }
  recs.set(slug, { name: b.travel?.overview_name || j.name || prev?.name || slug, days: plan.days, source,
    airport: j.airport?.code ?? s.nearest_airport_code ?? prev?.airport, airportName: j.airport?.name ?? s.nearest_airport_name ?? prev?.airportName, drive: j.route?.minutes ?? s.drive_minutes ?? prev?.drive });
};
const dirs = readdirSync(CP).filter((d) => existsSync(join(CP, d, "completion"))).map((d) => join(CP, d, "completion")).concat([join(CP, "fr-pt-gr-completion")]);
for (const d of dirs) for (const f of readdirSync(d)) if (f.endsWith(".json")) { const j = read(join(d, f)); take(j?.slug ?? f.slice(0, -5), j, d.replace(ROOT + "/", "")); }
for (const f of readdirSync(join(CP, "combined-content"))) if (f.endsWith(".json")) {
  const j = read(join(CP, "combined-content", f)), slug = f.slice(0, -5);
  // Applied multi-day plans (multiday-europe.py) replace the earlier one-day plan.
  take(slug, j, "combined-content" + (j?.method === "multiday-verbatim-quotes" ? " (multiday)" : ""), j?.method === "multiday-verbatim-quotes");
}

// Catalog access modes (road / ferry / boat / foot / unknown); a drive time is shown only for confirmed road access.
const access = new Map<string, string>();
const walkCat = (dir: string) => { for (const f of readdirSync(dir, { withFileTypes: true })) {
  const p = join(dir, f.name);
  if (f.isDirectory()) walkCat(p);
  else if (/-catalog\.json$|^catalog\.json$/.test(f.name)) for (const r of (read(p) ?? [])) if (r?.slug && r.access && !access.has(r.slug)) access.set(r.slug, r.access);
} };
walkCat(CP);
const siteAccess: Record<string, string> = JSON.parse(readFileSync(join(ROOT, "src/data/destination-access.json"), "utf8"));
const accessOf = (slug: string) => siteAccess[slug] ?? access.get(slug) ?? "unknown";
const all = Object.keys(geo).filter((s) => group(cc(s)));
const stats: Record<string, { places: number; withPlan: number; eligible: number; days: Record<number, number> }> = {};
const perCountry: Record<string, { places: number; eligible: number }> = {};
const eligible: { slug: string; rec: Rec; realDays: number }[] = [];
for (const slug of all) {
  const g = group(cc(slug))!, r = recs.get(slug);
  stats[g] ??= { places: 0, withPlan: 0, eligible: 0, days: {} };
  perCountry[cc(slug)] ??= { places: 0, eligible: 0 };
  stats[g].places++; perCountry[cc(slug)].places++;
  if (!r) continue;
  stats[g].withPlan++;
  const ix = itineraryIndexing(r.days);
  stats[g].days[ix.realDays] = (stats[g].days[ix.realDays] ?? 0) + 1;
  if (ix.eligible) { stats[g].eligible++; perCountry[cc(slug)].eligible++; eligible.push({ slug, rec: r, realDays: ix.realDays }); }
}
writeFileSync(join(HERE, "itinerary_counts.json"), JSON.stringify({ rule: ">= 2 real days (stop detail >= 8 words after knownFactsOnly; repeated stops do not add a day)", stats, perCountry }, null, 1));

// Deterministic samples: up to 30 per group, spread across countries (round-robin by country, then slug order).
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
let md = "# Itinerary samples (gated, not published)\n\n";
md += "**Status.** These are review samples only. They are built from the stored plans in the repository, which use verbatim-sourced stop details.\n\n";
md += "**What was filtered out.** Boilerplate sentences (\"not established\", \"check official…\") are removed. The airport and drive line uses the stored route.\n\n";
md += "**Indexing.** Every page built from this data is `indexable=false` and not in the sitemap until you approve it.\n\n";
for (const g of ["Europe", "Australia", "New Zealand"]) {
  const pool = eligible.filter((e) => group(cc(e.slug)) === g).sort((a, b) => hash(a.slug) - hash(b.slug));
  const byC = new Map<string, typeof pool>();
  for (const e of pool) byC.set(cc(e.slug), [...(byC.get(cc(e.slug)) ?? []), e]);
  const picked: typeof pool = [];
  while (picked.length < 30 && [...byC.values()].some((v) => v.length)) for (const v of byC.values()) if (v.length && picked.length < 30) picked.push(v.shift()!);
  md += `## ${g}\n\n**${stats[g]?.eligible ?? 0}** eligible places; **${picked.length}** samples shown.\n\n`;
  if (!picked.length) md += "_No place in this group has 2 or more days of real content in the stored plans._\n\n";
  for (const { slug, rec, realDays } of picked) {
    md += `### ${rec.name} (${cc(slug).toUpperCase()}): ${realDays}-day itinerary\n\n`;
    const road = accessOf(slug) === "road";
    if (rec.airport) md += `- **Arrival:** ${rec.airportName ? `${rec.airportName} (${rec.airport})` : rec.airport}${road && rec.drive != null ? `, about ${Math.round(rec.drive / 60 * 10) / 10} h by car (stored route)` : road ? "" : " (nearest stored airport; access mode is not verified as road, so no drive time is shown)"}\n`;
    md += `- **Source of plan:** \`${rec.source}\`\n\n`;
    let n = 0;
    for (const d of rec.days) {
      const stops = realStops(d);
      if (!stops.length) continue;
      md += `**Day ${++n}: ${d.title ?? ""}**\n\n`;
      for (const s of stops) md += `- **${s.name}:** ${s.detail}\n`;
      md += "\n";
    }
  }
}
writeFileSync(join(HERE, "itinerary-samples.md"), md);
console.log(JSON.stringify(stats, null, 1));
