/* Prüfungen zu 3.9: Baustoffe, Räume, Schaden je Kraft, Einsturz, Rauch, Autoteile */
const test = require('node:test'), assert = require('node:assert/strict'), T = require('three');
const B = require('../bruch39.js'), G = require('../gewalt39.js'), S = require('../schrott39.js'), RAUCH = require('../rauch39.js'), { CITY_DYNAMIK: D } = require('../dynamik224.js');
const V = (...a) => new T.Vector3(...a), haus = (o) => ({ x: 0, z: 0, w: 14, d: 14, h: 40, ...o });
const flaeche = (g) => { const p = g.attributes.position, a = V(), b = V(), c = V(); let s = 0; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); s += b.cross(c).length() / 2; } return s; };

test('Jeder Haustyp hat eigene Baustoffe, Ziegel bricht anders als Glas und Beton', () => {
  const n = (m) => B.bauart(haus({ modell: m })).name;
  assert.equal(n('Brownstone_Lowrise_1'), 'ziegel'); assert.equal(n('Turm_0'), 'glas'); assert.equal(n('Turm_1'), 'kalkstein'); assert.equal(n('Downtown_Brutal_1'), 'sichtbeton'); assert.equal(n('Downtown_ModernOffice_2'), 'beton'); assert.equal(n('Downtown_PublicBuilding_1'), 'sandstein');
  for (const b of Object.values(B.BAU)) { assert.ok(b.farben.length >= 5); assert.ok(b.zaeh > .5 && b.zaeh < 1.6); }
});
test('Räume passen zum Haus: kein Hotelbett im Büroturm, keine Lobby im Dachgeschoss', () => {
  for (let i = 0; i < 60; i++) for (let e = 1; e < 14; e++) {
    assert.ok(B.RAEUME.buero.includes(B.raumArt(haus({ modell: 'Downtown_ModernOffice_1' }), i, e))); assert.ok(B.RAEUME.wohnung.includes(B.raumArt(haus({ modell: 'Brownstone_FlatFacade_1', art: 'WOHN' }), i, e))); assert.ok(!['lobby', 'rezeption', 'laden'].includes(B.raumArt(haus({ modell: 'Turm_2' }), i, e)));
  }
  const unten = new Set(); for (let i = 0; i < 80; i++) unten.add(B.raumArt(haus({ modell: 'Brownstone_Lowrise_1', art: 'MISCHUNG' }), i, 0)); assert.deepEqual([...unten].sort(), ['buchladen', 'cafe', 'kleidung', 'laden', 'werkstatt']);
  assert.equal(B.raumArt(haus({ modell: 'Turm_0', art: 'ZENTRUM' }), 5, 0), 'lobby');
  const h = haus({ modell: 'Turm_3', art: 'MISCHUNG' }); assert.equal(B.raumArt(h, 7, 4), B.raumArt(h, 7, 4));
});
test('Alle Raumarten lassen sich in jeder Größe bauen und bleiben im Raum', () => {
  const arten = [...new Set(Object.values(B.RAEUME).flat().concat('lobby', 'rezeption'))]; assert.ok(arten.length >= 20);
  for (const a of arten) for (const [W, tiefe] of [[2.5, 2.2], [4.4, 4.2], [8.2, 6.8]]) {
    let n = 0, moebel = 0; B.zimmer((x, y, z, b, h, t, f, o) => { n++; for (const q of [x, y, z, b, h, t]) assert.ok(Number.isFinite(q), a); assert.ok(b > 0 && h > 0 && t > 0, a); assert.ok(z + t / 2 < .35 && z - t / 2 > -tiefe - .3, a + ' Tiefe ' + z); assert.ok(y + h / 2 < 3.6, a + ' Höhe'); if (o && o.satz) { moebel++; assert.ok(Math.abs(x) < W / 2 + .5, a + ' Breite ' + x + ' in ' + W); } }, a, W, tiefe, 3.32, 11); assert.ok(n > 6 && (moebel > 0 || a === 'hotelflur' && tiefe < 2.5), a);
  }
});
test('Der Einsturz dauert bei hohen Häusern länger und kündigt sich an', () => {
  let alt = 0; for (const H of [12, 20, 40, 60, 90]) { const a = B.ablauf(H, B.haufenHoehe(H)); assert.ok(a.vor >= .7 && a.vor <= 1.7); assert.equal(a.weg(a.vor * .9), 0); assert.ok(a.ende > alt); alt = a.ende; assert.ok(a.ende < 9); assert.ok(Math.abs(a.weg(a.ende) - a.ziel) < .6); }
  assert.ok(B.haufenHoehe(90) > B.haufenHoehe(20) * 2); assert.ok(B.haufenHoehe(200) < 6);
});
test('Der obere Block sackt als Ganzes, kein Geschoss steigt oder schwebt', () => {
  const h = haus({ modell: 'Turm_1' }), etagen = []; for (let i = 0; i < 8; i++) { const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(14, 5, 14), new T.MeshBasicMaterial())); g.position.y = 2.5 + i * 5; etagen.push({ segment: g, y: g.position.y, h: 5 }); }
  const s = B.sturz(T, etagen, { h, i: 3, spar: true, lehne: { x: 1, z: 0 }, kipp: .12 }); let vor = etagen.map((e) => e.segment.position.y), weg = 0;
  for (let t = 0; t < s.ende + .1; t += 1 / 30) { s.fall(t); etagen.forEach((e, i) => { if (e.weg) return; assert.ok(e.segment.position.y <= vor[i] + .12, `Geschoss ${i} bei ${t.toFixed(2)}`); vor[i] = e.segment.position.y; }); const n = etagen.filter((e) => e.weg).length; assert.ok(n >= weg); weg = n; for (let i = 1; i < 8; i++) if (!etagen[i].weg && !etagen[i - 1].weg) assert.ok(etagen[i].segment.position.y > etagen[i - 1].segment.position.y - .01); }
  assert.equal(weg, 8); assert.ok(s.kisten.every((k) => k.h > 0 && k.h < 6)); assert.ok(etagen[7].segment.position.x >= 0);
});

