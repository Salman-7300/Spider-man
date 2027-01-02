/* Prüfungen zu 3.10: Wucht, Großkampf, Entfesseln, Bosse in der Arena */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), T = require('three');
global.window = global.window || {}; for (const f of ['wucht310', 'schlacht310', 'entfesselt310', 'bossarena310']) require('../' + f + '.js');
const V = (...a) => new T.Vector3(...a), lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const leer = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : leer, apply: () => leer });
const gegner = (x, z, o = {}) => ({ pos: V(x, 0, z), vel: V(), hp: 100, hpMax: 100, dead: false, facing: 0, onGround: true, state: 'chase', target: 'player', typ: { groesse: 1, standfest: 0 }, hpBar: { g: { visible: true } }, visual: { root: new T.Group(), play() {}, marionette() {}, knochen: {} }, ...o });

/* ---------------- Wucht ---------------- */
function wucht(G, extra = {}) {
  const log = { start: [], schaden: [], ab: 0 }; const S = window.CITY_WUCHT310(T, { player: { pos: V() }, enemies: G, zeit: () => 1, brichAb: () => log.ab++, schaden: (e, n) => { log.schaden.push([e, n]); e.hp -= n; if (e.hp <= 0) e.dead = true; }, nieder: { start: (e, vx, vy, vz, a, f) => { log.start.push({ e, vx, vy, vz, f }); e.nieder = { S: { p: [V(), V()], v: [V()] }, ph: 0, t: 0 }; return true; }, ende: (e) => { e.nieder = null; } }, auto() {}, wand() {}, staub() {}, knall() {}, ...extra }); return { S, log };
}
test('Wer getroffen wird, hebt sofort ab, auch wenn er auf dem Boden steht', () => {
  const e = gegner(0, 2), { S, log } = wucht([e]); assert.equal(S.stoss(e, 0, 1, 12, 8), true); assert.equal(log.start.length, 1); assert.ok(log.start[0].vz > 9 && log.start[0].vy > 5); assert.equal(log.start[0].f.frei, true); assert.equal(log.ab, 1);
});
test('Kleine Schubser bleiben Schubser, schwere Gegner fliegen kürzer', () => {
  const a = gegner(0, 2), b = gegner(0, 2, { typ: { groesse: 1.35, standfest: .9 } }), { S, log } = wucht([a, b]); assert.equal(S.stoss(a, 0, 1, 4, 3), false); assert.equal(log.start.length, 0); assert.ok(S.leicht(a) > 1); assert.ok(S.leicht(b) < .7);
});
test('Der Koloss fällt nicht vom ersten Stoß, aber wenn genug zusammenkommt', () => {
  const k = gegner(0, 3, { typ: { koloss: true, groesse: 1.7, standfest: 1 } }), { S, log } = wucht([k]); S.flieg(k, 0, 4, 14); assert.equal(log.start.length, 0); assert.ok(k.staggerT > 0); for (let i = 0; i < 4; i++) S.flieg(k, 0, 4, 14); assert.equal(log.start.length, 1);
});
test('Eine Druckwelle erreicht die Hinteren später und trifft niemanden außerhalb', () => {
  const nah = gegner(0, 1), mitte = gegner(0, 7), weit = gegner(0, 30), { S, log } = wucht([nah, mitte, weit]); assert.equal(S.druck(V(), 12, 14, 7, 20), 2); assert.equal(log.start.length, 1); for (let i = 0; i < 20; i++) S.takt(1 / 60); assert.equal(log.start.length, 2); assert.equal(weit.hp, 100); assert.ok(nah.hp < mitte.hp);
});
test('Festgehaltene, Filmfiguren und Trainingsgegner fliegen nicht', () => {
  for (const o of [{ film: true }, { gehalten: true }, { finish: true }, { training: true }, { anWand: true }]) { const e = gegner(0, 2, o), { S, log } = wucht([e]); assert.equal(S.flieg(e, 0, 5, 12), false); assert.equal(log.start.length, 0); }
});

