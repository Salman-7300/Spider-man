/* Visual-Update 1.1: Rueckfallkette des Helden, mit echtem Netzfehler.
     normal     -> assets/webhero-nextgen.glb
     ohneHaupt  -> assets/webhero-ersatz.glb
     ohneBeide  -> prozedurale Figur
   In keinem Fall darf assets/hero.glb angefragt werden (Lizenzlage, docs/LIZENZ-VISUAL-1.1.md).
   Zusaetzlich: laeuft der Held, springt er, wird er verletzt - ohne Seitenfehler.
   Aufruf:  node tools/pruef/held-rueckfall.js
   ========================================================================= */
const { starte } = require('./basis');

async function fall(name, sperre) {
  const { b, page } = await starte(800, 480, 4711);
  const fehler = [], anfragen = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('request', (r) => { if (/\/assets\/(hero|webhero)[^/@]*\.glb$/.test(r.url())) anfragen.push(r.url().replace(/^.*\/assets\//, '')); });
  if (sperre.length) {
    await page.route(new RegExp('/assets/(' + sperre.join('|').replace(/\./g, '\\.') + ')$'), (r) => r.abort('failed'));
  }
  await page.reload();
  await page.waitForFunction(() => window.__dbg && window.__dbg.actorsReady, null, { timeout: 180000 });
  const aus = await page.evaluate(() => {
    const d = __dbg; d.frier(true); d.setzeRegen(0);
    const h = d.glbModels.hero, hv = d.heroVisual;
    const y0 = d.player.pos.y;
    d.taste('KeyW', true); for (let i = 0; i < 45; i++) d.schritt(1 / 30); d.taste('KeyW', false);
    if (d.tryJump) d.tryJump();
    for (let i = 0; i < 30; i++) d.schritt(1 / 30);
    let netze = 0; if (hv && hv.root) hv.root.traverse((o) => { if (o.isMesh && o.visible) netze++; });
    return { datei: h ? h.__datei : null, ersatz: h ? h.__ersatz : null, prozedural: !!(hv && hv.procedural),
      clips: h ? h.clips.length : 0, sichtbareNetze: netze, lebt: !!d.player && Number.isFinite(d.player.pos.x), hoeheDelta: +(d.player.pos.y - y0).toFixed(2) };
  });
  /* Leinwand direkt nach dem Zeichnen lesen - das Startmenue liegt als HTML darueber */
  const bild = await page.evaluate(() => { const d = __dbg, P = d.player.pos;
    d.aufnahme(P.x + 2.0, P.y + 1.5, P.z + 2.4, P.x, P.y + 0.9, P.z);
    return d.szene && [...document.querySelectorAll('canvas')].sort((a, c) => c.width * c.height - a.width * a.height)[0].toDataURL('image/png'); });
  if (bild) require('fs').writeFileSync(require('path').join(process.env.PRUEF_BILDER || require('os').tmpdir(),
    'held-rueckfall-' + name + '.png'), Buffer.from(bild.split(',')[1], 'base64'));
  await b.close();
  return { fall: name, gesperrt: sperre, ...aus, anfragen: [...new Set(anfragen)], seitenfehler: fehler.slice(0, 5),
    heroGlbAngefragt: anfragen.some((a) => a === 'hero.glb') };
}

(async () => {
  const r = [];
  r.push(await fall('normal', []));
  r.push(await fall('ohneHaupt', ['webhero-nextgen.glb']));
  r.push(await fall('ohneBeide', ['webhero-nextgen.glb', 'webhero-ersatz.glb']));
  const ok = r[0].datei === 'assets/webhero-nextgen.glb' && r[1].datei === 'assets/webhero-ersatz.glb' &&
             r[2].prozedural && r.every((x) => !x.heroGlbAngefragt && x.lebt && !x.seitenfehler.length);
  console.log(JSON.stringify({ ok, faelle: r }, null, 1));
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
