// Measures layout shift and Viator frame heights on a page (live or local).
const { chromium } = require('playwright');
(async () => {
  const [,, base, outFile] = process.argv;
  const pages = ["/destinations/au/queensland/dularcha-national-park-qld", "/destinations/ca/nova-scotia/bay-of-fundy", "/destinations/it/campania/capri-and-the-blue-grotto"];
  const b = await chromium.launch();
  const res = [];
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) for (const path of pages) {
    const ctx = await b.newContext({ viewport: vp, isMobile: vp.width < 500 });
    const p = await ctx.newPage();
    await p.addInitScript(() => { window.__cls = 0; window.__shifts = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push(e.value); } }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(base + path, { waitUntil: 'load', timeout: 90000 }).catch(() => {});
    const frameH = [];
    for (let t = 0; t < 12; t++) { frameH.push(await p.evaluate(() => [...document.querySelectorAll('iframe[src*="/experiences/place/"]')].map(f => `${new URL(f.src).search || 'full'}:${Math.round(f.getBoundingClientRect().height)}`).join(' '))); await p.waitForTimeout(500); }
    // Scroll through the page so lazy frames load, then back to top.
    for (let y = 0; y < 12000; y += 700) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(150); }
    await p.waitForTimeout(3000);
    const final = await p.evaluate(() => ({ cls: window.__cls, shifts: window.__shifts.length, frames: [...document.querySelectorAll('iframe[src*="/experiences/place/"]')].map(f => `${new URL(f.src).search || 'full'}:${Math.round(f.getBoundingClientRect().height)}`) }));
    res.push({ vp: vp.width, path, frameTimeline: [frameH[0], frameH[3], frameH[11]], ...final });
    await ctx.close();
  }
  require('fs').writeFileSync(outFile, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
  await b.close();
})();
