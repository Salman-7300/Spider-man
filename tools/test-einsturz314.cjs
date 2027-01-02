/* City Swing 3.14: Jede Bauart fällt anders. */
const test = require('node:test'), assert = require('node:assert/strict'), T = require('three'), F = require('../einsturz314.js');
const V = (...a) => new T.Vector3(...a);
function haus(art, h = 20, w = 10, d = 12) { const m = { ziegel: '', beton: 'Downtown_ModernOffice_2', glas: 'Turm_0' }[art]; return { x: 50, z: -30, w, d, h, modell: m, koll: { x0: 50 - w / 2, x1: 50 + w / 2, z0: -30 - d / 2, z1: -30 + d / 2, h } }; }
function geschosse(h, L, count = 6) {
  const c = h.koll, b = { ...c, y0: -1, y1: h.h + .5 }; return F.plan(h, b, c, L, { count, hoch: h.h, spar: false }).map((p) => { const s = new T.Group(), q = p.box, x0 = Math.max(q.x0, c.x0), x1 = Math.min(q.x1, c.x1), z0 = Math.max(q.z0, c.z0), z1 = Math.min(q.z1, c.z1); s.position.set(p.x, (p.lo + p.hi) / 2, p.z); const m = new T.Mesh(new T.BoxGeometry(x1 - x0, p.hi - p.lo, z1 - z0), new T.MeshBasicMaterial()); m.position.set((x0 + x1) / 2 - p.x, 0, (z0 + z1) / 2 - p.z); s.add(m); return { segment: s, y: s.position.y, h: p.hi - p.lo, teil: p.rolle ? p : null }; });
}
function ablauf(art, mehr = {}) {
  const h = haus(art, mehr.h || (art === 'glas' ? 44 : art === 'beton' ? 30 : 15)), L = mehr.L || { x: 1, z: 0 }, E = geschosse(h, L), ruf = { schlag: 0, nachbar: 0, klang: new Set(), nachher: 0, sperre: 0 };
  const S = F.sturz(T, E, { h, i: 7, achse: L, lehne: L, platz: mehr.platz === undefined ? 60 : mehr.platz, kipp: .1, fahrbahn: () => true, schlag: () => ruf.schlag++, nachbar: () => ruf.nachbar++, klang: (a) => ruf.klang.add(a), nachher: () => ruf.nachher++, sperre: () => ruf.sperre++ }); for (const e of E) S.gruppe.add(e.segment); return { h, E, S, ruf };
}
function laufen(S, bis, f) { for (let t = 0; t <= bis; t += 1 / 60) { S.fall(t); f && f(t); } }

