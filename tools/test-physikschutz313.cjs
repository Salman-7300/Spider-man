/* 3.13: Die Körperphysik übersteht einen Abbruch in der Bibliothek */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), T = require('three'), { pathToFileURL } = require('url');
require('../physik237.js'); let R = null; const hol = async () => { if (!R) { R = await import(pathToFileURL(path.join(__dirname, '..', 'vendor', 'rapier-0.17.3.js'))); await R.init(); } return R; };
const V = (...a) => new T.Vector3(...a);
function koerper(x) { const P = [[0, 1], [0, 1.3], [0, 1.5], [0, 1.7], [.18, 1.45], [.42, 1.4], [.62, 1.35], [-.18, 1.45], [-.42, 1.4], [-.62, 1.35], [.1, .95], [.12, .5], [.12, .08], [-.1, .95], [-.12, .5], [-.12, .08]]; return { p: P.map(([a, y]) => V(a + x, y + 2, 0)), v: P.map(() => V(3, 1, 0)), masz: 1, blick: 0, waende: [], boden: new Float32Array(16), t: 0, hochMax: 26 }; }
const welt = async () => globalThis.CITY_PHYSIK237.simulation(await hol());
test('Bricht ein Schritt ab, melden sich die Körper ab und der nächste Sturz bekommt einen neuen Raum', async () => {
  const S = await welt(), o = { boden: () => 0 }, a = S.sturz244(T, koerper(0), o), b = S.sturz244(T, koerper(3), o); S.bild254(); const erst = a.step(1 / 60); assert.equal(erst, true, S.stats.grund); assert.equal(b.step(1 / 60), true); assert.equal(S.anzahl254(), 2);
  const W = R.World.prototype, alt = W.step; W.step = function () { throw new Error('recursive use of an object detected which would lead to unsafe aliasing in rust'); }; S.bild254(); let r; assert.doesNotThrow(() => { r = a.step(1 / 60); }); W.step = alt; assert.equal(r, false); assert.equal(S.anzahl254(), 0); assert.equal(b.step(1 / 60), false); assert.doesNotThrow(() => { a.ende(); b.ende(); }); assert.equal(S.stats.abbrueche, 1);
  const K = koerper(0), c = S.sturz244(T, K, o), von = K.p[0].x; for (let i = 0; i < 20; i++) { S.bild254(); assert.equal(c.step(1 / 60), true); } assert.ok(K.p[0].x > von + .4, 'fliegt wieder'); c.ende();
});
test('Ein Ort ohne Zahl kommt gar nicht erst in die Bibliothek', async () => {
  const S = await welt(), K = koerper(0); K.p[5].x = NaN; assert.throws(() => S.sturz244(T, K, { boden: () => 0 })); const k2 = koerper(0); k2.v[3].y = NaN; const c = S.sturz244(T, k2, { boden: () => 0 }); S.bild254(); assert.equal(c.step(1 / 60), true); c.ende(); assert.equal(S.stats.abbrueche, 0);
  const e = { pos: V(0, 1, 0), vel: V(5, 0, 0) }, q = { pos: V(NaN, 0, 0), vel: V() }; assert.doesNotThrow(() => S.wurf(e, 1 / 60, [e, q])); assert.ok(e.pos.x > .05); e.vel.x = NaN; const x = e.pos.x; S.wurf(e, 1 / 60, [e]); assert.equal(e.pos.x, x); assert.equal(S.stats.abbrueche, 0);
});
test('Auch ein abgebrochener Wurf lässt den Gegner weiterfliegen', async () => {
  const S = await welt(), e = { pos: V(0, 2, 0), vel: V(9, 0, 0) }, W = R.World.prototype, alt = W.step; S.wurf(e, 1 / 60, [e]); W.step = () => { throw new Error('unreachable'); }; const x = e.pos.x; assert.doesNotThrow(() => S.wurf(e, 1 / 60, [e])); W.step = alt; assert.ok(e.pos.x > x + .1); S.wurf(e, 1 / 60, [e]); assert.ok(e.pos.x > x + .25); assert.equal(S.stats.abbrueche, 1);
});
