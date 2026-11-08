'use strict';
/* Leistungsvergleich der Varianten (Visual-Update 1.1), aufbauend auf tools/pruef/stadt-leistung.js:
   dieselben 300 Kamerastellen (Strasse/Dach/Luft, je 4 Richtungen), derselbe Keim, dieselbe Zeichenregel
   (dreimal zeichnen, den letzten nehmen). Zusaetzlich je Stelle ein zweiter Durchgang mit ausgeblendeten
   Gegnern: die Differenz ist der Anteil der Gegner - unabhaengig davon, wie viele Gegner beim Einfrieren
   gerade unterwegs waren. Ausserdem: Zahl/Modelle der Gegner, Wagen, Passanten, Zeit bis zum Einfrieren.
   node leistung-varianten.cjs <worktree> <ausgabe.json> [seed=4711] */
const path = require('node:path');
const fs = require('node:fs');
const wt = path.resolve(process.argv[2]);
const ziel = process.argv[3];
const seed = +((process.argv.find((v) => v.startsWith('seed=')) || 'seed=4711').slice(5));
const { starte } = require(path.join(wt, 'tools/pruef/basis.js'));
(async () => {
  const t0 = Date.now();
  const { b, page } = await starte(1280, 720, seed, {});
  const tBereit = Date.now() - t0;
  const aus = await page.evaluate(() => {
    const d = __dbg;
    d.frier(true); d.setzeRegen(0);
    const g = d.glbModels;
    const modelle = {};
    for (const e of d.enemies) { const k = (e.typ && e.typ.art) + ':' + (e.visual && e.visual.modell); modelle[k] = (modelle[k] || 0) + 1; }
    const lage0 = { gegner: d.enemies.length, gegnerTot: d.enemies.filter((e) => e.dead).length, wagen: d.cars.length,
      wagenAktiv: d.cars.filter((c) => !c.aus).length, zivis: d.civilians.length, modelle,
      held: g.hero ? g.hero.__datei || 'assets/hero.glb' : null, enforcer: g.enforcer ? (g.enforcer.__datei || 'assets/enforcer.glb') : null,
      premium: d.premium ? d.premium() : null };
    const R = d.raster();
    const stuetz = (a0, a1, n) => { const o = []; for (let i = 0; i < n; i++) o.push(a0 + (a1 - a0) * (i + 0.5) / n); return o; };
    const xs = stuetz(R.x0, R.x1, 5), zs = stuetz(R.z0, R.z1, 5);
    const RICHTUNG = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const LAGEN = [{ name: 'strasse', y: 2.2, ziel: 2.0 }, { name: 'dach', y: 42, ziel: 30 }, { name: 'luft', y: 120, ziel: 20 }];
    const messe = (px, py, pz, zx, zy, zz) => { let r = null; for (let i = 0; i < 3; i++) { d.aufnahme(px, py, pz, zx, zy, zz); r = d.renderInfo(); } return r; };
    const roots = d.enemies.map((e) => e.visual && (e.visual.root || e.visual.group)).filter(Boolean);
    const sicht = roots.map((r) => r.visible);
    const proben = [];
    for (const lage of LAGEN) for (const x of xs) for (const z of zs) for (const [rx, rz] of RICHTUNG) {
      const a = messe(x, lage.y, z, x + rx * 60, lage.ziel, z + rz * 60);
      roots.forEach((r) => { r.visible = false; });
      const o = messe(x, lage.y, z, x + rx * 60, lage.ziel, z + rz * 60);
      roots.forEach((r, i) => { r.visible = sicht[i]; });
      proben.push({ lage: lage.name, calls: a.calls, dreiecke: a.dreiecke, callsOhneGegner: o.calls, dreieckeOhneGegner: o.dreiecke });
    }
    const sp = d.renderInfo();
    const mem = performance.memory ? { jsHeapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) } : null;
    return { lage0, proben, speicher: { texturen: sp.texturen, geometrien: sp.geometrien, programme: sp.programme }, mem };
  });
  await b.close();
  const med = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const st = (p) => ({ calls: med(p.map((q) => q.calls)), callsOhneGegner: med(p.map((q) => q.callsOhneGegner)),
    gegnerAnteil: med(p.map((q) => q.calls - q.callsOhneGegner)), gegnerAnteilMax: Math.max(...p.map((q) => q.calls - q.callsOhneGegner)),
    dreiecke: med(p.map((q) => q.dreiecke)), dreieckeOhneGegner: med(p.map((q) => q.dreieckeOhneGegner)) });
  const rep = { worktree: wt, seed, tBereitMs: tBereit, ...aus, gesamt: st(aus.proben), proLage: {} };
  for (const l of ['strasse', 'dach', 'luft']) rep.proLage[l] = st(aus.proben.filter((q) => q.lage === l));
  delete rep.proben;
  rep.probenRoh = aus.proben;
  fs.writeFileSync(ziel, JSON.stringify(rep, null, 1));
  console.log(JSON.stringify({ tBereitMs: tBereit, lage0: aus.lage0, gesamt: rep.gesamt, luft: rep.proLage.luft, strasse: rep.proLage.strasse, mem: aus.mem }));
})().catch((e) => { console.error(e); process.exit(1); });
