/* City Swing 3.5.1: Einsturz, schnelles Zerschneiden, ruhige Arme, Namensnennung.
   Hier wird gerechnet und nicht nach Textstellen gesucht. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const T = require('three'), { CITY_DYNAMIK: D } = require('../dynamik224.js');
const wurzel = path.join(__dirname, '..'), lies = (n) => fs.readFileSync(path.join(wurzel, n), 'utf8');
const V = (...a) => new T.Vector3(...a);

/* ---- Einsturz ---- */
function strasse(n) {
  const szene = new T.Scene(), coll = new Set(), haeuser = [];
  for (let i = 0; i < n; i++) {
    const m = new T.Group(), k = new T.Mesh(new T.BoxGeometry(12, 20, 12, 6, 10, 6), new T.MeshStandardMaterial()); k.position.set(i * 60, 10, 0); m.add(k); szene.add(m);
    const koll = { x0: i * 60 - 6, x1: i * 60 + 6, z0: -6, z1: 6, h: 20 }; coll.add(koll); haeuser.push({ x: i * 60, z: 0, w: 12, d: 12, h: 20, koll, m });
  }
  const d = D.stadt(T, { szene, seed: 7, haeuser, modell: (h) => h.m, frei() {}, details() {}, alarm() {}, sicht() {}, spar: () => true, add: (c) => coll.add(c), entferne: (c) => coll.delete(c), einsturz() {}, trifft: () => 1, boden: () => 0 });
  return { d, haeuser };
}
/* Rapier wird hier nur nachgestellt: Es kommt darauf an, dass der dritte Einsturz ohne auskommt. */
function mitRapier(tun) {
  const alt = globalThis.CITY_PHYSIK237; let gebaut = 0, schritte = 0;
  globalThis.CITY_PHYSIK237 = { welt: { takt() {}, hat: () => false, entfernen() {}, platten257: (zahl) => { gebaut++; const teile = Array.from({ length: zahl }, () => ({ body: { translation: () => ({ x: 0, y: 2, z: 0 }), rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }) } })); return { teile, schritt() { schritte++; }, ende() {}, hat: () => false, entfernen() {} }; } } };
  try { return tun(() => ({ gebaut, schritte })); } finally { globalThis.CITY_PHYSIK237 = alt; }
}
test('Vier Häuser stürzen gleichzeitig ein, zwei davon mit Rapier', () => mitRapier((stand) => {
  const { d, haeuser } = strasse(4);
  for (const h of haeuser) for (let i = 0; i < 9 && (d.liste.get(haeuser.indexOf(h))?.stufe || 0) < 4; i++) d.treffer(V(h.x, 1.5, 6), 1);
  assert.equal(d.stuerze.length, 4, 'jeder Einsturz läuft'); assert.equal(stand().gebaut, 2, 'Rapier bleibt auf zwei begrenzt');
  for (let i = 0; i < 30; i++) d.takt(1 / 60);
  for (let i = 0; i < 4; i++) assert.ok(d.liste.get(i).stufe >= 4, 'Haus ' + i);
}));

/* ---- Zerschneiden ---- */
const flaeche = (m) => { const g = m.geometry, p = g.attributes.position, i = g.index, n = i ? i.count : p.count, a = V(), b = V(), c = V(); let s = 0; for (let j = 0; j < n; j += 3) { a.fromBufferAttribute(p, i ? i.getX(j) : j); b.fromBufferAttribute(p, i ? i.getX(j + 1) : j + 1); c.fromBufferAttribute(p, i ? i.getX(j + 2) : j + 2); s += b.sub(a).cross(c.sub(a)).length() / 2; } return s; };
test('Loch und herausgeschnittenes Stück ergeben zusammen wieder die ganze Wand', () => {
  const wand = () => { const m = new T.Mesh(new T.PlaneGeometry(30, 20, 60, 40), new T.MeshBasicMaterial()); m.position.set(4, 10, -3); m.rotation.y = .4; m.updateMatrixWorld(true); return m; };
  for (const form of [null, { t: 'x', mitte: 5, y: 8, w: 3, h: 4 }]) {
    const b = { x0: 2, x1: 8, y0: 4, y1: 12, z0: -9, z1: 4, ...(form ? { form } : {}) }, ganz = flaeche(wand()), a = wand(), i = wand();
    assert.equal(D.schneide(T, a, b), true); assert.equal(D.schneide(T, i, b, true), true);
    assert.ok(flaeche(i) > 5, 'es fehlt ein sichtbares Stück'); assert.ok(Math.abs(flaeche(a) + flaeche(i) - ganz) < ganz * 1e-4);
    for (const n of ['position', 'normal', 'uv']) for (const x of a.geometry.attributes[n].array) assert.ok(Number.isFinite(x));
  }
});
test('Weit entfernte Netze bleiben unberührt', () => {
  const m = new T.Mesh(new T.BoxGeometry(2, 2, 2)), g = m.geometry; m.updateMatrixWorld(true);
  assert.equal(D.schneide(T, m, { x0: 50, x1: 60, y0: 0, y1: 5, z0: 0, z1: 5 }), false); assert.equal(m.geometry, g);
});

