// planner-1 screenshots + checks: /national-park-trip-planner and /trip-guides at 375 and 1280 px from local dev
// servers (before = main worktree, after = this branch). Measures CLS (layout-shift entries without recent input),
// h1 count, duplicate h2 texts, park links, closed <details>, broken images.
// usage: node shots.cjs <baseUrl> <label> <outDir>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , base, label, outDir] = process.argv;
const PAGES = [['planner', '/national-park-trip-planner'], ['trip-guides', '/trip-guides']];
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  const results = [];
  for (const vp of [{ width: 375, height: 812 }, { width: 1280, height: 900 }]) {
    for (const [id, url] of PAGES) {
      const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
      await ctx.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      const p = await ctx.newPage();
      await p.goto(base + url, { waitUntil: 'networkidle', timeout: 180000 });
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += vp.height) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(150); }
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(1500);
      const m = await p.evaluate(() => {
        const h2 = [...document.querySelectorAll('main h2')].map((e) => e.textContent.trim());
        const imgs = [...document.querySelectorAll('main img')];
        return {
          cls: Math.round(window.__cls * 1000) / 1000,
          h1: document.querySelectorAll('h1').length,
          dupH2: h2.filter((t, i) => h2.indexOf(t) !== i),
          parkLinks: document.querySelectorAll('#planner-parks a[href^="/destinations/"]').length,
          detailsClosed: [...document.querySelectorAll('details[id^="parks-"]')].filter((d) => !d.open).length,
          details: document.querySelectorAll('details[id^="parks-"]').length,
          featured: document.querySelectorAll('[data-featured]').length,
          brokenImages: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src),
          images: imgs.length,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      results.push({ label, page: id, width: vp.width, ...m });
      await p.screenshot({ path: path.join(outDir, `${id}-${vp.width}-${label}-fold.png`) });
      await p.screenshot({ path: path.join(outDir, `${id}-${vp.width}-${label}-full.jpg`), type: 'jpeg', quality: 55, fullPage: true });
      if (id === 'planner' && label === 'after') {
        // picker: July + RV, then an empty state (New Zealand + January)
        const sel = await p.$$('form[aria-label="Quick picker"] select');
        await sel[0].selectOption('6'); await sel[1].selectOption('rv');
        await p.waitForTimeout(300);
        const jul = await p.$eval('[data-match-count]', (e) => e.getAttribute('data-match-count'));
        await p.locator('form[aria-label="Quick picker"]').screenshot({ path: path.join(outDir, `picker-${vp.width}-july-rv.png`) });
        await sel[1].selectOption('any'); await sel[0].selectOption('0'); await sel[2].selectOption('nz');
        await p.waitForTimeout(300);
        const empty = await p.$('[data-empty-state]');
        results[results.length - 1].picker = { julyRv: Number(jul), emptyStateShown: !!empty };
        // country chip opens its <details>
        await p.click('nav[aria-label="Countries"] a[href="#parks-au"]');
        await p.waitForTimeout(800);
        results[results.length - 1].chipOpensAu = await p.$eval('#parks-au', (d) => d.open);
      }
      await ctx.close();
    }
  }
  await b.close();
  fs.writeFileSync(path.join(outDir, `checks-${label}.json`), JSON.stringify(results, null, 1));
  console.log(JSON.stringify(results));
})();
