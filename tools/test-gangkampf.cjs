'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(P, f), 'utf8'), g = lies('game.js'), h = lies('index.html');
/* Kampfbewegungen aus dem Paket */
const paket = (() => { const b = fs.readFileSync(path.join(P, 'assets/bewegung-kampf.glb')), n = b.readUInt32LE(12); return JSON.parse(b.toString('utf8', 20, 20 + n)); })();
const clips = new Map((paket.animations || []).map((a) => [a.name, a]));
const G = (() => { const w = {}, ganz = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : ganz(), construct: () => ({}), apply: () => ganz() });
  vm.runInNewContext(lies('gangkampf.js'), { window: w, Math, Object, performance: { now: () => 0 } });
  return w.CITY_GANGKAMPF(ganz(), new Proxy({ enemies: [], player: { pos: { x: 0, y: 0, z: 0 } } }, { get: (t, k) => k in t ? t[k] : ganz() })); })();
const ARTEN = ['schlaeger', 'brecher', 'flink', 'waechter', 'duellant', 'stuermer', 'werfer'];
test('Eingebunden vor game.js', () => { for (const f of ['gangkampf.js?v=', 'nieder.js?v=']) assert.ok(h.indexOf(f) > 0 && h.indexOf(f) < h.indexOf('game.js?v='), f); });
test('Paket: nur Drehungen, alles da', () => {
  assert.ok(clips.size >= 36);
  for (const a of clips.values()) for (const c of a.channels) assert.equal(c.target.path, 'rotation', a.name);
  for (const s of Object.values(G.SCHLAG)) assert.ok(clips.has(s.clip), s.clip);
  for (const s of Object.values(G.STIL)) for (const k of [s.stand, s.wankt]) if (/^g_/.test(k)) assert.ok(clips.has(k), k);
});
test('Jeder Typ hat eigenen Stand und eigene Schlaege', () => {
  for (const k of ARTEN) { assert.ok(G.STIL[k], k); const B = G.BUCH[k]; for (const n of [...B.nah, ...B.weit, ...Object.keys(B.dann), ...Object.values(B.dann)]) assert.ok(n === null || G.SCHLAG[n], k + ' ' + n); }
  assert.equal(new Set(ARTEN.map((k) => JSON.stringify(G.BUCH[k]))).size, ARTEN.length);
});
test('Schlaege: ausholen, treffen, ausschwingen - und rechtzeitig zu sehen', () => {
  for (const [n, s] of Object.entries(G.SCHLAG)) {
    const [a, b, c, d] = s.z; assert.ok(a <= b && b < c && c < d, n); assert.ok(s.treff > 0 && s.treff < 1, n);
    assert.ok(s.zeit >= .38, n + ' warnt zu kurz'); if (s.schwer) assert.ok(s.zeit >= .6, n);
    const A = clips.get(s.clip), lang = Math.max(...A.samplers.map((q) => paket.accessors[q.input].max[0])); assert.ok(d <= lang + .05, n + ' laenger als die Bewegung');
  }
});
test('Wer am Boden liegt, ist kein Ziel und nimmt keinen Schaden', () => {
  assert.ok(/nahkampfZielFrei[\s\S]{0,400}nieder/.test(g)); assert.ok(lies('nieder.js').includes('iFrames'));
});
