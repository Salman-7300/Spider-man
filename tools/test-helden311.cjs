/* Prüfungen zu 3.11: KOBALT packt zu, BASALT federt an der Hauswand ab */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), T = require('three');
global.window = global.window || {}; for (const f of ['packen311', 'aufprall311']) require('../' + f + '.js');
const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const leer = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : leer, apply: () => leer });
const gegner = (x, z, o = {}) => Object.assign({ pos: V(x, 0, z), vel: V(), hp: 100, dead: false, facing: 0, typ: { groesse: 1 }, hpBar: { g: { visible: true, position: V() } }, visual: { root: new T.Group() } }, o);

function kobalt(G, x = {}) {
  const log = { schaden: [], flieg: [], haus: [], boss: [], druck: [], popup: [] }, p = { pos: V(0, 2, 0), vel: V(), facing: 0, dead: false, iFrames: 0 }, K = { flug: true, u: 0, roll: 0, zeit: 0, sturz: null, dash: null };
  const o = { player: p, enemies: G, boden: () => 0, frei: () => true, popup: (t) => log.popup.push(t), brichAb() {}, halt() {}, ruck() {}, staub() {}, bruch() {}, schaden: (e, d) => { log.schaden.push([e, d]); e.hp -= d; if (e.hp <= 0) e.dead = true; },
    griff311: { wand: () => x.wand ? x.wand(p) : null, tiefe: () => 0, haus: (q, a, k, w) => { log.haus.push([a, k]); return { loch: x.loch || 0 }; }, bossPackbar: () => !!x.packbar, bossWurf: (e, ...v) => { log.boss.push(v); return true; }, flieg: (e, ...v) => { log.flieg.push([e, ...v]); return true; }, druck: (...a) => { log.druck.push(a); return 0; }, niederEnde() {}, ruf() {} } };
  const S = window.CITY_PACKEN311(T, K, o, { lebt: (e) => e && !e.dead && !e.gehalten, ziele: (n) => G.filter((e) => !e.dead).slice(0, n), ziel: () => ({ ort: V(0, 0, 30) }), funke() {}, blitz() {}, welle() {}, klang: leer });
  const schritt = (d, hebt, turbo) => { K.zeit += 1 / 60; const r = S.lenke(1 / 60, hebt, false, d, turbo); p.pos.addScaledVector(p.vel, 1 / 60); for (const e of G) if (e.ein310) S.fuehrt(e, 1 / 60); S.takt(1 / 60); return r; };
  const packe = () => { S.aktion('haken'); for (let i = 0; i < 60 && S.an && S.an.ph === 'hin'; i++) schritt(null); return !!(S.an && S.an.ph === 'hand'); };
  return { S, K, p, o, log, schritt, packe };
}
const mauer = (z, h = 40) => (p) => Math.abs(p.pos.z - z) < 2.6 ? { x: p.pos.x, z, nx: 0, nz: -1, h, col: {} } : null;

