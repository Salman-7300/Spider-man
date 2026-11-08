const { starte } = require(process.cwd() + '/tools/pruef/basis.js');
async function lauf(block) {
  const { b, page } = await starte(900, 540, 4711, { autos: 60 });
  if (block) await page.route(/premium-sedan(-lod1)?\.glb$/, (r) => r.abort('failed'));
  await page.reload();
  await page.waitForFunction(() => window.__dbg && window.__dbg.actorsReady, null, { timeout: 180000 });
  await page.waitForFunction(() => window.__dbg.premium().status !== 'nicht geladen', null, { timeout: 60000 });
  const r = await page.evaluate(() => { const d = __dbg; d.frier(true); d.setzeRegen(0); d.zufallKeim(4711);
    const orig = Math.random, zaehl = [{}, {}, {}];
    let schritt = 0;
    Math.random = function () { const st = (new Error().stack || '').split('\n').slice(2, 4).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, '')).join(' < ');
      zaehl[schritt][st] = (zaehl[schritt][st] || 0) + 1; return orig.call(this); };
    for (schritt = 0; schritt < 3; schritt++) d.schritt(1 / 30);
    schritt = 0; Math.random = orig; return zaehl; });
  await b.close(); return r;
}
(async () => { const a = await lauf(false), o = await lauf(true);
  for (let s = 0; s < 3; s++) { const keys = new Set([...Object.keys(a[s]), ...Object.keys(o[s])]);
    for (const k of keys) if ((a[s][k] || 0) !== (o[s][k] || 0)) console.log('schritt', s, 'mit', a[s][k] || 0, 'ohne', o[s][k] || 0, k); }
})();
