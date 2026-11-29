// Distribution of translation coverage for the stored German/French place translations held in the repo.
// Run: npx tsx scripts/audits/seo-structure-3/translation_coverage.ts
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { translationCoverage } from "../../../src/lib/i18n/translationCoverage";

const HERE = new URL(".", import.meta.url).pathname, ROOT = join(HERE, "../../..");
const CP = join(ROOT, "scripts/content-pipeline");
const read = (p: string) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; } };
const en = new Map<string, { tagline?: string; plan?: unknown }>();
const dirs = readdirSync(CP).map((d) => join(CP, d, "completion")).filter(existsSync).concat([join(CP, "fr-pt-gr-completion"), join(CP, "combined-content")]);
for (const d of dirs) for (const f of readdirSync(d)) if (f.endsWith(".json")) {
  const j = read(join(d, f)); if (!j?.bundle) continue;
  const slug = j.slug ?? f.slice(0, -5);
  const multi = j.method === "multiday-verbatim-quotes";
  if (en.has(slug) && !multi) continue;
  en.set(slug, { tagline: j.bundle.summary?.tagline ?? j.payload?.tagline, plan: j.bundle.travel?.plan });
}
const rows: { locale: string; slug: string; coverage: number }[] = [];
const sample = read(join(ROOT, "scripts/audits/translations-2026-11/sample.json")).rows as { locale: string; slug: string; fields: object }[];
const seen = new Set<string>();
for (const t of sample) { const e = en.get(t.slug); if (e) { rows.push({ locale: t.locale, slug: t.slug, coverage: translationCoverage(e as never, t.fields) }); seen.add(`${t.locale}:${t.slug}`); } }
const cache = join(CP, "dach/german-page-cache");
for (const f of readdirSync(cache)) if (f.endsWith(".json")) {
  const slug = f.slice(0, -5), e = en.get(slug);
  if (!e || seen.has(`de:${slug}`)) continue;
  rows.push({ locale: "de", slug, coverage: translationCoverage(e as never, read(join(cache, f))) });
}
const q = (xs: number[], p: number) => xs.length ? [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * p)] : null;
const out: Record<string, unknown> = {};
for (const l of ["de", "fr"]) {
  const xs = rows.filter((r) => r.locale === l).map((r) => r.coverage);
  out[l] = { pages: xs.length, p10: q(xs, 0.1), p25: q(xs, 0.25), median: q(xs, 0.5), below: Object.fromEntries([0.5, 0.6, 0.7, 0.8].map((t) => [t, xs.filter((x) => x < t).length])) };
}
writeFileSync(join(HERE, "translation_coverage_all.json"), JSON.stringify(rows));
writeFileSync(join(HERE, "translation_coverage.json"), JSON.stringify({ summary: out, lowest: rows.sort((a, b) => a.coverage - b.coverage).slice(0, 30) }, null, 1));
console.log(JSON.stringify(out, null, 1));
