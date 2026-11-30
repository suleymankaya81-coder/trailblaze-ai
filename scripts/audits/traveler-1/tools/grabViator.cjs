const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const out = {};
  for (const slug of process.argv.slice(3)) {
    const p = await b.newPage(); let body = null;
    p.on('response', async (r) => { if (r.url().includes('_serverFn') && r.request().method() === 'GET') { try { const t = await r.text(); if (t.includes('items')) body = t; } catch {} } });
    await p.goto(`https://wildparkroutes.com/experiences/place/${slug}`, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2000);
    out[slug] = body; console.log(slug, body ? body.length : 'none', body ? body.slice(0, 200) : '');
    await p.close(); }
  fs.writeFileSync(process.argv[2], JSON.stringify(out)); await b.close(); })();