/* ---------------- Grosskampf ---------------- */
const schlacht = (o = {}) => window.CITY_SCHLACHT310(T, new Proxy({ player: { pos: V(), dead: false }, enemies: [], stand: () => ({}), szene: new T.Scene(), optik: (f) => f(), linien: new T.Texture(), ...o }, { get: (t, k) => k in t ? t[k] : leer }));
const planen = (() => { const alt = global.document; global.document = global.document || { createElement: () => new Proxy({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, append() {}, appendChild() {}, querySelector: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} } }), querySelectorAll: () => [] }, { get: (t, k) => k in t ? t[k] : leer, set: () => true }), head: { appendChild() {}, append() {} }, body: { appendChild() {}, append() {} }, getElementById: () => null }; let S; try { S = schlacht(); } finally { if (!alt) delete global.document; } return S; })();
test('Jede Stufe schickt genug Gegner und wird größer', () => {
  let alt = 0; for (let s = 1; s <= 9; s++) { const D = planen.stufeVon(s), L = planen.plan(s), n = L.reduce((a, l) => a + l.wer.length, 0); assert.equal(n, D.gesamt, 'Stufe ' + s); assert.ok(D.gesamt > alt); alt = D.gesamt; assert.ok(D.feld <= 24); }
});
test('So viele Kolosse wie angekündigt, keiner in Stufe 1, nicht gleich am Anfang', () => {
  for (let s = 1; s <= 8; s++) { const L = planen.plan(s), k = L.flatMap((l) => l.wer).filter((w) => w === 'koloss').length; assert.equal(k, planen.stufeVon(s).koloss, 'Stufe ' + s); if (s > 1) assert.ok(!L[0].wer.includes('koloss')); }
});
test('Die Trupps kommen auf verschiedene Arten', () => {
  const arten = new Set(planen.plan(3).map((l) => l.ein)); for (const a of ['lauf', 'seil', 'fenster', 'wall']) assert.ok(arten.has(a), a);
});

/* ---------------- Entfesseln ---------------- */
function entfesselt(held, G, extra = {}) {
  const P = { pos: V(), vel: V(), facing: 0, state: 'ground', onGround: true, iFrames: 0, attack: { kind: 'punch' }, hp: 100 }, log = { melde: [], schaden: 0 };
  const S = window.CITY_ENTFESSELT310(T, new Proxy({ player: P, enemies: G, szene: new T.Scene(), optik: (f) => f(), held: () => held, nein: () => null, gier: () => 0, boden: () => 0, trifft: () => 1, echt: () => 1 / 60, eingabe: () => null, wandBei: () => null, wackeln: () => 0, faden: () => ({ lege() {}, weg() {} }), hand: (v) => v.set(0, 1, 0), melde: (t) => log.melde.push(t), brichAb() {}, schaden: (e, n) => { e.hp -= n; log.schaden += n; }, flieg: () => true, nieder: { ende() {} }, kraft: () => new Proxy({}, { get: () => () => leer }), orkan: () => null, basalt: () => null, wagen: () => false, ...extra }, { get: (t, k) => k in t ? t[k] : leer })); return { S, P, log };
}
test('Ohne Gegner bleibt ein laufender Schlag, der Fokus und der Held, wie er war', () => {
  for (const h of ['haupt', 'kobalt', 'orkan', 'sehne']) { const { S, P, log } = entfesselt(h, []); assert.equal(S.start(), false, h); assert.ok(P.attack, h + ' verliert seinen Schlag'); assert.equal(S.an, null); assert.equal(log.melde.length, 1); }
});
test('SALTO packt Gegner und einen Boss, der gerade auf eigenen Füßen steht', () => {
  const G = [gegner(0, 4), gegner(3, 3), gegner(0, 6, { boss: true, hpMax: 900, hp: 900 })], wurf = []; const { S, P } = entfesselt('haupt', G, { bossPackbar: () => true, bossWurf: (e, x, y, z) => wurf.push([x, y, z]) }); assert.equal(S.start(), true); assert.equal(P.attack, null); assert.ok(G.every((e) => e.ein310 && e.ein310.mod === 'entfesselt'));
  for (let i = 0; i < 240 && S.an; i++) S.schritt(1 / 60); assert.equal(S.an, null); assert.equal(wurf.length, 1); assert.ok(Math.hypot(wurf[0][0], wurf[0][2]) > 8); assert.ok(G.every((e) => !e.ein310 && Number.isFinite(e.pos.x) && e.hp < e.hpMax));
});
test('Ist nur ein Boss da, den niemand packen kann, trifft ihn die Welle', () => {
  const b = gegner(0, 5, { boss: true, hpMax: 900, hp: 900 }), { S } = entfesselt('haupt', [b], { bossPackbar: () => false }); assert.equal(S.start(), true); assert.ok(!b.ein310); for (let i = 0; i < 240 && S.an; i++) S.schritt(1 / 60); assert.ok(b.hp < 900);
});
test('Alle fünf Helden haben einen großen Moment mit eigenem Namen', () => { const N = window.CITY_ENTFESSELT310.NAME; assert.deepEqual(Object.keys(N).sort(), ['basalt', 'haupt', 'kobalt', 'orkan', 'sehne']); assert.equal(new Set(Object.values(N)).size, 5); });

