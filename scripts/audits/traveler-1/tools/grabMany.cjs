// Captures the leaf route's loader data for a list of public URLs (read-only GET) as test fixtures.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [, , listFile, outDir] = process.argv;
  const list = JSON.parse(fs.readFileSync(listFile, 'utf8'));
  const b = await chromium.launch();
  for (const [id, path] of list) {
    const p = await b.newPage();
    const res = await p.goto('https://wildparkroutes.com' + path, { waitUntil: 'networkidle', timeout: 90000 }).catch((e) => null);
    const data = await p.evaluate(() => { const r = window.__TSR_ROUTER__; if (!r) return null; const ms = r.state.matches; const leaf = ms[ms.length - 1]; return { routeId: leaf.routeId, params: leaf.params, loaderData: leaf.loaderData ?? null, finalPath: location.pathname }; }).catch(() => null);
    console.log(id, res && res.status(), data && data.routeId, data && data.finalPath, data && JSON.stringify(data.loaderData ?? {}).length);
    if (data) fs.writeFileSync(`${outDir}/${id}.json`, JSON.stringify({ capturedFrom: `live public page loader data, 2026-11-30 (read-only GET) ${path}`, path, ...data }));
    await p.close();
  }
  await b.close();
})();