test('KOBALT fliegt hin, packt und trägt den Gegner vor sich', () => {
  const e = gegner(0, 7), { S, p, packe, schritt } = kobalt([e]); assert.equal(packe(), true); assert.equal(e.ein310.mod, 'pack311'); p.vel.set(0, 10, 0); for (let i = 0; i < 60; i++) { p.vel.set(0, 10, 0); schritt(null); } assert.ok(e.pos.y > 8 && Math.abs(e.pos.y - p.pos.y) < 1, 'hängt an der Hand'); assert.ok(e.pos.distanceTo(p.pos) < 1.4); assert.equal(S.zaehler.gepackt, 1);
});
test('Nur im Fliegen, nicht automatisch, und ohne Ziel passiert nichts', () => {
  const e = gegner(0, 3), a = kobalt([e]); for (let i = 0; i < 60; i++) a.schritt(null); assert.equal(a.S.an, null, 'nie von allein'); a.K.flug = false; assert.equal(a.S.aktion('haken'), null, 'am Boden bleibt es der Haken'); const b = kobalt([]); assert.equal(b.S.aktion('haken'), true); assert.equal(b.S.an, null); assert.equal(b.log.popup.length, 1);
});
test('Filmfiguren, Gefasste, Gegner in anderen Griffen und verschnürte lässt er in Ruhe', () => {
  for (const x of [{ film: true }, { policeCustody: true }, { gepackt: true }, { greift: true }, { ein310: { mod: 'entfesselt' } }, { webT: 3, webStufe: 3 }, { klon: true }, { training: true }]) { const a = kobalt([gegner(0, 3, x)]); a.S.aktion('haken'); assert.equal(a.S.an, null, JSON.stringify(x)); }
});
test('Gegen die Wand geflogen: Fassade bricht, Gegner klemmt, tot geht er dort nicht', () => {
  const e = gegner(0, 4, { hp: 20 }), a = kobalt([e], { wand: mauer(20) }); assert.ok(a.packe()); a.p.pos.y = 9; for (let i = 0; i < 90 && a.S.an.ph === 'hand'; i++) { a.p.vel.set(0, 0, 30); a.p.facing = 0; a.schritt({ x: 0, z: 1 }); } assert.equal(a.S.an.ph, 'wand'); assert.ok(a.log.haus.length >= 1 && a.log.haus[0][1] > .6); assert.equal(e.dead, false); assert.ok(e.hp >= 1);
  for (let i = 0; i < 60; i++) a.schritt({ x: 1, z: .2 }); assert.ok(a.S.zaehler.geschleift > 5, 'zieht ihn an der Wand entlang'); assert.ok(a.log.haus.length > 2, 'Spur in der Fassade'); assert.equal(a.S.an.ph, 'wand'); for (let i = 0; i < 20; i++) a.schritt({ x: 0, z: -1 }); assert.equal(a.S.an.ph, 'hand', 'weg von der Wand');
});
test('Schneller gegen die Wand heißt mehr Schaden am Haus', () => {
  const k = (v) => { const e = gegner(0, 4), a = kobalt([e], { wand: mauer(20) }); a.packe(); a.p.pos.y = 9; for (let i = 0; i < 200 && a.S.an.ph === 'hand'; i++) { a.p.vel.set(0, 0, v); a.schritt({ x: 0, z: 1 }); } return a.log.haus[0][1]; }; assert.ok(k(40) > k(20) && k(20) > k(9), [k(9), k(20), k(40)].join());
});
test('Oben loslassen: er fällt, und der Aufschlag hängt von der Höhe ab', () => {
  const fall = (h) => { const e = gegner(0, 4, { hp: 900 }), a = kobalt([e]); a.packe(); for (let i = 0; i < 20; i++) { a.p.pos.y = h; a.p.vel.set(0, 0, 0); a.schritt(null); } a.S.aktion('haken'); assert.equal(e.ein310, null); assert.ok(a.log.flieg[0][2] < -5, 'geht nach unten'); const v = e.hp; e.pos.y = .1; for (let i = 0; i < 30; i++) { a.S.takt(1 / 60); } return v - e.hp; }; const a = fall(10), b = fall(25); assert.ok(a > 20 && b > a * 2, a + ' / ' + b); assert.equal(fall(2), 0, 'von knapp über dem Boden tut es nicht weh');
});
test('Der Aufschlag reißt auch die anderen unten um', () => {
  const e = gegner(0, 4), a = kobalt([e]); a.packe(); for (let i = 0; i < 20; i++) { a.p.pos.y = 20; a.p.vel.set(0, 0, 0); a.schritt(null); } a.S.aktion('haken'); e.pos.y = 0; for (let i = 0; i < 30; i++) a.S.takt(1 / 60); assert.equal(a.log.druck.length, 1); assert.ok(a.log.druck[0][5].ohne.has(e));
});
test('Klick wirft ihn auf einen anderen Gegner', () => {
  const e = gegner(0, 4), z = gegner(12, 20), a = kobalt([e, z]); assert.ok(a.packe()); assert.equal(a.S.an.e, e); a.S.aktion('angriff'); assert.equal(a.S.an, null); const [, x, , zz] = a.log.flieg[0]; assert.ok(x > 5 && zz > 5, 'Richtung zum zweiten');
});
test('Mit G geht es gemeinsam in den Boden', () => {
  const e = gegner(0, 4, { hp: 300 }), a = kobalt([e]); a.packe(); a.p.pos.y = 15; assert.equal(a.S.aktion('griff'), true); assert.ok(a.K.sturz); const v = e.hp; a.S.boden(true); assert.ok(v - e.hp > 50); assert.equal(a.S.an, null); assert.equal(a.S.zaehler.einschlag, 1);
});
test('Bosse nur, wenn sie packbar sind, kürzer, und danach lange Pause', () => {
  const b = gegner(0, 4, { boss: true, hp: 900 }), nein = kobalt([b]); nein.S.aktion('haken'); assert.equal(nein.S.an, null); const a = kobalt([b], { packbar: true }); assert.ok(a.packe()); assert.ok(a.S.an.rest <= a.S.W.haltBoss); for (let i = 0; i < 60 * 5 && a.S.an; i++) a.schritt(null); assert.equal(a.S.an, null, 'sprengt den Griff'); assert.equal(a.log.boss.length, 1); assert.equal(a.log.flieg.length, 0); assert.ok(a.S.cd > 4);
});
test('Ende des Flugs oder K.o. des Helden gibt den Gegner frei', () => {
  const e = gegner(0, 4), a = kobalt([e]); a.packe(); a.K.flug = false; a.S.takt(1 / 60); assert.equal(a.S.an, null); assert.equal(e.ein310, null); assert.equal(a.log.flieg.length, 1, 'fällt als Körper herunter'); const f = gegner(0, 4), c = kobalt([f]); c.packe(); c.p.dead = true; c.S.takt(1 / 60); assert.equal(f.ein310, null);
});

