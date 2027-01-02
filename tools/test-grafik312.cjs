'use strict';
/* 3.12: neue Karosserien, grosse Wagen, zwoelf Menschen, Raeume, Heldenspuren, Bildkette.
   Laedt die echten Module, keine Nachbauten. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), T = require('three');
const datei = (f) => path.resolve(__dirname, '..', f), lies = (f) => fs.readFileSync(datei(f), 'utf8'), V = (...a) => new T.Vector3(...a);
const ctx = new Proxy({}, { get: (o, k) => o[k] || (() => ({ addColorStop() {} })) });
const fenster = { THREE: T }, env = { window: fenster, THREE: T, document: { createElement: () => ({ getContext: () => ctx }) }, console };
for (const f of ['karosse', 'karosse312', 'gross312', 'wagen', 'city-visuals']) vm.runInNewContext(lies(f + '.js'), env, { filename: f });
const park = fenster.WEB_HERO_VISUALS, WG = fenster.CITY_WAGEN;
const dreiecke = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const gut = (g, n) => { for (const k of ['position', 'normal', 'color']) assert.ok(Array.prototype.every.call(g.attributes[k].array, Number.isFinite), n + ' ' + k); assert.ok(dreiecke(g) > 0, n + ' leer'); };
const innerhalb = (g, n, mehr = .30) => { const H = g.userData.collisionHull, b = new T.Box3(); for (const m of g.children) if (m.isMesh && /Body|Shell/.test(m.name)) b.expandByObject(m); assert.ok(b.max.x <= H.halfWidth + .09 && b.min.x >= -H.halfWidth - .09, n + ' breiter als der Stosskoerper ' + b.max.x + ' ' + H.halfWidth); assert.ok(b.max.z <= H.halfLength + .06 && b.min.z >= -H.halfLength - .06, n + ' laenger als der Stosskoerper'); assert.ok(b.min.y > .1 && b.min.y < .45, n + ' Bodenfreiheit ' + b.min.y); };

test('Alle 15 Pkw: gueltige Formen, innerhalb des Stosskoerpers, Platz ueber dem Sitz, leichte Fernform', () => {
  for (let i = 0; i < 15; i++) {
    const c = park.createCar(0x3a6f9c, i), S = c.userData.cockpit, body = c.getObjectByName('Body'); gut(body.geometry, 'Wagen ' + i); gut(c.getObjectByName('BrakeLights').geometry, 'Bremslicht ' + i); innerhalb(c, 'Wagen ' + i);
    if (!S.offen) assert.ok(S.roof - S.seat.y > .84, i + ' Kopffreiheit ' + (S.roof - S.seat.y));
    const f = body.geometry.userData.fernForm; assert.ok(f && dreiecke(f) < dreiecke(body.geometry) * .45, i + ' Fernform ' + (f && dreiecke(f)) + ' von ' + dreiecke(body.geometry));
    const licht = c.getObjectByName('LED') || c.children.find((m) => /LED|Licht/.test(m.name)); assert.ok(licht && dreiecke(licht.geometry) > 60, i + ' Scheinwerfer mit Linsen');
  }
});

test('Bei allen 15 Pkw liegt die Tuerverkleidung hinter dem Blech', () => {
  for (let i = 0; i < 15; i++) {
    const c = park.createCar(0x3a6f9c, i), t = WG.tuer(T, c, 'pkw', 1), innen = t.g.children.find((m) => m.name === 'Tuer-Innen'); assert.ok(innen, 'Verkleidung ' + i); innen.geometry.computeBoundingBox(); const aussen = innen.geometry.boundingBox.max.x + t.g.position.x;
    const ray = new T.Raycaster(); c.updateMatrixWorld(true); const blech = t.g.children.filter((m) => m !== innen && !m.userData.glas); for (const m of blech) m.material.side = T.DoubleSide; let n = 0;
    const b = innen.geometry.boundingBox; for (let u = .12; u < .95; u += .19) for (let v = .12; v < .95; v += .19) { const z = b.min.z + (b.max.z - b.min.z) * u + t.g.position.z, y = b.min.y + (b.max.y - b.min.y) * v; ray.set(V(3, y, z), V(-1, 0, 0)); const a = ray.intersectObject(innen)[0], h = ray.intersectObjects(blech)[0]; if (!a || !h) continue; n++; assert.ok(h.point.x > a.point.x + .005, `Wagen ${i}: Verkleidung ${a.point.x.toFixed(3)} vor Blech ${h.point.x.toFixed(3)}`); }
    assert.ok(n > 6, 'genug Messpunkte ' + n + ' ' + aussen);
  }
});

test('Bus: gueltige Haut, Gang und Tueren offen, neun Plaetze, Fernform', () => {
  const b = park.createBus({ art: 'bus', laenge: 9.5, breite: 2.4 }, 0x3b7a3f); for (const n of ['BusShell', 'BusTrim', 'BusGlass', 'BrakeLights', 'DaytimeLED', 'BusInterior']) { const m = b.getObjectByName(n); assert.ok(m, n); gut(m.geometry, n); } innerhalb(b, 'Bus'); assert.equal(b.userData.sitzplaetze.length, 9);
  for (const n of ['BusShell', 'BusTrim', 'BusInterior']) { const g = b.getObjectByName(n).geometry; assert.ok(g.userData.fernForm && dreiecke(g.userData.fernForm) < dreiecke(g) * .6, n + ' Fernform'); }
  b.updateMatrixWorld(true); const shell = b.getObjectByName('BusShell'); shell.material.side = T.DoubleSide; const ray = new T.Raycaster(V(0, 1.4, 4), V(0, 0, -1), 0, 7.5); assert.equal(ray.intersectObject(shell).length, 0, 'Gang frei');
  /* Vordertuer links: hinter dem Glas kein Blech */
  const [z0, z1] = b.userData.busTuer; for (const y of [.7, 1.2, 1.9]) { ray.set(V(-2, y, z0 + (z1 - z0) * .25), V(1, 0, 0)); ray.far = 1.2; assert.equal(ray.intersectObject(shell).length, 0, 'Tuer bei ' + y); }
  const t = WG.tuer(T, b, 'bus', -1); assert.ok(t.schiebe && t.g.children.some((m) => m.userData.glas), 'Tuer mit Glas'); assert.ok(t.griff[2] > z0 && t.griff[2] < z1);
  /* Zweiter Bus gleicher Farbe teilt sich die Formen */
  const c = park.createBus({ art: 'bus', laenge: 9.5, breite: 2.4 }, 0x3b7a3f); assert.equal(c.getObjectByName('BusTrim').geometry, park.createBus({ art: 'bus', laenge: 9.5, breite: 2.4 }, 0x3b7a3f).getObjectByName('BusTrim').geometry);
});