function stadt(modell, h = 40, extra = {}) {
  const szene = new T.Scene(), m = new T.Mesh(new T.BoxGeometry(14, h, 14, 7, Math.round(h / 3.5), 7), new T.MeshStandardMaterial({ name: 'Beton' })); m.position.y = h / 2; szene.add(m); m.updateMatrixWorld();
  const koll = { x0: -7, x1: 7, z0: -7, z1: 7, h }, H = { x: 0, z: 0, w: 14, d: 14, h, koll, modell }, welt = new Set([koll]); const st = D.stadt(T, { szene, seed: 3, haeuser: [H], modell: () => m, frei() {}, details() {}, alarm() {}, sicht() {}, spar: () => true, add: (c) => welt.add(c), entferne: (c) => welt.delete(c), einsturz() {}, trifft: () => 1, boden: () => 0, ...extra });
  const log = { strom: 0, brand: 0, brocken: 0, staub: 0 }, g = G(T, { szene, stadt: { ...st, suche: st.suche, liste: st.liste, haut: () => [], scheiben39: (h, s, q, r, n) => Array.from({ length: n }, (_, i) => ({ q: V(i - 2, q.y, 7), weg: i })) }, haeuser: () => [H], bauart: B.bauart, nutzung: B.nutzung, spar: () => false, strom: () => log.strom++, brand: () => log.brand++, rauch: () => ({ brocken: (q, v, w) => { log.brocken += w.n; }, staub: () => log.staub++, rieseln() {}, papier() {} }) });
  return { st, g, H, m, welt, log };
}
/* Ohne Leinwand kein Rissbild: Spuren werden in den Prüfungen ausgelassen */
const still = { ohneSpur: true };
test('Jede Kraft wirkt anders: Fels bricht sofort durch, Fäuste erst nach vielen Schlägen, Pfeile nie', () => {
  const hiebe = (art, k = 1) => { const { g } = stadt('Turm_0'); let n = 0; while (n < 60) { n++; const r = g.schlag(V(0, 14, 7.1), art, k, still); if (r && r.loch) return n; } return n; };
  assert.equal(hiebe('fels'), 1); assert.equal(hiebe('kern'), 1); const faust = hiebe('faust'); assert.ok(faust > 5 && faust < 12, 'Faust ' + faust); assert.equal(hiebe('pfeil'), 60); assert.ok(hiebe('speer') < faust); assert.ok(hiebe('blitz') > hiebe('speer'));
});
test('Oben am Haus entsteht ein Loch mit Raum dahinter, das Erdgeschoss bleibt heil', () => {
  const { st, g, m } = stadt('Turm_0'); const r = g.schlag(V(1, 21, 7), 'kern', 1, still); assert.equal(r.loch, 1); assert.equal(st.liste.size, 0); const f = [...st.flecken.values()][0]; assert.ok(f.gross > 2 && f.gross < 4.5); assert.ok(f.grund.children.some((c) => c.isInstancedMesh && c.name === 'Raum'));
  const strahl = (y) => new T.Raycaster(V(1, y, 9), V(0, 0, -1), 0, 3).intersectObject(m).length; assert.equal(strahl(21), 0); assert.ok(strahl(3) > 0); assert.ok(strahl(36) > 0);
});
test('Zäher Beton hält mehr aus als Ziegel', () => {
  const e = (modell) => { const { g } = stadt(modell); g.schlag(V(0, 14, 7), 'faust', 1, still); return [...g.konten.values()][0].e; }; assert.ok(e('Brownstone_Lowrise_1') > e('Downtown_Brutal_1') * 1.3);
});
test('Blitz schaltet den Strom ab und sprengt Scheiben nacheinander, nicht in einem Bild', () => {
  const { g, log } = stadt('Turm_0'); g.schlag(V(0, 15, 7), 'donner', 1, still); assert.equal(log.strom, 1); const n = g.scheiben.length; assert.ok(n >= 6); g.takt(.05); assert.equal(g.scheiben.length, n - 1); for (let i = 0; i < 120; i++) g.takt(1 / 60); assert.equal(g.scheiben.length, 0);
  const e = stadt('Turm_0'); e.g.schlag(V(0, 2, 12), 'emp', 1, still); assert.equal(e.log.strom, 1); assert.equal(e.st.liste.size + e.st.flecken.size, 0);
});
test('Raketen und der große Strahl legen Feuer, Fäuste und Fels nicht', () => {
  const brand = (art, n) => { const { g, log } = stadt('Turm_0'); for (let i = 0; i < n; i++) g.schlag(V(-5 + i * 3.5, 14 + 4 * (i % 3), 7), art, 1.2, still); return log.brand; }; assert.ok(brand('rakete', 4) >= 2); assert.ok(brand('kern', 2) >= 1); assert.equal(brand('fels', 4), 0); assert.equal(brand('faust', 8), 0);
});
test('Auch hohe Häuser ohne Turm-Modell stürzen ein, im Spiel ein Geschoss je Bild vorbereitet', () => {
  for (const [modell, h] of [['Downtown_PublicBuilding_1', 36], ['Downtown_Residential_3', 33], [undefined, 34], ['Turm_0', 88]]) {
    const { st, welt, H } = stadt(modell, h, { verteilt39: true }); let n = 0; while (!st.vorbereitung.length && n++ < 30) st.treffer(V(0, 1.5, 7), 1); assert.ok(n < 25, modell); assert.equal(st.liste.get(0).stufe, 4); const count = st.vorbereitung[0].count; for (let i = 0; i < count; i++) { st.takt(1 / 60); assert.equal(st.liste.get(0).stufe, 4); } st.takt(1 / 60); assert.equal(st.liste.get(0).stufe, 5);
    assert.ok(!welt.has(H.koll)); for (let i = 0; i < 700; i++) st.takt(1 / 60); assert.equal(st.stuerze.length, 0); assert.ok([...welt].some((c) => c.x0 < 0 && c.x1 > 0 && c.h > 1));
  }
});
test('Hohe Löcher überstehen einen Neustart', () => {
  const alt = global.localStorage; let daten; global.localStorage = { getItem: () => daten, setItem: (_, s) => { daten = s; } };
  try { const a = stadt('Turm_0'); a.g.schlag(V(1, 21, 7), 'kern', 1, still); const b = stadt('Turm_0'); assert.equal(b.st.flecken.size, 0); b.st.laden(); const f = [...b.st.flecken.values()]; assert.equal(f.length, 1); assert.ok(Math.abs(f[0].gross - [...a.st.flecken.values()][0].gross) < 1e-6); assert.ok(f[0].grund); } finally { global.localStorage = alt; }
});

