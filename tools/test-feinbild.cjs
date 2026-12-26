'use strict';
/* Eigene Kantenglaettung (feinbild.js), Kachel-Kleinteile (sicht.js) und
   Schattenwurf: das, was auf Laptops ueber Schaerfe und Bildrate entscheidet. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const W = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8'), THREE = require('three');
function laden(seite) { const w = { window: { location: { search: seite || '' } }, Math, performance }; vm.runInNewContext(lies('feinbild.js'), w); return w.window; }
function maler() {
  const L = []; return { L, capabilities: { isWebGL2: true }, info: { autoReset: true, render: { calls: 0, triangles: 0, points: 0, lines: 0 } }, shadowMap: { autoUpdate: true, needsUpdate: false }, ziel: null,
    getContext: () => ({ getExtension: () => null }), getDrawingBufferSize: (v) => v.set(1920, 957), setRenderTarget(t) { this.ziel = t; }, render(s) { L.push([s.name || 'pass', this.ziel, this.shadowMap.autoUpdate]); this.info.render.calls += 5; } };
}
test('Szene geht in ein eigenes Bild, das Ergebnis auf den Schirm', () => {
  const R = maler(), F = laden().CITY_FEINBILD(THREE, R), S = new THREE.Scene(); S.name = 'stadt'; F.zeichne(S, new THREE.PerspectiveCamera());
  assert.strictEqual(R.L.length, 3); assert.strictEqual(R.L[0][0], 'stadt'); assert.ok(R.L[0][1] && R.L[0][1].width === 1920); assert.strictEqual(R.L[2][1], null); assert.strictEqual(R.L[1][2], false, 'Schatten nur einmal'); assert.strictEqual(R.shadowMap.autoUpdate, true); assert.strictEqual(R.info.render.calls, 5, 'Statistik zaehlt nur die Szene');
  assert.ok(R.L[0][1].depthTexture.type === THREE.UnsignedIntType, '24 Bit Tiefe, sonst flimmert die Ferne');
});
test('Kleiner gerechnet: alle Bildpunktrechnungen bekommen dieselbe Groesse', () => {
  const R = maler(), F = laden().CITY_FEINBILD(THREE, R); F.faktor = .75; const v = R.getDrawingBufferSize(new THREE.Vector2()); assert.deepStrictEqual([v.x, v.y], [1440, 717]); F.zeichne(new THREE.Scene(), new THREE.PerspectiveCamera()); assert.strictEqual(R.L[0][1].width, 1440);
});
test('Zufall der Stadt bleibt unberuehrt und der alte Weg geht noch', () => {
  let tief = 0, frei = 0; const alt = Math.random, R = maler(); Math.random = () => { if (!tief) frei++; return alt(); };
  try { const F = laden().CITY_FEINBILD(THREE, R, (f) => { tief++; try { return f(); } finally { tief--; } }), S = new THREE.Scene(), K = new THREE.PerspectiveCamera(); frei = 0; F.zeichne(S, K); assert.strictEqual(frei, 0); } finally { Math.random = alt; }
  assert.strictEqual(laden('?feinbild=alt').CITY_FEINBILD(THREE, maler()), null);
});
test('Grafikstufe Mittel hat Schatten, Niedrig nicht', () => {
  const g = lies('game.js'); assert.match(g, /const schatten = stufe !== 'niedrig'/); assert.match(g, /schatten = stufeG !== 'niedrig'/); assert.ok(!/Mittel – ohne Schatten/.test(lies('index.html')));
});
