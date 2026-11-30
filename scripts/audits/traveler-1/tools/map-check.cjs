// Bundles the harness and drives the three map states in Chromium with tile hosts intercepted (no network needed).
// usage: node map-check.cjs <repoRoot> <outDir>
const path = require("path"); const fs = require("fs");
const [, , root, out] = process.argv;
const esbuild = require(path.join(root, "node_modules/esbuild"));
const { chromium } = require("playwright");
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const worker = require.resolve("maplibre-gl/dist/maplibre-gl-worker.mjs", { paths: [root] });
  await esbuild.build({
    entryPoints: [path.join(__dirname, "map-harness.tsx")], bundle: true, outfile: path.join(out, "harness.js"), format: "esm", jsx: "automatic",
    tsconfig: path.join(root, "tsconfig.json"), loader: { ".css": "css" }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
    plugins: [{ name: "stubs", setup(b) {
      b.onResolve({ filter: /^@\/lib\/i18n$/ }, () => ({ path: path.join(__dirname, "i18n-stub.ts") }));
      b.onResolve({ filter: /maplibre-gl-worker\.mjs\?url$/ }, () => ({ path: "worker-url", namespace: "wurl" }));
      b.onLoad({ filter: /.*/, namespace: "wurl" }, () => ({ contents: 'export default "/worker.mjs"', loader: "js" }));
    } }],
  });
  const files = { "/harness.js": [path.join(out, "harness.js"), "text/javascript"], "/harness.css": [path.join(out, "harness.css"), "text/css"], "/worker.mjs": [worker, "text/javascript"] };
  const tile = fs.readFileSync(path.join(root, "public/favicon.png"));
  const style = { version: 8, sources: { omt: { type: "raster", tiles: ["https://tiles.openfreemap.org/tiles/{z}/{x}/{y}.png"], tileSize: 256 } }, layers: [{ id: "omt", type: "raster", source: "omt" }] };
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const results = {};
  for (const mode of ["tiles-ok", "tiles-fail", "nocoords"]) {
    const p = await b.newPage({ viewport: { width: 900, height: 500 } });
    const logs = []; p.on("console", (m) => logs.push(m.text()));
    await p.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (u.host === "harness.local") {
        if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: '<!doctype html><link rel=stylesheet href="/harness.css"><div id=root></div><script type=module src="/harness.js"></script>' });
        const f = files[u.pathname]; return f && fs.existsSync(f[0]) ? r.fulfill({ body: fs.readFileSync(f[0]), contentType: f[1] }) : r.fulfill({ status: 404, body: "" });
      }
      if (mode === "tiles-ok" && u.host === "tiles.openfreemap.org") return u.pathname.startsWith("/styles/") ? r.fulfill({ contentType: "application/json", body: JSON.stringify(style) }) : r.fulfill({ contentType: "image/png", body: tile });
      return r.abort();
    });
    const t0 = Date.now();
    await p.goto(`http://harness.local/?mode=${mode === "nocoords" ? "nocoords" : "loop"}`);
    let status = "";
    for (let i = 0; i < 60; i++) { status = await p.evaluate(() => document.querySelector("[data-map-status]")?.getAttribute("data-map-status") ?? ""); if (["ready", "schematic", "error"].includes(status)) break; await p.waitForTimeout(500); }
    const ms = Date.now() - t0;
    const shot = path.join(out, `map-${mode}.png`); await p.screenshot({ path: shot });
    const ui = await p.evaluate(() => ({ svg: !!document.querySelector("[data-map-schematic] svg"), buttons: [...document.querySelectorAll("button, a")].map((x) => x.textContent?.trim()).filter(Boolean) }));
    results[mode] = { status, ms, ...ui, mapErrors: logs.filter((l) => l.includes("[map_error]")).length };
    await p.close();
  }
  fs.writeFileSync(path.join(out, "map-check.json"), JSON.stringify(results, null, 1));
  console.log(JSON.stringify(results));
  await b.close();
})();