test('Staubwelle breitet sich aus, zieht nicht durch Häuser und verfliegt', () => {
  const wand = (x) => x > 9 && x < 25, R = RAUCH(T, { szene: new T.Scene(), spar: () => false, boden: () => 0, haus: (x) => wand(x), kamera: () => new T.PerspectiveCamera() }); R.welle({ x: 0, y: 0, z: 0 }, { kraft: 1, hx: 4, hz: 4, dauer: 2 }); let max = 0;
  for (let i = 0; i < 120; i++) { R.takt(1 / 60); max = Math.max(max, R.zahl().schwaden); } assert.ok(max > 60 && max <= 620); assert.ok(R.dicht(-8, 2, 0) > 0); assert.equal(R.dicht(24, 2, 0), 0); for (let i = 0; i < 60 * 25; i++) R.takt(1 / 30); assert.equal(R.zahl().schwaden, 0); assert.equal(R.laeuft(), false);
});
test('Auf schwachen Geräten deutlich weniger Schwaden', () => {
  const n = (spar) => { const R = RAUCH(T, { szene: new T.Scene(), spar: () => spar, boden: () => 0, haus: () => false, kamera: () => new T.PerspectiveCamera() }); R.welle({ x: 0, y: 0, z: 0 }, { kraft: 1.3, dauer: 5 }); R.welle({ x: 9, y: 0, z: 0 }, { kraft: 1.3, dauer: 5 }); let m = 0; for (let i = 0; i < 400; i++) { R.takt(1 / 60); m = Math.max(m, R.zahl().schwaden); } return m; }; assert.ok(n(true) <= 200); assert.ok(n(false) > n(true) * 2);
});

