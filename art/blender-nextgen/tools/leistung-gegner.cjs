'use strict';
/* Kontrollierter Gegner-Vergleich (Visual-Update 1.1): in jeder Variante GENAU dieselbe Szene -
   4 Brecher (in den Enforcer-Varianten: Enforcer-Modell) + 4 Schlaeger, in einem 4x2-Raster vor dem
   Spieler, feste Kamera, Regen aus. Gemessen: Zeichenaufrufe/Dreiecke mit und ohne die 8 Gegner,
   CPU-Zeit fuer zeichne() (Median ueber 60 Bilder, nach 20 Aufwaermbildern) mit und ohne Gegner,
   CPU-Zeit fuer 60 Simulationsschritte (Animation/Skinning der Gegner laeuft mit), JS-Heap.
   Die Stadt ist in allen Varianten dieselbe (gleicher Keim); unterschiedlich duerfen nur die Gegnermodelle sein.
   node leistung-gegner.cjs <worktree> <out.json> */
const path = require('node:path'), fs = require('node:fs');
const wt = path.resolve(process.argv[2]), ziel = process.argv[3];
const { starte } = require(path.join(wt, 'tools/pruef/basis.js'));
(async () => {
  const { b, page } = await starte(1280, 720, 4711, {});
  const aus = await page.evaluate(() => {
    const d = __dbg; d.frier(true); d.setzeRegen(0);
    /* vorhandene Gegner weg */
    for (const e of d.enemies) if (e.visual && e.visual.root) { e.visual.root.visible = false; if (e.visual.root.parent) e.visual.root.parent.remove(e.visual.root); }
    d.enemies.length = 0;
    const P = d.player.pos, px = P.x, pz = P.z;
    /* genug Gegner erzeugen, bis je 4 Brecher und 4 Schlaeger da sind (Zufall entscheidet die Art) */
    const brecher = [], schlaeger = [];
    for (let k = 0; k < 60 && (brecher.length < 4 || schlaeger.length < 4); k++) {
      const vor = d.enemies.length;
      d.spawnGang(px + 400, pz + 400, 4, 'test');
      for (const e of d.enemies.slice(vor)) {
        const a = e.typ && e.typ.art;
        if (a === 'brecher' && brecher.length < 4) brecher.push(e);
        else if (a === 'schlaeger' && schlaeger.length < 4) schlaeger.push(e);
      }
    }
    const behalten = new Set([...brecher, ...schlaeger]);
    for (const e of d.enemies) if (!behalten.has(e) && e.visual && e.visual.root && e.visual.root.parent) e.visual.root.parent.remove(e.visual.root);
    d.enemies.length = 0; for (const e of behalten) d.enemies.push(e);
    /* Raster vor dem Spieler (Blick nach +z) */
    [...brecher, ...schlaeger].forEach((e, i) => {
      const x = px - 3 + (i % 4) * 2, z = pz + 7 + Math.floor(i / 4) * 2.5;
      e.pos.set(x, P.y, z); if (e.visual.root) { e.visual.root.position.set(x, P.y, z); e.visual.root.rotation.y = Math.PI; }
      e.aggro = false;
    });
    const roots = d.enemies.map((e) => e.visual.root);
    const kam = [px, P.y + 2.2, pz - 3, px, P.y + 1.0, pz + 9];
    const bild = () => { d.aufnahme(...kam); return d.renderInfo(); };
    const zeit = (n) => { const t = []; for (let i = 0; i < n; i++) { const t0 = performance.now(); d.aufnahme(...kam); t.push(performance.now() - t0); } t.sort((a, c) => a - c); return +t[t.length >> 1].toFixed(2); };
    for (let i = 0; i < 20; i++) bild();
    const mit = bild(); const tMit = zeit(60);
    roots.forEach((r) => { r.visible = false; });
    for (let i = 0; i < 5; i++) bild();
    const ohne = bild(); const tOhne = zeit(60);
    roots.forEach((r) => { r.visible = true; });
    /* Simulation mit Animation: 60 Schritte */
    const s0 = performance.now(); for (let i = 0; i < 60; i++) d.schritt(1 / 60); const tSchritt = +((performance.now() - s0) / 60).toFixed(2);
    const modelle = {}; for (const e of d.enemies) { const k = e.typ.art + ':' + (e.visual && e.visual.modell); modelle[k] = (modelle[k] || 0) + 1; }
    let netze = 0; for (const r of roots) r.traverse((o) => { if (o.isMesh && o.visible) netze++; });
    return { modelle, gegner: d.enemies.length, sichtbareNetze: netze,
      mit: { calls: mit.calls, dreiecke: mit.dreiecke }, ohne: { calls: ohne.calls, dreiecke: ohne.dreiecke },
      gegnerCalls: mit.calls - ohne.calls, gegnerDreiecke: mit.dreiecke - ohne.dreiecke,
      zeichneMsMit: tMit, zeichneMsOhne: tOhne, schrittMs: tSchritt,
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      enforcerDatei: d.glbModels.enforcer ? d.glbModels.enforcer.__datei || 'assets/enforcer.glb' : null };
  });
  await b.close();
  fs.writeFileSync(ziel, JSON.stringify(aus, null, 1));
  console.log(JSON.stringify(aus));
})().catch((e) => { console.error(e); process.exit(1); });