test('Laster und Rettungswagen: freie Sicht nach vorn, Koerperraum frei, Fernform', () => {
  for (const [n, g, name] of [['Laster', park.createTruck({ art: 'lkw', laenge: 8, breite: 2.3 }, 0x4a6f9c), 'Body'], ['Rettung', park.createAmbulance(), 'AmbulanceBody']]) {
    const body = g.getObjectByName(name), s = g.userData.fahrerSitz || g.userData.cockpit.seat; gut(body.geometry, n); g.updateMatrixWorld(true); body.material.side = T.DoubleSide;
    const H = g.userData.collisionHull, b = new T.Box3().setFromObject(body); assert.ok(b.max.z <= H.halfLength + .06 && b.max.x <= H.halfWidth + .09, n + ' passt in den Stosskoerper');
    const auge = s.y + .62 * (s.scale || 1), ray = new T.Raycaster(V(s.x, auge, s.z + .1), V(0, 0, 1), 0, 4); assert.equal(ray.intersectObject(body).length, 0, n + ' Sicht nach vorn');
    for (const dy of [.05, .35, .60]) { ray.set(V(s.x, s.y + dy, s.z - .2), V(0, 0, 1)); ray.far = .45; assert.equal(ray.intersectObject(body).length, 0, n + ' Blech im Fahrer'); }
    assert.ok(dreiecke(body.geometry.userData.fernForm) < dreiecke(body.geometry) * .5, n + ' Fernform'); assert.equal(g.userData.cityMotion.wheels.length, 4);
  }
});

