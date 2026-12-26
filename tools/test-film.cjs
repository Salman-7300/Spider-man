'use strict';
/* Drehbuecher (film.js): Jede Haltung, Aufnahme und jedes Ereignis muss es geben,
   Zeiten muessen steigen, die Kamera muss lueckenlos laufen. Ein Tippfehler im
   Drehbuch faellt sonst erst auf, wenn jemand den Bosskampf erreicht. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const W = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const THREE = require('three'), quelle = lies('film.js'), boss = lies('bossfilm.js');
function laden() { const w = { window: {} }; w.Math = Math; vm.runInNewContext(boss, w); vm.runInNewContext(quelle, w); return w.window.CITY_FILM(THREE, { player: { pos: new THREE.Vector3() }, enemies: [], SFX: {} }); }
const S = laden(), ereignisse = new Set([...(quelle.slice(quelle.indexOf('const WIRKT = {')) + boss.slice(boss.indexOf('return function (B) {'))).matchAll(/(?:^|[ ,{])([a-zA-Z0-9]+)\((?:F(?:, \w+)?)?\) \{/g)].map((m) => m[1]));
const FAELLE = [];
for (const art of Object.keys(S.BUCH)) for (const held of ['haupt', 'kobalt']) for (const waffe of [true, false]) FAELLE.push([art + ' · ' + held + ' · ' + (waffe ? 'Speer' : 'Bogen'), S.BUCH[art]({ heldId: held, stil: { waffe }, bg: 1.38 })]);
test('Alle Szenen sind da', () => { for (const n of ['auftritt', 'auftrittSchatten', 'auftrittEng', 'ankunft', 'ankunftEng', 'ankunftOrkan', 'ankunftSehne', 'ankunftBasalt', 'finale', 'finaleSehne', 'finaleBasalt']) assert.ok(S.BUCH[n], n); });
for (const [name, B] of FAELLE) test('Drehbuch ' + name, () => {
  for (const wer of ['held', 'boss', 'helfer']) {
    const L = B[wer]; if (!L) continue; let t = -1;
    for (const [zeit, n, w] of L) {
      assert.ok(zeit >= t, `${wer}: Zeit ${zeit} nach ${t}`); t = zeit;
      if (n[0] === '@') assert.ok(fs.existsSync(path.join(W, 'assets', 'hero@' + n.slice(1) + '.glb')), 'Aufnahme fehlt: ' + n); else assert.ok(S.HALTUNG[n], 'Haltung fehlt: ' + n);
      if (w && w.o) assert.ok(w.o.length === 3 && w.o.every(Number.isFinite), 'Ort: ' + JSON.stringify(w.o));
    }
    assert.ok(Math.abs(t - B.dauer) < .02, `${wer} endet bei ${t}, Szene bei ${B.dauer}`);
  }
  let ende = 0; for (const K of B.kamera) { assert.ok(Math.abs(K[0] - ende) < 1e-6, `Luecke in der Kamera bei ${ende} / ${K[0]}`); assert.ok(K[1] > K[0]); ende = K[1]; for (let i = 2; i < 6; i++) assert.strictEqual(K[i].length, 3); const O = K[8] || {}; for (const f of [O.fokus, O.auf && O.auf[0]]) if (typeof f === 'string') assert.ok(B[f], 'Kamera folgt fehlender Figur ' + f); }
  assert.ok(Math.abs(ende - B.dauer) < .02, 'Kamera endet bei ' + ende);
  for (const [zeit, n] of B.treff) { assert.ok(zeit < B.dauer); assert.ok(ereignisse.has(n), 'Ereignis fehlt: ' + n); }
  if (B.ersatz) assert.ok(S.BUCH[B.ersatz]); if (B.auto) for (let i = 1; i < B.auto.bahn.length; i++) assert.ok(B.auto.bahn[i][0] > B.auto.bahn[i - 1][0]);
});
test('Jeder Boss hat einen eigenen Koerper', () => {
  const w = { window: {}, console }; vm.runInNewContext(lies('boss.js'), w); const B = w.window.CITY_BOSS(THREE, { zeit: () => 0 });
  for (const n of ['ENFORCER', 'SCHATTEN']) {
    const K = B.koerper[n]; assert.ok(K, n); const d = fs.readFileSync(path.join(W, K.datei.split('?')[0])), j = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString());
    assert.ok(j.skins && j.skins.length, n + ': Haut'); assert.ok(d.length < 6e6, n + ' ist zu schwer'); const namen = j.nodes.map((q) => (q.name || '').toLowerCase()); for (const k of ['hips', 'spine2', 'head', 'lefthand', 'righthand', 'leftfoot', 'rightfoot']) assert.ok(namen.some((x) => x.endsWith(k)), n + ' fehlt ' + k);
    const tri = j.meshes.flatMap((m) => m.primitives).reduce((s, p) => s + j.accessors[p.indices].count / 3, 0); assert.ok(tri > 15000 && tri < 32000, n + ': ' + tri + ' Dreiecke');
  }
});