test('Schnitt teilt ein Netz ohne Verlust an Fläche', () => {
  const g = new T.BoxGeometry(2, 1, 4, 6, 4, 9).toNonIndexed(), [rein, raus] = S.schnitt(T, g, [[[0, 0, 1], 1.1], [[0, -1, 0], -.2]]); assert.ok(Math.abs(flaeche(rein) + flaeche(raus) - flaeche(g)) < 1e-3); rein.computeBoundingBox(); assert.ok(rein.boundingBox.min.z > 1.0999 && rein.boundingBox.max.y < .2001); assert.equal(S.schnitt(T, g, [[[0, 0, 1], 9]]), null);
});
function wagen() {
  const m = new T.Group(), k = new T.Mesh(new T.BoxGeometry(1.8, 1.1, 4.6, 8, 6, 18).toNonIndexed().translate(0, .85, 0), new T.MeshBasicMaterial()); k.name = 'Body'; k.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(k.geometry.attributes.position.count * 3).fill(.6), 3)); m.add(k); const wheels = []; for (const z of [1.4, -1.4]) for (const x of [-.8, .8]) { const steer = new T.Group(), roll = new T.Mesh(new T.CylinderGeometry(.34, .34, .2), new T.MeshBasicMaterial()); steer.position.set(x, .34, z); steer.add(roll); m.add(steer); wheels.push({ steer, roll, front: z > 0 }); }
  Object.assign(m.userData, { collisionHull: { halfWidth: 1, halfLength: 2.3, roof: 1.5 }, cockpit: { belt: 1.0, a: .3, c: -.9 }, cityMotion: { wheels, radius: .34 } }); const szene = new T.Scene(); szene.add(m); const flug = []; return { m, k, szene, flug, c: { mesh: m, typ: { art: 'pkw' }, vx: 0, vz: 0 }, S: S(T, { WG: { flug, glas() {}, tuer: () => null }, szene, boden: () => 0, held: () => null, zeit: () => 0 }) };
}
test('Knautschzone: vorn wird der Wagen kürzer, hinten bleibt er heil, und es gibt eine Grenze', () => {
  const { m, k, S: s } = wagen(), ende = () => { k.geometry.computeBoundingBox(); return [k.geometry.boundingBox.max.z, k.geometry.boundingBox.min.z]; }; s.stauche(m, 1, .3, 0); let [v, h] = ende(); assert.ok(v < 2.2 && v > 1.8, 'vorn ' + v); assert.equal(+h.toFixed(4), -2.3); for (let i = 0; i < 12; i++) s.stauche(m, 1, .4, 0); [v] = ende(); assert.ok(v > 1.4, 'höchstens gut 60 cm: ' + v); assert.ok(s.akte(m).stauchV <= .621); assert.ok(k.geometry.attributes.position.array.every(Number.isFinite));
});
test('Stoßstange, Haube und Rad brechen ab, je genau einmal, und liegen in der Szene', () => {
  const { m, c, flug, szene, S: s } = wagen(); const ecken = () => m.children[0].geometry.attributes.position.count; assert.ok(s.teile.stossV(c, 12)); assert.equal(s.teile.stossV(c, 12), null); assert.ok(s.teile.haube(c, 18)); assert.equal(flug.length, 2); assert.ok(flug.every((f) => f.g.parent === szene)); assert.ok(m.children.some((q) => q.name === 'Schrott innen')); assert.ok(ecken() > 0);
  const i = s.radNah(m, .8, 1.4); assert.ok(s.radAb(c, i, 20)); assert.equal(s.radAb(c, i, 20), null); assert.equal(s.rollt.length, 1); assert.notEqual(s.radNah(m, .8, 1.4, .5), i); for (let j = 0; j < 60 * 12; j++) s.takt(1 / 60); const r = s.rollt[0]; assert.ok(Math.abs(r.kipp - Math.PI / 2) < .01, 'liegt am Ende flach'); assert.ok(r.g.position.y > 0 && r.g.position.y < .3); assert.ok(Math.hypot(r.g.position.x, r.g.position.z) > 2);
});
test('Leichte Rempler kosten keine Teile, harte schon', () => {
  const { c, flug, S: s, m } = wagen(); s.schlag(c, { x: 0, y: .7, z: 2.3 }, 5.5); for (let i = 0; i < 30; i++) s.takt(1 / 60); assert.equal(flug.length, 0); s.schlag(c, { x: 0, y: .7, z: 2.3 }, 18); for (let i = 0; i < 30; i++) s.takt(1 / 60); assert.ok(s.akte(m).teile.stossV && s.akte(m).teile.haube); assert.equal(s.arbeit.length, 0);
});
test('Nach der Explosion ist der Wagen ausgebrannt', () => {
  const { c, m, k, S: s } = wagen(); s.explodiert(c); s.explodiert(c); for (let i = 0; i < 60; i++) s.takt(1 / 60); assert.equal(s.zaehler.explosionen, 1); const f = k.geometry.attributes.color.array; assert.ok(Math.max(...f) < .35); assert.ok(s.akte(m).kohle);
});