/* ---- Ruhige Arme ---- */
function fluss() { const w = {}; vm.runInNewContext(lies('fluss.js'), { window: w, Math }); return w.CITY_FLUSS(T); }
function figur() { const root = new T.Group(), hips = new T.Bone(), arm = new T.Bone(); hips.name = 'hips'; arm.name = 'leftarm'; root.add(hips); hips.add(arm); root.updateMatrixWorld(true); return { root, knochen: { hips, leftarm: arm } }; }
const X = V(1, 0, 0), dt = 1 / 60;
test('Klappt eine Armhaltung um, dreht der Arm in Schritten dorthin und kommt an', () => {
  const S = fluss(), v = figur(), arm = v.knochen.leftarm, alt = new T.Quaternion(); let soll = 0, groesster = 0;
  for (let i = 0; i < 60; i++) { S.vorher(v); if (i === 10) soll = 2.8; arm.quaternion.setFromAxisAngle(X, soll); S.nachher(v, dt, .10, true); if (i) groesster = Math.max(groesster, arm.quaternion.angleTo(alt)); alt.copy(arm.quaternion); if (i === 40) assert.ok(arm.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(X, 2.8)) < .02); }
  assert.ok(groesster <= .56, 'höchstens rund 32 Grad je Bild, gemessen ' + groesster.toFixed(2)); assert.ok(groesster > .2);
});
test('Ein schneller Schlag ohne Sprung bleibt genau, wie er ist', () => {
  const S = fluss(), v = figur(), arm = v.knochen.leftarm;
  for (let i = 0; i < 24; i++) { S.vorher(v); const soll = 1.7 * (1 - Math.cos(Math.min(1, i / 16) * Math.PI)) / 2; arm.quaternion.setFromAxisAngle(X, soll); S.nachher(v, dt, .055, true); assert.ok(arm.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(X, soll)) < 1e-6); }
});
test('An Seil und Wand liest die Glättung nur mit', () => {
  const S = fluss(), v = figur(), arm = v.knochen.leftarm;
  for (const soll of [0, .2, 2.4, .1]) { S.vorher(v); arm.quaternion.setFromAxisAngle(X, soll); S.merke(v, dt); assert.ok(arm.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(X, soll)) < 1e-6); }
  S.vorher(v); arm.quaternion.setFromAxisAngle(X, 2.6); S.nachher(v, dt, .14, true); assert.ok(arm.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(X, .1)) < .57, 'der erste Schritt danach springt nicht');
});

/* ---- Menue ---- */
test('Der Urheber der Häuser steht im Menü, und die Tafel lässt sich öffnen und schließen', () => {
  const { parseHTML } = require('linkedom'), { document } = parseHTML(lies('index.html'));
  const tafel = document.getElementById('mitwirkende'); assert.ok(tafel); assert.match(tafel.textContent, /Daniel Zhabotinsky/); assert.match(tafel.textContent, /CC Attribution/); assert.match(tafel.textContent, /mocap\.cs\.cmu\.edu/);
  assert.ok([...tafel.querySelectorAll('a')].every((a) => /^https:/.test(a.getAttribute('href')) && /noopener/.test(a.getAttribute('rel'))));
  const menue = require('../menu.js')(document); menue.open('mitwirkende'); assert.equal(tafel.style.display, 'flex'); assert.equal(menue.isBlocking(), true); menue.closeAll(); assert.equal(tafel.style.display, 'none');
  assert.ok(document.querySelector('.menu-footer [data-menu="mitwirkende"]'));
});