/* ---------------- BASALT ---------------- */
function basalt(x = {}) {
  const log = { haus: [], flaeche: [], druck: [] }, p = { pos: V(0, 12, 0), vel: V(0, 0, 24), facing: 0, dead: false, iFrames: 0 }, K = { flug: true, flugT: 1, sturz: false, berg: null, ramme: null, riese: null, fels: { brocken() {} } }, kam = { gier: 0, neig: 0 }, tasten = {};
  const o = { player: p, enemies: [], ist: () => true, tasten, kam: () => kam, eingabe: () => x.ein || null, boden: () => 0, staub() {}, halt() {}, ruck() {}, wandTraegt: () => x.traegt, griff311: { wand: (a, b, c, r) => 20 - p.pos.z < r ? { x: p.pos.x, z: 20, nx: 0, nz: -1, h: x.h || 40, col: { da: 1 } } : null, tiefe: () => 0, haus: (q, a, k, w) => { log.haus.push([a, k, w && w.ohneLoch]); return { loch: 0 }; }, druck: (...a) => log.druck.push(a) } };
  const S = window.CITY_AUFPRALL311(T, K, o, { V, klemm: (v, a, b) => Math.max(a, Math.min(b, v)), zu: () => 0, flaeche: (...a) => log.flaeche.push(a), welle() {}, haltung() {} }, { splitter() {}, klang: leer });
  const flieg = () => { for (let i = 0; i < 120 && !S.an && !S.zaehler.kante; i++) { if (S.pruef(1 / 60)) break; p.pos.addScaledVector(p.vel, 1 / 60); } return !!S.an; }; return { S, K, p, log, kam, tasten, flieg };
}
test('BASALT fängt sich an der Wand ab und klettert danach weiter', () => {
  const a = basalt(); assert.ok(a.flieg()); assert.equal(a.p.vel.length(), 0); assert.equal(a.log.haus[0][2], true, 'beim Aufprall noch kein Loch'); const y = a.p.pos.y; let r; for (let i = 0; i < 90; i++) { r = a.S.schritt(1 / 60); if (r !== true) break; } assert.equal(r.klettern.da, 1); assert.ok(a.p.pos.y < y && a.p.pos.y > y - 2, 'rutscht ein Stück'); assert.ok(20 - a.p.pos.z > .4 && 20 - a.p.pos.z < .9, 'sitzt an der Wand');
});
test('Je schneller, desto stärker der Schaden', () => {
  const k = (v) => { const a = basalt(); a.p.vel.z = v; a.flieg(); return a.log.haus[0][1]; }; assert.ok(k(30) > k(18) && k(18) > k(10)); const r = basalt(); r.K.riese = { an: true }; r.flieg(); assert.ok(r.log.haus[0][1] > basaltKraft(24), 'Bergform trifft härter'); function basaltKraft(v) { return k(v); }
});
test('Langsam gegen die Wand, im Sturz oder bei löchriger Fassade: nichts davon', () => {
  for (const [n, f] of [['langsam', (a) => { a.p.vel.z = 5; }], ['Sturz', (a) => { a.K.sturz = true; }], ['Ramme', (a) => { a.K.ramme = {}; }]]) { const a = basalt(); f(a); assert.equal(a.flieg(), false, n); } assert.equal(basalt({ traegt: false }).flieg(), false);
});
test('Abstoßen geht von der Wand weg, auch wenn er hineinschaut, und bricht die Wand heraus', () => {
  const a = basalt(); a.flieg(); a.S.schritt(1 / 60); a.kam.gier = Math.PI; assert.equal(a.S.sprung(), true); assert.ok(a.p.vel.z < -4, 'weg von der Wand: ' + a.p.vel.z); assert.ok(a.p.vel.y > 15); assert.equal(a.S.an, null); assert.ok(!a.log.haus[1][2], 'jetzt darf ein Loch entstehen');
});
test('Knapp unter der Dachkante kommt er oben an', () => { const a = basalt({ h: 13.5 }); a.p.vel.y = 0; assert.equal(a.flieg(), false); assert.equal(a.S.zaehler.kante, 1); assert.ok(a.p.vel.y > 8); });
test('Brocken fallen später unten auf die Gegner', () => { const a = basalt(); a.flieg(); assert.equal(a.log.druck.length, 0); for (let i = 0; i < 60 * 3; i++) a.S.takt(1 / 60); assert.equal(a.log.druck.length, 1); });

/* ---------------- Verdrahtung ---------------- */
test('Module geladen, angeschlossen und erklärt', () => {
  const h = lies('index.html'), g = lies('game.js'), k = lies('kobalt.js'), b = lies('basalt.js'); assert.ok(h.indexOf('packen311.js') < h.indexOf('kobalt.js?') && h.indexOf('packen311.js') > 0); assert.ok(h.indexOf('aufprall311.js') < h.indexOf('basalt.js?') && h.indexOf('aufprall311.js') > 0);
  assert.match(g, /mod === 'pack311'/); assert.match(g, /griff311: GRIFF311/); assert.match(k, /PK\.lenke\(/); assert.match(k, /PK\.boden\(sturz\)/); assert.match(k, /R im Flug/); assert.match(k, /tHaken: 'Packen'/); assert.match(b, /AP\.pruef\(dt\)/); assert.match(b, /Gegen ein Haus springen/);
});