/* Fahrphysik mit dem mitgelieferten Rapier */
const path = require('node:path'), P = require('../fahrphysik36.js'), rapier = (async () => { const R = await import('file://' + path.join(__dirname, '..', 'vendor/rapier-0.17.3.js')); await R.init(); return R; })();
const auto = (S, art, e = {}) => { const d = { pkw: { hb: 1.1, hl: 2.32, dach: 1.5, r: .35, x: .85, z: 1.36 }, bus: { hb: 1.3, hl: 4.8, dach: 2.7, r: .46, x: 1.05, z: 3 } }[art]; return S.auf({ art, hb: d.hb, hl: d.hl, dach: d.dach, x: 0, y: .02, z: 0, raeder: [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => ({ x: x * d.x, z: z * d.z, r: d.r })), ...e }); };
test('Eine Druckwelle wirft auch einen Wagen, der gerade erst einen Körper bekommen hat', async () => {
  const S = P.welt(await rapier, { boden: () => 0, nahe: () => [] }), k = auto(S, 'pkw'); k.tot = k.rollt = true; S.wurf(k, 5, 5, 0, 0, 0, -3); let hoch = 0, kipp = 1; for (let i = 0; i < 240; i++) { S.schritt(1 / 60); hoch = Math.max(hoch, k.p.y); kipp = Math.min(kipp, k.U[1]); } assert.ok(hoch > .9, 'hob nur ' + hoch); assert.ok(kipp < .3, 'kippte nur ' + kipp); assert.ok(k.p.x > 2); assert.ok(k.p.y > -.2 && k.p.y < 1.8); S.ende();
});
test('Rad ab: die Ecke sackt durch, der Wagen bremst und zieht zu dieser Seite', async () => {
  const fahrt = async (ab) => { const S = P.welt(await rapier, { boden: () => 0, nahe: () => [] }), k = auto(S, 'pkw', { vz: 14 }); S.hilfe = 0; if (ab) k.raeder[0].ab = true; for (let i = 0; i < 90; i++) S.schritt(1 / 60); const r = [k.vl, k.U[1], k.gier]; S.ende(); return r; }, heil = await fahrt(false), kaputt = await fahrt(true);
  assert.ok(kaputt[0] < heil[0] - 1, `Tempo ${kaputt[0]} gegen ${heil[0]}`); assert.ok(kaputt[1] < heil[1] - .001, 'steht nicht schief'); assert.ok(kaputt[1] > .9);
});
