// Build report: park-facts files whose oldest fact is older than 180 days (same rule as src/lib/data/parkFacts.ts).
// Runs before `vite build`; it only prints, it never fails the build.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const DIR = join(process.cwd(), "src/data/park-facts");
const STALE_AFTER_DAYS = 180;
const dates = (v, out = []) => {
  if (Array.isArray(v)) v.forEach((x) => dates(x, out));
  else if (v && typeof v === "object") {
    if ("value" in v && typeof v.retrieved_on === "string") out.push(v.retrieved_on);
    else for (const [k, x] of Object.entries(v)) if (k !== "sources") dates(x, out);
  }
  return out;
};
try {
  const stale = [];
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json"));
  for (const f of files) {
    const oldest = dates(JSON.parse(readFileSync(join(DIR, f), "utf8"))).sort()[0];
    if (oldest && (Date.now() - Date.parse(oldest)) / 86_400_000 > STALE_AFTER_DAYS) stale.push(`${f.replace(/\.json$/, "")} (checked ${oldest})`);
  }
  console.log(`[park-facts] ${files.length} parks; stale (> ${STALE_AFTER_DAYS} days): ${stale.length ? stale.join(", ") : "none"}`);
  if (stale.length) console.log("[park-facts] refresh: python3 scripts/park-facts/fetch.py --refresh && python3 scripts/park-facts/extract.py");
} catch (e) {
  console.log(`[park-facts] report skipped: ${e.message}`);
}
