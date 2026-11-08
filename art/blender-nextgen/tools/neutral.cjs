const { starte } = require(process.cwd() + '/tools/pruef/basis.js');
async function lauf(aus) {
  const { b, page } = await starte(900, 540, 4711, { autos: 60 });
  await page.reload();
  await page.waitForFunction(() => window.__dbg && window.__dbg.actorsReady, null, { timeout: 180000 });
  await page.waitForFunction(() => window.__dbg.premium().status === 'LOD0+LOD1', null, { timeout: 60000 });
  const r = await page.evaluate((aus) => { const d = __dbg; d.frier(true); d.setzeRegen(0); d.premiumAus(aus); d.zufallKeim(4711);
    const t0 = { gegner: d.enemies.map((e) => [e.state, +(e.sichtCd || 0).toFixed(4), +e.pos.x.toFixed(3)]), zivis: d.civilians.length };
    let belegt = 0;
    for (let i = 0; i < 1200; i++) { d.schritt(1 / 30); belegt = Math.max(belegt, d.premium().belegt); }
    return { t0, belegt, lage: d.cars.map((c) => [+c.mesh.position.x.toFixed(3), +c.mesh.position.z.toFixed(3)]), rnd: Math.random() }; }, aus);
  await b.close(); return r;
}
(async () => { const an = await lauf(false), aus = await lauf(true);
  let m = 0; an.lage.forEach((p, i) => { m = Math.max(m, Math.hypot(p[0] - aus.lage[i][0], p[1] - aus.lage[i][1])); });
  console.log(JSON.stringify({ belegtAn: an.belegt, belegtAus: aus.belegt, maxLageabweichung: +m.toFixed(4), rndGleich: an.rnd === aus.rnd,
    gegnerT0Gleich: JSON.stringify(an.t0) === JSON.stringify(aus.t0) }));
})();