test('Zwoelf Menschen: Datei da, Knochen, 52 Gesichtsbewegungen, unter 1,5 MB', () => {
  const groessen = new Set(); let namen = null, knochen = null;
  for (let i = 1; i <= 12; i++) {
    const b = fs.readFileSync(datei('assets/civilian' + (i === 1 ? '' : i) + '.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); assert.ok(b.length < 1.5e6, i + ' ' + b.length); groessen.add(b.length);
    const m = j.meshes.find((q) => q.extras && q.extras.targetNames && q.extras.targetNames.length === 52) || j.meshes.find((q) => q.primitives.some((p) => p.targets && p.targets.length === 52)); assert.ok(m, i + ' ohne Mimik'); const t = JSON.stringify(m.extras && m.extras.targetNames); namen = namen || t; assert.equal(t, namen, i + ' andere Namen');
    const k = j.skins[0].joints.map((q) => j.nodes[q].name.replace(/^mixamorig:?/i, '').toLowerCase()).filter((n) => /^(hips|spine|head|leftarm|rightarm|leftupleg|rightupleg|lefthand|righthand|leftfoot|rightfoot)$/.test(n)).sort().join(); knochen = knochen || k; assert.equal(k, knochen, i + ' andere Knochen'); assert.equal(k.split(',').length, 11);
  }
  assert.equal(groessen.size, 12, 'zwoelf verschiedene Dateien');
  const game = lies('game.js'), vorab = lies('vorab.js'); for (const i of [9, 10, 11, 12]) { assert.ok(game.includes(`civilian${i}: 'assets/civilian${i}.glb'`), 'Platz ' + i); assert.ok(vorab.includes('civilian' + i)); } assert.ok(game.includes("slot.startsWith('civilian')?'?v=31200'"), 'neue Versionsnummer, sonst bleibt die alte Figur im Zwischenspeicher');
});

test('Raeume und Spurenkarte liegen bei, gepackt und klein genug', () => {
  const ktx = Buffer.from([0xAB, 0x4B, 0x54, 0x58, 0x20, 0x32, 0x30, 0xBB]); for (const f of ['raeume1.ktx2', 'raeume2.ktx2']) { const b = fs.readFileSync(datei('assets/' + f)); assert.ok(b.subarray(0, 8).equals(ktx), f); assert.ok(b.length < 2e6, f + ' ' + b.length); }
  for (const f of ['raeume1.webp', 'raeume2.webp', 'raeume-t.webp', 'held312.webp']) { const b = fs.readFileSync(datei('assets/' + f)); assert.equal(b.toString('ascii', 8, 12), 'WEBP', f); }
});

test('Kampfspuren: voller Anzug sauber, Schaden waechst mit verlorenem Leben und heilt langsam', () => {
  const w = { THREE: T }; vm.runInNewContext(lies('held312.js'), { window: w, THREE: T, console }, { filename: 'held312' }); const H = w.CITY_HELD312(T);
  for (let i = 0; i < 60; i++) H.takt(1 / 60, 1, 0, 0); assert.equal(H.stand(), 0);
  const nach = (l, n) => { for (let i = 0; i < n; i++) H.takt(1 / 60, l, 0, 0); return H.stand(); }; const a = nach(.7, 120), b = nach(.35, 120), c = nach(.1, 120); assert.ok(a > .1 && b > a + .2 && c > b + .2 && c <= 1, [a, b, c].join());
  const d = nach(1, 60); assert.ok(d < c && d > .4 * c, 'heilt nicht schlagartig ' + d); nach(1, 1200); assert.ok(H.stand() < .01);
  const alt = { THREE: T, location: { search: '?held=alt' } }; vm.runInNewContext(lies('held312.js'), { window: alt, THREE: T, console }); assert.equal(alt.CITY_HELD312(T), null, 'Schalter zurueck');
});

test('index.html laedt die neuen Module in der richtigen Reihenfolge, jede Datei ist da', () => {
  const html = lies('index.html'), L = [...html.matchAll(/<script src="([^"?]+)\?v=(\d+)"/g)].map((m) => [m[1], +m[2]]), ort = (f) => { const i = L.findIndex((q) => q[0] === f); assert.ok(i >= 0, f + ' fehlt'); return i; };
  for (const [f] of L) assert.ok(fs.existsSync(datei(f)), f);
  assert.ok(ort('karosse.js') < ort('karosse312.js') && ort('karosse312.js') < ort('gross312.js') && ort('gross312.js') < ort('city-visuals.js')); assert.ok(ort('held312.js') < ort('helden.js')); assert.ok(ort('bild312.js') < ort('game.js') && ort('laden312.js') < ort('game.js'));
});
