'use strict';
/* Flüssigeres Bild (1.28.0): einfachere Fassungen fuer weiter weg, feines
   Kollisionsraster und die Schnellwege in three.min.js. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const W = path.resolve(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const spiel = lies('game.js');

async function arbeiter() {
  const post = [], k = { console, Math, WebAssembly, Uint8Array, Uint16Array, Uint32Array, Int32Array, Float32Array, Promise, Object, String, Error, Array };
  k.self = k; k.postMessage = (m) => post.push(m); vm.createContext(k);
  k.importScripts = (f) => vm.runInContext(lies(f.split('?')[0]) + ';this.MeshoptSimplifier=MeshoptSimplifier;', k);
  vm.runInContext(lies('stufen-arbeiter.js'), k); await k.MeshoptSimplifier.ready;
  return async (m) => { k.onmessage({ data: vm.runInContext('(m)=>m', k)(m) }); for (let i = 0; i < 20 && !post.length; i++) await new Promise((r) => setTimeout(r, 5)); return post.shift(); };
}
/* Kugel mit gemeinsamen Ecken */
function kugel(k, n, w) {
  const P = [], A = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= w; i++) { const a = j / n * Math.PI, b = i / w * Math.PI * 2, x = Math.sin(a) * Math.cos(b), y = Math.cos(a), z = Math.sin(a) * Math.sin(b); P.push(x, y, z); A.push(x, y, z); }
  for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; if (j) I.push(a, a + 1, b); if (j < n - 1) I.push(b, a + 1, b + 1); }
  return { P: Float32Array.from(P), A: Float32Array.from(A), I: Uint32Array.from(I), k };
}

test('Der Arbeiter vereinfacht stufenweise und bleibt unter der erlaubten Abweichung', async () => {
  const an = await arbeiter(), G = kugel(1, 40, 60), r = await an({ nr: 1, satz: { P: G.P, A: G.A, s: 3, w: [.05, .05, .05] }, I: G.I, fehler: [.004, .02, .08] });
  assert.equal(r.nr, 1); assert.equal(r.stufen.length, 3); let vor = G.I.length;
  r.stufen.forEach((s, i) => {
    assert.ok(s.I.length % 3 === 0 && s.I.length > 0 && s.I.length <= vor, 'Stufe ' + i); vor = s.I.length;
    /* Mitte jedes Dreiecks: wie weit unter der Kugelflaeche? */
    let max = 0; for (let t = 0; t < s.I.length; t += 3) { let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { x += G.P[s.I[t + j] * 3] / 3; y += G.P[s.I[t + j] * 3 + 1] / 3; z += G.P[s.I[t + j] * 3 + 2] / 3; } max = Math.max(max, 1 - Math.hypot(x, y, z)); }
    assert.ok(max < [.02, .06, .25][i], 'Stufe ' + i + ' weicht ' + max.toFixed(3) + ' ab');
  });
  assert.ok(r.stufen[2].I.length < G.I.length * .2);
});

test('Teile einer Liste bleiben getrennt, winzige verschwinden', async () => {
  const an = await arbeiter(), G = kugel(1, 20, 30), n = G.P.length / 3, P = new Float32Array(G.P.length * 2), A = new Float32Array(P.length); P.set(G.P); A.set(G.A);
  for (let i = 0; i < G.P.length; i++) { P[G.P.length + i] = G.P[i] * .01 + (i % 3 ? 0 : 5); A[G.P.length + i] = G.A[i]; }
  const I = new Uint32Array(G.I.length * 2); I.set(G.I); for (let i = 0; i < G.I.length; i++) I[G.I.length + i] = G.I[i] + n;
  const r = await an({ nr: 2, satz: { P, A, s: 3, w: [.05, .05, .05] }, I, ab: Uint32Array.from([0, G.I.length, I.length]), fehler: [.05] }), s = r.stufen[0];
  assert.equal(s.ab.length, 3); assert.ok(s.ab[1] > 0); assert.equal(s.ab[2] - s.ab[1], 0, 'die 1-cm-Kugel ist kleiner als die Abweichung');
  for (let i = 0; i < s.ab[1]; i++) assert.ok(s.I[i] < n);
});

test('Gleiche Ecken werden zusammengelegt, verschiedene nicht', async () => {
  const an = await arbeiter(), P = Float32Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]), C = Uint8Array.from([1, 2, 3, 2, 1, 9]);
  const r = await an({ art: 'dicht', nr: 3, L: [[new Int32Array(P.buffer), 3], [C, 1]], n: 6 }); assert.deepEqual([...r.auf], [0, 1, 2, 1, 0, 5]); assert.equal(r.weg, 2);
});

