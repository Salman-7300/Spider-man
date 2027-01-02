/* City Swing 3.6: echte Fahrphysik. Gerechnet wird mit dem mitgelieferten Rapier,
   geprueft wird Verhalten: Bremsweg, Regen, Kippen, Stoss, Rueckkehr in die Spur. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const T = require('three'), wurzel = path.join(__dirname, '..'), B = require('../fahrphysik36.js');
const rapier = (async () => { const R = await import('file://' + path.join(wurzel, 'vendor/rapier-0.17.3.js')); await R.init(); return R; })();
const MASS = { pkw: { hb: 1.1, hl: 2.32, dach: 1.5, r: .35, x: .852, z: 1.36 }, sport: { hb: 1.1, hl: 2.32, dach: 1.25, r: .35, x: .852, z: 1.36 }, lkw: { hb: 1.3, hl: 4.1, dach: 2.75, r: .46, x: 1.05, z: 2.8 }, rtw: { hb: 1.12, hl: 2.72, dach: 2.46, r: .41, x: .93, z: 1.7 } };
const dreh = (g) => [0, Math.sin(g / 2), 0, Math.cos(g / 2)];
function wagen(S, art, e = {}) { const d = MASS[art]; return S.auf({ art, hb: d.hb, hl: d.hl, dach: d.dach, x: 0, y: .02, z: 0, raeder: [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => ({ x: x * d.x, z: z * d.z, r: d.r })), ...e }); }
const lauf = (S, n, f) => { for (let i = 0; i < n; i++) { if (f && f(i) === false) return i; S.schritt(1 / 60); } return n; };
const welt = async (o = {}) => B.welt(await rapier, { boden: () => 0, nahe: () => [], ...o });
async function bremsweg(art, o, vor) { const S = await welt(o), k = wagen(S, art, { vz: 50 / 3.6 }); if (vor) vor(k); lauf(S, 2); const z = k.p.z; k.E.brems = 1; lauf(S, 600, () => k.vl > .3); const w = k.p.z - z, q = Math.abs(k.gier); S.ende(); return [w, q]; }

test('Jede Klasse steht ruhig und eben auf vier Raedern', async () => {
  for (const art of Object.keys(MASS)) { const S = await welt(), k = wagen(S, art); lauf(S, 180); assert.equal(k.kontakt, 4, art); assert.ok(Math.abs(k.p.y) < .03, art + ' Hoehe ' + k.p.y); assert.ok(k.U[1] > .9998, art + ' steht schief'); assert.ok(Math.hypot(k.v.x, k.v.z) < .05); S.ende(); }
});
test('Bremsweg aus 50 km/h ist echt: um neun Meter, bei Regen laenger, der Lkw braucht mehr', async () => {
  const [t] = await bremsweg('pkw'), [n] = await bremsweg('pkw', { nass: () => 1 }), [l] = await bremsweg('lkw'), [s] = await bremsweg('sport');
  assert.ok(t > 7.5 && t < 11, 'trocken ' + t); assert.ok(n > t * 1.2, 'nass ' + n); assert.ok(l > t * 1.2, 'Lkw ' + l); assert.ok(s < t, 'Sport ' + s);
});
test('Ein platter Reifen rechts zieht den Wagen beim Bremsen zur Seite, vier gesunde nicht', async () => {
  const ohne = { nass: () => 0 }, [, g0] = await bremsweg('pkw', ohne, (k) => { k.hilfe = 0; }), [, g1] = await bremsweg('pkw', ohne, (k) => { k.hilfe = 0; for (const r of k.raeder) if (r.x > 0) r.schaden = 1; });
  assert.ok(g0 < .01, 'zieht grundlos ' + g0); assert.ok(g1 > .03, 'kein Zug ' + g1);
});
test('Der Lkw kippt ohne Hilfe in der scharfen Kurve, mit Hilfe und als Pkw nicht', async () => {
  const kurve = async (art, hilfe) => { const S = await welt(), k = wagen(S, art, { vz: 20 }); S.hilfe = hilfe; let u = 1; lauf(S, 200, () => { k.E.gas = .6; k.E.lenk = 1; u = Math.min(u, k.U[1]); }); S.ende(); return Math.acos(Math.max(-1, Math.min(1, u))) * 57.3; };
  assert.ok(await kurve('lkw', 0) > 60); assert.ok(await kurve('lkw', 1) < 20); assert.ok(await kurve('pkw', 0) < 15); assert.ok(await kurve('sport', 0) < 12);
});
test('Handbremse blockiert nur hinten und bringt das Heck herum', async () => {
  const S = await welt(), k = wagen(S, 'sport', { vz: 15 }); let quer = 0, block = 0; lauf(S, 60, () => { k.E.lenk = 1; k.E.hand = true; quer = Math.max(quer, Math.abs(k.vq)); if (k.raeder.some((r) => r.block)) { block++; assert.ok(k.raeder.every((r) => !r.block || !r.vorn)); } });
  assert.ok(block > 20); assert.ok(quer > 5, 'rutscht nicht: ' + quer); assert.ok(Math.abs(k.gier) > 1); S.ende();
});
test('Mauer: Wucht wird gemeldet, niemand faehrt hindurch, auch nicht mit 150 km/h', async () => {
  for (const [art, v] of [['pkw', 14], ['pkw', 42], ['lkw', 18]]) { const S = await welt({ nahe: () => [{ x0: -40, x1: 40, z0: 20, z1: 20.4, y0: 0, h: 12 }] }), k = wagen(S, art, { z: 2, vz: v }); let w = 0; lauf(S, 240, () => { if (k.stoss) w = Math.max(w, k.stoss.wucht); }); assert.ok(k.p.z < 20.2, art + ' ' + v + ' steht bei ' + k.p.z); assert.ok(w > v * .6 && w < v * 1.5, art + ' ' + v + ' Wucht ' + w); S.ende(); }
});
test('Zwei Massen: der Lkw schiebt den Pkw weg, der Pkw den Lkw kaum', async () => {
  const quer = async (a, b) => { const S = await welt(), k = wagen(S, a, { vz: 15 }), m = wagen(S, b, { z: 14, q: dreh(Math.PI / 2) }); m.tot = m.rollt = true; lauf(S, 200, (i) => { if (i > 40) k.E.brems = 1; }); const w = Math.hypot(m.p.x, m.p.z - 14); S.ende(); return w; };
  const a = await quer('lkw', 'pkw'), b = await quer('pkw', 'lkw'); assert.ok(a > 8, 'Pkw verschoben ' + a); assert.ok(b < 1.5, 'Lkw verschoben ' + b);
});
test('Bordstein: mit 70 km/h darueber, ohne abzuheben oder zu haengen', async () => {
  const S = await welt({ boden: (x, z) => (z > 10 ? .18 : 0) }), k = wagen(S, 'pkw', { vz: 19.4 }); let u = 1, l = 0; lauf(S, 120, () => { u = Math.min(u, k.U[1]); l = Math.max(l, k.luft); }); assert.ok(k.p.z > 25); assert.ok(Math.abs(k.p.y - .18) < .05); assert.ok(u > .97); assert.ok(l < .2); S.ende();
});
test('Loch und Kaimauer: er bleibt oben und kommt aus eigener Kraft wieder weg', async () => {
  const loch = (x, z) => z > 12, S = await welt({ boden: (x, z) => (z > 12 ? -6 : 0), loch }), k = wagen(S, 'pkw', { vz: 18 }); lauf(S, 90, () => { k.E.gas = 1; }); assert.ok(k.p.y > -.3 && k.p.z < 12, 'gefallen: ' + k.p.y); k.E.gas = 0; k.E.brems = 1; const z = k.p.z; lauf(S, 150); assert.ok(k.p.z < z - 3, 'haengt an der Kante'); S.ende();
  const S2 = await welt({ boden: (x, z) => (z > 12 ? -6 : 0), loch }), q = wagen(S2, 'pkw', { z: 11 }); lauf(S2, 240); assert.ok(q.p.z < 10.5, 'ragt weiter ins Loch: ' + q.p.z); S2.ende();
});
test('144 Bilder je Sekunde fahren gleichmaessig und gleich weit wie 60', async () => {
  const weit = async (hz) => { const S = await welt(), k = wagen(S, 'pkw', { vz: 12 }), schritte = []; k.E.gas = .5; let z = k.p.z; for (let i = 0; i < hz * 2; i++) { S.schritt(1 / hz); schritte.push((k.p.z - z) * hz); z = k.p.z; } S.ende(); let ruck = 0; for (let i = 5; i < schritte.length; i++) ruck = Math.max(ruck, Math.abs(schritte[i] - schritte[i - 1])); return [z, ruck]; };
  const [a, ra] = await weit(60), [b, rb] = await weit(144), [c] = await weit(30); assert.ok(Math.abs(a - b) < .4, a + ' / ' + b); assert.ok(Math.abs(a - c) < .4); assert.ok(ra < .3 && rb < .3, 'Tempo springt von Bild zu Bild: ' + rb);
});
test('Kosten: ein Wagen zwischen vierzig Waenden braucht weniger als eine halbe Millisekunde je Bild', async () => {
  const w = Array.from({ length: 40 }, (_, i) => ({ x0: -30 + i * 1.5, x1: -29 + i * 1.5, z0: 40 + i % 5, z1: 41 + i % 5, y0: 0, h: 3 })), S = await welt({ nahe: () => w }), k = wagen(S, 'pkw'); lauf(S, 200, () => { k.E.gas = .3; k.E.lenk = .6; }); const t = performance.now(); lauf(S, 600); assert.ok((performance.now() - t) / 600 < .5); S.ende();
});

/* ---- Die Stadtseite: fahrwerk36.js mit nachgestellter Stadt ---- */
async function stadt(extra = {}) {
  const R = await rapier; global.window = global.window || global; window.CITY_PHYSIK237 = { R }; window.CITY_FAHRPHYSIK36 = B; delete require.cache[require.resolve('../fahrwerk36.js')]; require('../fahrwerk36.js');
  const log = [], P = { pos: new T.Vector3(0, 0, 0) }, szene = new T.Scene(), cars = [], ruf = (n) => (...a) => { log.push([n, ...a]); };
  const mesh = (x, z, g = 0) => { const m = new T.Group(); m.rotation.order = 'YXZ'; m.position.set(x, 0, z); m.rotation.y = g; const wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const steer = new T.Group(), roll = new T.Mesh(new T.BoxGeometry(.2, .7, .7)); steer.position.set(a * .85, .35, b * 1.36); steer.add(roll); m.add(steer); return { steer, roll, front: b > 0 }; }); m.userData = { cityMotion: { wheels, brake: { color: { setHex() {} } }, radius: .35 }, collisionHull: { halfWidth: 1.1, halfLength: 2.32, roof: 1.5 } }; szene.add(m); return m; };
  const F = { auto: null, wagen: [], treffer224: ruf('treffer'), verbeulen: ruf('beule'), nimm(c, g) { c.held = { v: 0, gier: g, dGier: 0, schaden: 0, lenk: 0 }; c.vx = c.vz = 0; c.mesh.rotation.set(0, g, 0); if (!cars.includes(c)) cars.push(c); F.wagen.push(c); return c; } };
  const o = { player: P, cars, park: [], szene, groundY: () => 0, wasser: () => false, schacht: () => false, nahe: () => [], raeder() {}, funken() {}, staub() {}, wackel() {}, hupe: ruf('hupe'), popupScreen: ruf('text'), alarm: ruf('alarm'), zeit: () => zeit.t, SFX: { crash() {}, blech() {} }, verkehrLos: ruf('los'), ...extra };
  const zeit = { t: 0 }, W = window.CITY_FAHRWERK36(T, o, { F, werte: () => ({ masse: 1, kraft: 9, vmax: 27 }), halb: () => [1.1, 2.32], knall: ruf('knall'), leute() {}, vergiss: ruf('vergiss') });
  const verkehr = (x, z, v = 0) => { const c = { typ: { art: 'pkw', laenge: 4.5, breite: 1.9 }, mesh: mesh(x, z), axis: 'z', lane: x, s: z, dir: 1, tempoJetzt: v }; cars.push(c); return c; };
  const eigen = (x, z, v = 0) => { const c = verkehr(x, z); F.nimm(c, 0); c.vz = v; F.auto = c; return c; };
  const E = { gas: 0, brems: 0, lenk: 0, hand: false }, lauf = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(i); zeit.t += 1 / 60; W.takt(1 / 60, E); P.pos.copy(F.auto ? F.auto.mesh.position : P.pos); } };
  return { W, F, o, cars, verkehr, eigen, E, lauf, log, mesh, P };
}
test('Auffahrunfall: Verkehr bekommt erst beim Treffer Masse und findet danach in seine Spur zurueck', async () => {
  const s = await stadt(), a = s.verkehr(.3, 14), c = s.eigen(0, 0, 13); s.lauf(6); assert.equal(s.W.hat(a), false, 'zu frueh geloest'); s.lauf(120, (i) => { if (i > 30) s.E.brems = 1; });
  assert.equal(s.W.zahl.befreit, 1); assert.ok(a.mesh.position.z > 16, 'nicht weggeschoben'); assert.ok(s.log.some((l) => l[0] === 'knall')); assert.ok(s.log.some((l) => l[0] === 'treffer' && l[1] === a)); assert.equal(a.schub.k36, true);
  s.lauf(500); assert.equal(s.W.hat(a), false, 'Koerper bleibt liegen'); assert.ok(!a.schub || !a.schub.k36, 'kehrt nicht zurueck'); assert.ok(c.k36);
});
test('Quer liegen geblieben: der Fahrer rangiert selbst zurueck in seine Spur', async () => {
  for (const [dx, g] of [[5, 1.7], [-4, 3], [3, -.9]]) {
    const s = await stadt(), a = s.verkehr(0, 0); s.P.pos.set(30, 0, 20); s.eigen(40, 60); a.mesh.position.set(dx, 0, 6); a.mesh.rotation.y = g; a.s = 6; a.schub = { x: 0, z: 0, d: 0, t: 9, k36: true }; s.W.liegt.push({ c: a, t: 0, n: 0 });
    let n = 0; while (a.schub && a.schub.k36 && n++ < 60 * 40) s.lauf(1); assert.ok(n < 60 * 34, 'braucht zu lange: ' + n / 60); assert.ok(Math.abs(a.mesh.position.x) < 1.7, 'neben der Spur ' + a.mesh.position.x); assert.ok(Math.abs(Math.atan2(Math.sin(a.mesh.rotation.y), Math.cos(a.mesh.rotation.y))) < .55); assert.equal(s.W.hat(a), false);
  }
});
test('Geparkter Wagen laesst sich wegschieben und gehoert danach zur Strasse', async () => {
  const s = await stadt(), kasten = { x0: -1.1, x1: 1.1, z0: 9.7, z1: 14.3, y0: 0, h: 1.5, parkAuto: true, klein: true }, p = { x: 0, z: 12, ry: 0, art: 'pkw', kasten };
  s.o.park.push(p); s.o.nahe = () => [kasten]; s.o.ausParken = (q) => { q.weg = true; kasten.h = -50; return { typ: { art: 'pkw', laenge: 4.5, breite: 1.9 }, mesh: s.mesh(q.x, q.z) }; };
  const c = s.eigen(.4, 0, 12); s.lauf(100, (i) => { if (i > 50) s.E.brems = 1; }); assert.equal(s.W.zahl.geparkt, 1); const g = s.F.wagen.find((x) => x !== c); assert.equal(g.ausPark, p); assert.ok(g.mesh.position.z > 14, 'steht noch bei ' + g.mesh.position.z); assert.ok(s.log.some((l) => l[0] === 'alarm'));
});
test('Umgekippt: Hinweis kommt, aufrichten stellt ihn auf die Raeder', async () => {
  const s = await stadt(), c = s.eigen(0, 0); s.lauf(5); c.k36.body.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true); c.k36.body.setTranslation({ x: 0, y: 1.6, z: 0 }, true); s.lauf(100); assert.ok(s.W.gekippt(c)); assert.ok(s.log.some((l) => l[0] === 'text' && /Umgekippt/.test(l[1]))); assert.equal(s.W.richteAuf(c), true); s.lauf(120); assert.equal(s.W.gekippt(c), false); assert.ok(Math.abs(c.mesh.position.y) < .05); assert.ok(Math.abs(c.mesh.rotation.z) < .03);
});
test('Einen liegenden Wagen richtet man von aussen auf', async () => {
  const s = await stadt(), c = s.eigen(0, 0); s.F.auto = null; s.lauf(80); c.held.gier = .4; c.mesh.rotation.set(0, .4, Math.PI / 2); c.mesh.position.y = 1; s.P.pos.set(2.6, 0, 0); assert.equal(s.W.liegtNah(), c); assert.equal(s.W.hilfAuf(c), true); s.lauf(200); assert.ok(Math.abs(c.mesh.rotation.z) < .03, 'steht schief ' + c.mesh.rotation.z); assert.ok(Math.abs(c.mesh.rotation.y - .4) < .1); assert.equal(s.W.liegtNah(), null); assert.equal(s.W.hat(c), false, 'Koerper bleibt');
});
test('Umsetzen von aussen (Mission, Taste R) gilt sofort, der Koerper folgt', async () => {
  const s = await stadt(), c = s.eigen(0, 0, 10); s.lauf(10); c.mesh.position.set(80, 0, -40); c.held.gier = 1.2; c.vx = c.vz = 0; s.lauf(30); assert.ok(Math.hypot(c.mesh.position.x - 80, c.mesh.position.z + 40) < .5); assert.ok(Math.abs(c.held.gier - 1.2) < .05);
});
test('Altes Modell gewaehlt oder kein Rapier: fahrwerk36 haelt sich heraus', async () => {
  const s = await stadt(), c = s.eigen(0, 0, 10); s.lauf(20); assert.ok(c.k36); s.W.modell = 'alt'; assert.equal(s.W.takt(1 / 60, s.E), false); assert.ok(!c.k36); assert.equal(c.mesh.rotation.z, 0);
  const s2 = await stadt(); window.CITY_PHYSIK237 = {}; assert.equal(s2.W.an(), false); assert.equal(s2.W.takt(1 / 60, s2.E), false);
});
test('Einsatzwagen und Fluchtwagen verlassen ihre Bahn nicht', async () => {
  const s = await stadt(), a = s.verkehr(0, 12); a.flucht = true; s.F.gerammt = (...q) => s.log.push(['gerammt', ...q]); s.eigen(0, 0, 14); s.lauf(80); assert.equal(s.W.hat(a), false); assert.ok(s.log.some((l) => l[0] === 'gerammt' && l[2] === a));
});
