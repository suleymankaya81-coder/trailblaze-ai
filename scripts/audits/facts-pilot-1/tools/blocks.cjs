// Element screenshots of the park-facts blocks ([data-park-facts], [data-facts-line]) in the rendered pages,
// plus a horizontal-overflow check at each width.
// usage: node blocks.cjs <htmlDir> <publicDir> <outDir>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , htmlDir, publicDir, outDir] = process.argv;
const css = fs.readdirSync(path.join(publicDir, 'assets')).find((f) => /^styles-.*\.css$/.test(f));
const page = (f) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/assets/${css}"></head><body>${fs.readFileSync(path.join(htmlDir, f), 'utf8')}</body></html>`;
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch();
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    for (const f of fs.readdirSync(htmlDir).filter((x) => x.endsWith('.html'))) {
      const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url());
        if (u.host !== 'ux.local') return r.abort();
        if (u.pathname === '/page') return r.fulfill({ contentType: 'text/html', body: page(f) });
        const file = path.join(publicDir, u.pathname);
        return fs.existsSync(file) ? r.fulfill({ body: fs.readFileSync(file), contentType: 'text/css' }) : r.fulfill({ status: 404, body: '' });
      });
      await p.goto('http://ux.local/page');
      const els = await p.$$('[data-park-facts], [data-facts-line]');
      let i = 0;
      for (const e of els) {
        const nested = await e.evaluate((n) => !!(n.parentElement && n.parentElement.closest('[data-park-facts],[data-facts-line]')));
        if (nested) continue;
        await e.scrollIntoViewIfNeeded();
        i += 1;
        await e.screenshot({ path: path.join(outDir, `${f.replace('.html', '')}-block${i}-${vp.width}.png`) });
      }
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      console.log(f, vp.width, 'blocks', i, 'overflow', over);
      await ctx.close();
    }
  }
  await b.close();
})();