test('Eine Fassung gilt erst ab der Entfernung, ab der sie unter dreiviertel Bildpunkt liegt', () => {
  const k = { window: { __WEBHERO_TEST__: false }, performance, Worker: function () { this.postMessage = () => {}; }, console }; k.window.window = k.window; vm.createContext(k); vm.runInContext(lies('stufen.js'), k);
  const S = k.window.CITY_STUFEN({ THREE: {} }); S.takt({ isPerspectiveCamera: true, projectionMatrix: { elements: [0, 0, 0, 0, 0, 1.732] } }, 957); assert.ok(Math.abs(S.hoch - 828.8) < 1);
  assert.equal(S.stufe(5), -1); for (let i = 0; i < S.FEHLER.length; i++) { const d = S.abstand(S.FEHLER[i]); assert.equal(S.stufe(d * .99), i - 1); assert.equal(S.stufe(d * 1.01), i); assert.ok(S.FEHLER[i] / d * S.hoch <= S.PX + 1e-9); }
  assert.ok(S.stufe(100, .5) >= S.stufe(100), 'verkleinerte Netze duerfen frueher vereinfachen');
});

test('Das feine Raster liefert dieselben Hindernisse in derselben Reihenfolge', () => {
  const a = spiel.indexOf('const colliders = [];'), b = spiel.indexOf('/* ======================= Zebrastreifen-Flaechen'), k = { HASH_O: -350, PITCH: 100, window: {}, console }; vm.createContext(k);
  vm.runInContext(spiel.slice(a, b).replace(/^const /gm, 'var ').replace(/^let /gm, 'var '), k); let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const x = r() * 400 - 200, y = r() * 400 - 200, w = r() < .1 ? 12 : .5; k.addCollider({ x0: x - w, x1: x + w, z0: y - w, z1: y + w, h: 3 }); }
  for (let i = 0; i < 400; i++) { const x = r() * 380 - 190, y = r() * 380 - 190, R = 4.5, nah = (l) => l.filter((c) => c.x0 < x + R && c.x1 > x - R && c.z0 < y + R && c.z1 > y - R).map((c) => c.id); assert.deepEqual([...nah(k.collidersEng(x, y))], [...nah(k.colliders)]); }
  const c = { x0: 1, x1: 2, z0: 1, z1: 2, h: 3 }; k.collidersEng(1.5, 1.5); k.addCollider(c); assert.ok(k.collidersEng(1.5, 1.5).includes(c), 'neue Hindernisse gelten sofort');
  assert.match(spiel, /function kollRaus\(c\) \{ engGitter\.clear\(\);/);
});

test('Die Kamerapruefung liefert dasselbe wie die alte Fassung mit Listen', () => {
  const a = spiel.indexOf('function kameraKastenTreffer('), b = spiel.indexOf('/* Haus mit Erdgeschoss-Profil', a), k = { Math }; vm.createContext(k); vm.runInContext(spiel.slice(a, b), k);
  const alt = (von, nach, c, radius) => { let ein = 0, aus = 1; for (const [s, q, min, max] of [[von.x, nach.x - von.x, c.x0 - radius, c.x1 + radius], [von.y, nach.y - von.y, c.y0 === undefined ? -Infinity : c.y0 - radius, c.h + radius], [von.z, nach.z - von.z, c.z0 - radius, c.z1 + radius]]) { if (Math.abs(q) < 1e-9) { if (s < min || s > max) return 1; } else { let a = (min - s) / q, b = (max - s) / q; if (a > b) [a, b] = [b, a]; ein = Math.max(ein, a); aus = Math.min(aus, b); if (ein > aus) return 1; } } return aus < 0 || ein > 1 ? 1 : Math.max(0, ein); };
  let z = 11; const r = () => (z = z * 16807 % 2147483647) / 2147483647, p = () => ({ x: r() * 20 - 10, y: r() * 8, z: r() < .1 ? 0 : r() * 20 - 10 }); let treffer = 0;
  for (let i = 0; i < 4000; i++) { const x = r() * 16 - 8, y = r() * 16 - 8, c = { x0: x, x1: x + r() * 6, z0: y, z1: y + r() * 6, h: r() * 8 }; if (r() < .4) c.y0 = c.h * r(); const v = p(), n = p(), w = k.kameraKastenTreffer(v, n, c, .3); assert.equal(w, alt(v, n, c, .3)); if (w < 1) treffer++; } assert.ok(treffer > 300);
});

test('three.min.js: Schnellwege sind drin, und eine neue Bindung wird erkannt', () => {
  const t = lies('lib/three.min.js'); assert.match(t, /City Swing: Stand am Attribut/); assert.match(t, /City Swing: Fassung mit\/ohne Kopien/); assert.match(t, /csV=\(this\.csV\|\|0\)\+1,this\.attributes\[t\]=e/);
  const THREE = require(path.join(W, 'lib/three.min.js')), g = new THREE.BufferGeometry(), v = g.csV; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); assert.notEqual(g.csV, v); const w = g.csV; g.deleteAttribute('position'); assert.notEqual(g.csV, w);
});