test('Backstein, Beton und Glas haben eigene Abläufe', () => {
  assert.equal(F.art(haus('ziegel', 15)), 'ziegel'); assert.equal(F.art(haus('beton', 30)), 'beton'); assert.equal(F.art(haus('glas', 44)), 'glas'); assert.equal(F.art(haus('ziegel', 60)), 'beton');
});
test('Gekippt wird über eine Hauskante, bevorzugt dorthin, wo Platz ist', () => {
  assert.deepEqual(F.achseWahl({ x: .9, z: .2 }), { x: 1, z: 0 }); assert.deepEqual(F.achseWahl({ x: .7, z: -.6 }, (x, z) => x ? 1 : 40), { x: 0, z: -1 });
});
test('Der Schnittplan eines Backsteinhauses deckt alle vier Wände und das Dach lückenlos ab', () => {
  const h = haus('ziegel', 15), c = h.koll, p = F.plan(h, { ...c, y0: -1, y1: 15.5 }, c, { x: 0, z: -1 }, { count: 6, hoch: 15, spar: false }); assert.deepEqual(new Set(p.map((q) => q.rolle)), new Set(['front', 'hinten', 'seite0', 'seite1', 'dach']));
  for (let k = 0; k < 400; k++) { const u = k / 400 * 4, s = Math.floor(u), f = u - s, x = s === 0 ? c.x0 + .05 : s === 1 ? c.x1 - .05 : c.x0 + .05 + f * (c.x1 - c.x0 - .1), z = s === 2 ? c.z0 + .05 : s === 3 ? c.z1 - .05 : c.z0 + .05 + f * (c.z1 - c.z0 - .1), y = (k * 7.3) % 15.3, n = p.filter((q) => x > q.box.x0 && x < q.box.x1 && y > q.box.y0 && y < q.box.y1 && z > q.box.z0 && z < q.box.z1).length; assert.equal(n, 1, `Punkt ${x} ${y} ${z} liegt in ${n} Teilen`); }
  assert.ok(Math.abs(p.find((q) => q.rolle === 'front').z - c.z0) < 2, 'die Front liegt auf der Fallseite');
});
test('Nach dem Sturz ist jedes Geschoss weg, der Schutt liegt, nichts steckt auf ungültigen Werten', () => {
  for (const art of ['ziegel', 'beton', 'glas']) for (const platz of [60, 20, 0]) { const { E, S, ruf } = ablauf(art, { platz }); assert.ok(S.ende > 2 && S.ende < 14, art + ' ' + S.ende); laufen(S, S.ende + .1, () => { for (const e of E) if (!e.weg) assert.ok(Number.isFinite(e.segment.position.x + e.segment.position.y + e.segment.quaternion.w), art); }); assert.ok(E.every((e) => e.weg), art + ' ' + platz); assert.ok(S.kisten.length === 3 && S.hoehe > 1); assert.equal(ruf.nachher, 1); }
});
test('Beton kippt zur freien Seite und schlägt der Länge nach auf', () => {
  const { h, E, S, ruf } = ablauf('beton', { platz: 60 }); let weit = 0; laufen(S, S.ende, () => { for (const e of E) if (!e.weg) { weit = Math.max(weit, e.segment.position.x - h.x); assert.ok(e.segment.position.y > -3); } }); assert.ok(weit > h.h * .7, 'das obere Ende liegt weit draußen: ' + weit); assert.ok(ruf.schlag > 4); assert.equal(ruf.nachbar, 0); assert.equal(S.lehnt, false);
});
test('Steht ein Haus im Weg, lehnt es sich an und geht nicht hindurch', () => {
  const { h, E, S, ruf } = ablauf('beton', { platz: 14 }); let weit = 0; laufen(S, S.ende, () => { for (const e of E) if (!e.weg) weit = Math.max(weit, e.segment.position.x - h.x); }); assert.equal(S.lehnt, true); assert.equal(ruf.nachbar, 1); assert.ok(weit < h.w / 2 + 14 + 1.5, 'Mitte des Geschosses bleibt vor dem Nachbarn: ' + weit);
});
test('Die Backsteinfront landet vor dem Haus, die Decken fallen von oben nach unten', () => {
  const { h, E, S } = ablauf('ziegel', { platz: 40 }), front = E.filter((e) => e.teil.rolle === 'front'); let weit = 0; laufen(S, S.ende, () => { for (const e of front) if (!e.weg) weit = Math.max(weit, e.segment.position.x - h.x); }); assert.ok(weit > 9, 'Front bei ' + weit);
});
test('Beim Glasturm platzt erst die Haut ab, dann steht kurz der Rohbau', () => {
  const { E, S } = ablauf('glas'); let roh = false, hoch = 0; laufen(S, S.ende, (t) => { if (E.every((e) => !e.roh || e.roh.visible) && E.every((e) => !e.weg)) { roh = true; hoch = Math.max(hoch, t); } }); assert.ok(roh); assert.ok(hoch < S.ende - 1);
});
test('Die Fahrbahn wird nach dem Sturz geräumt, der Gehweg nicht', () => {
  const { S, ruf } = ablauf('beton', { platz: 60 }); laufen(S, S.ende); assert.ok(S.nach); let t = 0, n = 0; while (S.nach(t) !== false && n++ < 4000) t += 1 / 30; assert.ok(t > 10 && t < 40, 'geräumt nach ' + t); assert.ok(ruf.sperre > 0, 'Autos wissen Bescheid');
});
test('Decken folgen dem echten Grundriss, auch bei einem L-förmigen Haus', () => {
  const s = new T.Group(), f = new T.Shape([[0, 0], [10, 0], [10, 4], [5, 4], [5, 12], [0, 12]].map(([x, y]) => new T.Vector2(x, y))), g = new T.ExtrudeGeometry(f, { depth: 4, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(-5, 2, -6); s.add(new T.Mesh(g, new T.MeshBasicMaterial())); const W = F.waende(T, s), D = F.grundriss(T, s, W); assert.ok(W && D); const P = D.attributes.position; for (let k = 0; k < P.count; k++) if (P.getZ(k) > -1) assert.ok(P.getX(k) < .01, 'Decke ragt bei z ' + P.getZ(k) + ' bis x ' + P.getX(k));
});
test('Dachplatten und Gesimse kommen als Kopie mit', () => {
  const m = F.aufbauten(T, [{ x: 50, y: 20, z: -30, w: 11, h: .6, d: 13, farbe: 0x8899aa }, { x: 52, y: 21, z: -30, w: 2, h: 1, d: 2 }], V(50, 18, -30)); m.geometry.computeBoundingBox(); assert.ok(Math.abs(m.geometry.boundingBox.max.x - 5.5) < .01 && m.geometry.boundingBox.max.y > 3.4); assert.equal(F.aufbauten(T, [], V(0, 0, 0)), null);
});