/* ---------------- Bosse ---------------- */
function arena(extra = {}) {
  const P = { pos: V(0, 0, 12), vel: V(), facing: 0, hp: 190, iFrames: 0, dead: false }, b = gegner(0, 0, { boss: true, bossName: 'ENFORCER', hp: 1000, hpMax: 1000, bossPhase: 0 }), G = [b], log = { melde: [], schaden: 0, horden: 0, held: 0 };
  const o = { player: P, enemies: G, szene: new T.Scene(), optik: (f) => f(), zeit: () => 1, film: () => false, leiste() {}, hud: () => false, boden: () => 0, trifft: () => 1, wandBei: () => null, koerper() {}, brichAb() {}, schaden: (e, n) => { e.hp -= n; log.schaden += n; }, melde: (t) => log.melde.push(t), sagt() {}, welt() {}, verstaerkung: () => { log.horden++; }, trifftHeld: () => { log.held++; }, heber: { nahe: () => null, takt() {} }, flieg() {}, druck() {}, wagen: () => false, bereit: () => false, leicht: () => 1, ...extra };
  const S = window.CITY_BOSSARENA310(T, new Proxy(o, { get: (t, k) => k in t ? t[k] : leer })); return { S, P, b, G, log };
}
const lauf = (A, n) => { for (let i = 0; i < n; i++) { A.S.fuehrt(A.b, 1 / 60); assert.ok(Number.isFinite(A.b.pos.x + A.b.pos.y + A.b.pos.z + A.b.facing), 'Ort oder Blick ungültig in Bild ' + i); } };
test('Rammstoß: steht der Held dicht davor, springt der Boss erst zurück', () => {
  const A = arena(); A.P.pos.set(0, 0, 3); A.S.fuehrt(A.b, 1 / 60); A.b.arena310.cd = 0; const arten = new Set(); let weit = 0; for (let i = 0; i < 400; i++) { lauf(A, 1); const k = A.b.arena310.akt; if (k) { arten.add(k.z); weit = Math.max(weit, A.b.pos.distanceTo(A.P.pos)); } } for (const z of ['zurueck', 'setzt', 'rennt', 'bremst']) assert.ok(arten.has(z), z); assert.ok(weit > 7);
});
test('Rammstoß gegen die Hauswand: danach ist er offen und nimmt mehr Schaden', () => {
  const A = arena({ wandBei: (x, y, z) => z > 9 ? { x, z: 9.5, nx: 0, nz: -1 } : null }); A.S.fuehrt(A.b, 1 / 60); A.b.arena310.cd = 0; lauf(A, 200); assert.ok(A.b.arena310.offen > 0 || A.log.schaden > 0); assert.ok(A.log.schaden >= 1000 * .03); A.b.arena310.offen = 1; assert.ok(A.S.faktor(A.b) > 1.2); A.b.arena310.offen = 0; assert.equal(A.S.faktor(A.b), 1);
});
test('Ein Boss läuft nicht in den U-Bahn-Schacht', () => {
  const A = arena({ boden: (x, z) => z > 5 ? -4.2 : 0 }); A.S.fuehrt(A.b, 1 / 60); A.b.arena310.cd = 0; A.P.pos.set(0, 0, 14); lauf(A, 400); assert.ok(A.b.pos.z <= 5.01 && A.b.pos.y > -.1, A.b.pos.toArray().join());
});
test('Geworfener Boss fliegt im Bogen, landet und ist danach offen', () => {
  const A = arena(); A.S.fuehrt(A.b, 1 / 60); assert.ok(A.S.packbar(A.b)); assert.equal(A.S.wirf(A.b, 10, 6, 0), true); assert.ok(!A.S.packbar(A.b)); let hoch = 0; for (let i = 0; i < 120; i++) { lauf(A, 1); hoch = Math.max(hoch, A.b.pos.y); } assert.ok(hoch > .6); assert.equal(A.b.pos.y, 0); assert.ok(A.b.pos.x > 4); assert.ok(A.b.arena310.offen > 0);
});
test('Die Prüferin REFLEX behält ihren eigenen Kampf', () => { const A = arena(); A.b.bossName = 'REFLEX'; assert.equal(A.S.fuehrt(A.b, 1 / 60), false); assert.equal(A.S.packbar(A.b), false); assert.equal(A.S.wirf(A.b, 9, 5, 0), false); });

