const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const url = process.argv[2];
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }).catch(e => console.error('nav', e.message));
  const data = await p.evaluate(() => {
    const r = window.__TSR_ROUTER__;
    if (!r) return { err: 'no router', keys: Object.keys(window).filter(k => k.includes('TSR')) };
    const ms = r.state.matches.map(m => ({ id: m.routeId, data: m.loaderData }));
    return ms;
  });
  require('fs').writeFileSync(process.argv[3], JSON.stringify(data));
  console.log(JSON.stringify(data).slice(0, 300));
  await b.close();
})();
