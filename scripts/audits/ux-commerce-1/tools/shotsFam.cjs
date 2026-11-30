// Screenshots of the rendered sample pages (server markup from captured live loader data + that build's CSS).
// usage: node shots.cjs <htmlDir> <publicDir> <outDir> <label>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , htmlDir, publicDir, outDir, label, repoDir] = process.argv;
const PAGES = fs.readdirSync(htmlDir).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
const FULL = new Set(['fly-drive-en', 'no-res-ferry-en', 'rv-camping-en', 'loop-en', 'corridor-en', 'guide-itinerary-en', 'besttime-country-en', 'hub-country-en', 'az-nores-en', 'no-res-ferry-de', 'hub-country-fr']);
const css = fs.readdirSync(path.join(publicDir, 'assets')).filter((f) => /^styles-.*\.css$/.test(f))[0];
const FONT = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Caveat:wght@600&family=Inter:wght@400;500;600&display=swap';
const doc = (body, lang) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${FONT}"><link rel="stylesheet" href="/assets/${css}"></head><body>${body}</body></html>`;
const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const metrics = [];
  for (const vp of [{ width: 1440, height: 900, dsf: 1 }, { width: 390, height: 844, dsf: 2 }]) {
    for (const id of PAGES) {
      const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dsf, isMobile: vp.width < 500, hasTouch: vp.width < 500 });
      const p = await ctx.newPage();
      await p.route('**/*', async (route) => {
        const u = new URL(route.request().url());
        if (u.host !== 'ux.local') return route.continue();
        if (u.pathname === '/page') return route.fulfill({ contentType: 'text/html', body: doc(fs.readFileSync(path.join(htmlDir, `${id}.html`), 'utf8'), id.split('-').pop()) });
        // Provider frames need the live database: leave them empty so the loading state is what is shown.
        if (u.pathname.startsWith('/experiences/')) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' });
        if (u.pathname.startsWith('/__l5e/')) { try { const r = await route.fetch({ url: `https://wildparkroutes.com${u.pathname}${u.search}` }); return route.fulfill({ response: r }); } catch { return route.abort(); } }
        const f = u.pathname.startsWith('/src/') && repoDir ? path.join(repoDir, decodeURIComponent(u.pathname)) : path.join(publicDir, decodeURIComponent(u.pathname));
        if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f).toLowerCase()] ?? 'application/octet-stream' });
        return route.fulfill({ status: 404, body: '' });
      });
      await p.goto('http://ux.local/page', { waitUntil: 'load', timeout: 120000 });
      // Load lazy images, then return to the top.
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += vp.height) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(120); }
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(800);
      const m = await p.evaluate(() => {
        const box = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { h: Math.round(r.height), top: Math.round(r.top + window.scrollY) }; };
        const top = document.querySelector('iframe[src*="?limit=1"]'); const list = document.querySelector('iframe[src*="/experiences/place/"]:not([src*="limit=1"])');
        const vit = document.querySelector('#trip-vehicles'); const cards = vit ? [...vit.children].map((c) => Math.round(c.getBoundingClientRect().height)) : [];
        return { topFrameBox: top ? Math.round(top.parentElement.getBoundingClientRect().height) : null, topFrame: top ? Math.round(top.getBoundingClientRect().height) : null,
          listFrameBox: list ? Math.round(list.parentElement.getBoundingClientRect().height) : null, listFrame: list ? Math.round(list.getBoundingClientRect().height) : null,
          vitrinCards: cards, answer: box('#answer'), pageHeight: document.documentElement.scrollHeight,
          bottomBar: (() => { const n = document.querySelector('.booking-path-bar'); if (!n) return null; const s = getComputedStyle(n); const r = n.getBoundingClientRect(); return { display: s.display, h: Math.round(r.height), minTap: Math.min(...[...n.querySelectorAll('a')].map((a) => Math.round(a.getBoundingClientRect().height))) }; })() };
      });
      metrics.push({ label, id, vp: vp.width, ...m });
      const base = path.join(outDir, `${id}-${vp.width}-${label}`);
      await p.screenshot({ path: `${base}-fold.jpg`, type: 'jpeg', quality: 70 });
      if (FULL.has(id)) await p.screenshot({ path: `${base}-full.jpg`, type: 'jpeg', quality: 50, fullPage: true, scale: 'css' });
      await ctx.close();
    }
  }
  fs.writeFileSync(path.join(outDir, `metrics-${label}.json`), JSON.stringify(metrics, null, 1));
  console.log(JSON.stringify(metrics.map((x) => [x.id, x.vp, x.topFrameBox, x.listFrameBox, x.vitrinCards.join('/'), x.bottomBar && x.bottomBar.display])));
  await b.close();
})();
