// Writes the "thin" lists (coverage < LOCALE_MIN_COVERAGE) from the repo's stored translations into
// src/data/translated-places.json (thin + thinSource). Run after translation_coverage.ts.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LOCALE_MIN_COVERAGE } from "../../../src/lib/seo/localeGate";
const HERE = new URL(".", import.meta.url).pathname, ROOT = join(HERE, "../../..");
const rows = JSON.parse(readFileSync(join(HERE, "translation_coverage_all.json"), "utf8")) as { locale: "de" | "fr"; slug: string; coverage: number }[];
const p = join(ROOT, "src/data/translated-places.json");
const data = JSON.parse(readFileSync(p, "utf8"));
data.thin = { de: rows.filter((r) => r.locale === "de" && r.coverage < LOCALE_MIN_COVERAGE).map((r) => r.slug).sort(), fr: rows.filter((r) => r.locale === "fr" && r.coverage < LOCALE_MIN_COVERAGE).map((r) => r.slug).sort() };
data.thinSource = `repo translations (sample.json + dach/german-page-cache) measured ${new Date().toISOString().slice(0, 10)}; ${rows.length} pages`;
writeFileSync(p, JSON.stringify(data) + "\n");
console.log({ de: data.thin.de.length, fr: data.thin.fr.length });
