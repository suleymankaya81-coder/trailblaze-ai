// Client JS gzip totals and the facts-leak check for a build's .output/public/assets.
// usage: node scripts/park-facts/js-size.mjs <publicAssetsDir>
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
const dir = process.argv[2] ?? ".output/public/assets";
const files = readdirSync(dir).filter((f) => f.endsWith(".js"));
let total = 0, index = 0;
const leaks = [];
// strings that only exist in src/data/park-facts/*.json
const MARKERS = ["released six months in advance on the first of each month", "Additional timed entry reservations will be released", "No campsites in Yosemite have hook-ups", "\"retrieved_on\"", "\"extraction\""];
for (const f of files) {
  const buf = readFileSync(join(dir, f));
  const gz = gzipSync(buf, { level: 9 }).length;
  total += gz;
  if (/^index-[^.]+\.js$/.test(f)) index += gz;
  const s = buf.toString("utf8");
  for (const m of MARKERS) if (s.includes(m)) leaks.push(`${f}: ${m}`);
}
console.log(JSON.stringify({ files: files.length, totalGzip: total, indexGzip: index, leaks }, null, 1));
