/* fluss.js: keine Spruenge, Anlauf und Bremsweg, Drehen mit Schwung */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), T = require('three');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function fluss() { const w = {}; vm.runInNewContext(lies('fluss.js'), { window: w, Math, Object }); return w.CITY_FLUSS(T); }
function figur() { const root = new T.Group(), b = (n, p, y) => { const k = new T.Bone(); k.name = n; k.position.y = y; p.add(k); return k; }, hips = b('hips', root, 1), spine = b('spine', hips, .3), leftarm = b('leftarm', spine, .2), leftforearm = b('leftforearm', leftarm, .3); return { root, knochen: { hips, spine, leftarm, leftforearm } }; }
const DT = 1 / 60;
test('Ein Haltungssprung laeuft weich aus und endet genau in der neuen Haltung', () => {
  const S = fluss(), v = figur(), arm = v.knochen.leftarm, zu = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.8); let alt = arm.quaternion.clone(), gross = 0;
  for (let i = 0; i < 40; i++) { S.vorher(v); if (i >= 5) arm.quaternion.copy(zu); S.nachher(v, DT, .2); gross = Math.max(gross, arm.quaternion.angleTo(alt)); alt = arm.quaternion.clone(); }
  assert.ok(gross < .35, 'groesster Schritt ' + gross); assert.ok(alt.angleTo(zu) < .001);
});
test('Gleichmaessige Bewegung bleibt unveraendert', () => {
  const S = fluss(), v = figur(), arm = v.knochen.leftarm, q = new T.Quaternion(); for (let i = 0; i < 60; i++) { S.vorher(v); q.setFromAxisAngle(new T.Vector3(1, 0, 0), .8 * Math.sin(i * .12)); arm.quaternion.copy(q); S.nachher(v, DT, .2); assert.ok(arm.quaternion.angleTo(q) < 1e-6); }
});
test('vorher() stellt die echte Haltung wieder her', () => {
  const S = fluss(), v = figur(), arm = v.knochen.leftarm, zu = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 1.2); S.nachher(v, DT, .2); S.nachher(v, DT, .2); arm.quaternion.copy(zu); S.nachher(v, DT, .2); assert.ok(arm.quaternion.angleTo(zu) > .5); S.vorher(v); assert.ok(arm.quaternion.angleTo(zu) < 1e-6);
});
test('Aufstehen: wird die Wurzel versetzt, bleibt das Becken in der Welt stehen', () => {
  const S = fluss(), v = figur(), h = v.knochen.hips, p = new T.Vector3(); h.position.set(3, .2, 1); v.root.updateMatrixWorld(true); S.nachher(v, DT, .2); S.nachher(v, DT, .2); S.vorher(v); v.root.position.set(3, 0, 1); h.position.set(0, .2, 0); S.nachher(v, DT, .2); v.root.updateMatrixWorld(true); h.getWorldPosition(p); assert.ok(Math.hypot(p.x - 3, p.z - 1) < .02, p.toArray().join());
});
const feind = (art) => ({ typ: { art }, pos: new T.Vector3(), vel: new T.Vector3(), facing: 0 });
test('Anlauf und Bremsweg je Typ, der Flinke ist schneller als der Brecher', () => {
  const S = fluss(), zeit = (art) => { const e = feind(art); let n = 0; do { S.bild++; e.vel.set(0, 0, 5); S.masse(e, DT); n++; } while (e.vel.z < 4.99 && n < 200); return n; }; assert.ok(zeit('flink') >= 8); assert.ok(zeit('brecher') > zeit('flink') * 1.8); assert.ok(zeit('brecher') < 40);
});
test('Beim Bremsen rutscht niemand in den Helden', () => {
  for (const art of ['brecher', 'stuermer', 'flink']) { const S = fluss(), e = feind(art), ziel = new T.Vector3(0, 0, 6); for (let i = 0; i < 300; i++) { S.bild++; e.vel.set(0, 0, 6 - e.pos.z > 1.9 ? 6 : 0); S.masse(e, DT, ziel); e.pos.z += e.vel.z * DT; } assert.ok(6 - e.pos.z > .8, art + ' ' + e.pos.z); assert.ok(Math.abs(e.vel.z) < .01); }
});
test('Der Blick dreht mit Schwung und kommt an', () => {
  const S = fluss(), e = feind('schlaeger'); S.bild++; S.blick(e, DT, 15); e.facing = 2.6; let alt = 0, a = 0; for (let i = 0; i < 60; i++) { S.bild++; const y = S.blick(e, DT, 15); a = Math.max(a, Math.abs(y - alt)); alt = y; } assert.ok(a < .3, 'Schritt ' + a); assert.ok(Math.abs(alt - 2.6) < .01);
});
test('Verschieben gleitet, das Bild springt nicht', () => {
  const S = fluss(), v = figur(), e = feind('schlaeger'); for (let i = 0; i < 40; i++) { S.bild++; S.vorher(v); if (i === 10) e.pos.x += .15; v.root.position.copy(e.pos); S.nachher(v, DT, .2); const vor = v.root.position.x; S.platz(e, v, DT); if (i === 10) assert.ok(v.root.position.x < .06, String(v.root.position.x)); void vor; } assert.ok(Math.abs(v.root.position.x - .15) < .01);
});
test('Eingebunden vor game.js', () => { const h = lies('index.html'); assert.ok(h.indexOf('fluss.js?v=') > 0 && h.indexOf('fluss.js?v=') < h.indexOf('game.js?v=')); });