/* ---------------- Einbau ---------------- */
test('Alle vier Bausteine sind vor game.js geladen und auf jedem Gerät erreichbar', () => {
  const h = lies('index.html'), g = lies('game.js'), i = (f) => h.indexOf('src="' + f + '.js?v='); for (const f of ['wucht310', 'schlacht310', 'entfesselt310', 'bossarena310']) assert.ok(i(f) > 0 && i(f) < i('game'), f);
  assert.match(h, /id="schlachtKnopf"/); assert.match(g, /case 'KeyL'/); assert.match(g, /id: 'tEntfesselt'/); assert.match(h, /CITY SWING <b>3\.1\d<\/b>/);
});
test('Jede eingebundene Datei ist gültiges JavaScript', () => {
  const vm = require('vm'), l = [...lies('index.html').matchAll(/<script src="([\w./-]+\.js)\?v=/g)].map((m) => m[1]); assert.ok(l.length > 60); for (const f of l) assert.doesNotThrow(() => new vm.Script(lies(f), { filename: f }), f);
});

/* ---------------- 3.13: Fernbeschuss hält niemanden mehr dauerhaft auf ---------------- */
test('Wer aus der Ferne getroffen wird, taumelt einmal und kämpft sich dann durch', () => {
  const P = { pos: V(), dead: false }, S = schlacht({ player: P }), e = gegner(0, 8, { staggerT: 0 }); S.an = { leute: [e] }; let steht = 0, durch = 0, n = 0; const dt = 1 / 60;
  for (let i = 0; i < 360; i++) { if (i % 12 === 0) { e.staggerT = Math.max(e.staggerT, .5); } S.standhaft(dt); n++; if (S.haeltStand(e)) durch++; if (e.staggerT <= .1) steht++; e.staggerT = Math.max(0, e.staggerT - dt); }
  assert.ok(steht / n > .6, 'handlungsfähig nur ' + (steht / n).toFixed(2)); assert.ok(durch > 200);
});
test('Im Nahkampf, bei Bossen, im Flug und außerhalb des Großkampfs bleibt alles wie bisher', () => {
  const P = { pos: V(), dead: false }, S = schlacht({ player: P }), nah = gegner(0, 2, { staggerT: 0 }), boss = gegner(0, 9, { boss: true, staggerT: 0 }), flug = gegner(0, 9, { nieder: { ph: 0 }, staggerT: 0, durch313: 2 }); S.an = { leute: [nah, boss, flug] };
  for (const e of [nah, boss, flug]) e.staggerT = .8; S.standhaft(1 / 60); assert.equal(nah.staggerT, .8); assert.equal(boss.staggerT, .8); assert.equal(flug.staggerT, .8); assert.equal(S.haeltStand(nah), false); assert.equal(S.haeltStand(boss), false); assert.equal(S.haeltStand(flug), false);
  const e = gegner(0, 9, { durch313: 2 }); S.an = null; assert.equal(S.haeltStand(e), false);
});
test('Endspurt: Die letzten Werfer geben den Abstand auf und kommen', () => {
  let frei = 0; const S = schlacht({ deckungWeg: () => { frei++; } }), typ = { art: 'werfer', fern: [8, 16], ringNah: 9, tempo: 4.8, groesse: .96, hp: 38 }, e = gegner(0, 12, { typ }), wirft = gegner(0, 12, { typ, warnT: .3 }), anderer = gegner(0, 4, { typ: { art: 'brecher', ringNah: 3 } });
  assert.equal(S.endspurt(e), true); assert.equal(e.typ.art, 'schlaeger'); assert.equal(e.typ.fern, undefined); assert.ok(e.typ.ringNah < 3); assert.equal(typ.art, 'werfer', 'der Bauplan bleibt'); assert.equal(frei, 1);
  assert.equal(S.endspurt(wirft), false, 'ein angesagter Wurf wird noch ausgeführt'); assert.equal(S.endspurt(anderer), false); assert.equal(S.endspurt(e), false);
});
