/* Faehigkeitenbaum: Levelkurve, Raenge, Pruefungen, Umstieg alter Staende, Umlernen. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const W = path.resolve(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8');
function bau(prog) {
  class Leer { constructor() { this.position = this.rotation = this.scale = { set() {}, setScalar() {}, copy() {} }; this.children = []; } add() {} set() {} } const T = new Proxy({}, { get: () => Leer }), win = {}; vm.runInNewContext(lies('koennen.js'), { window: win, Math, JSON, Object, console });
  const PROG = Object.assign({ heldStand: {}, skills: {}, fertigkeitspunkte: 0 }, prog), h = { jetzt: 'kobalt', rang: 0 }, still = () => {};
  const C = win.CITY_KOENNEN(T, { player: { pos: {}, hp: 50 }, enemies: [], szene: { add() {} }, prog: () => PROG, jetzt: () => h.jetzt, name: (n) => n, farbe: () => '#fff', offenHeld: () => true, kraft: () => null, zeit: () => 0, kamera: still, boden: () => 0, popup: still, merken: still, sofort: still, hpMax: () => 100, epFaktor: () => 1, netzen: still, rang: () => h.rang, laeuft: () => false, gesperrt: () => false, ruhig: () => true, klang: still, pause: still });
  return { C, PROG, h };
}
const summe = (C, n) => { let e = 0; for (let i = 1; i < n; i++) e += C.brauch(i); return e; };

test('Level: der Anfang geht schnell, danach braucht jedes mehr', () => {
  const { C } = bau(); for (let n = 1; n < C.HOECHST - 1; n++) assert.ok(C.brauch(n + 1) > C.brauch(n)); assert.ok(C.brauch(1) <= 500); assert.ok(summe(C, 8) > 7000, 'Level 8 zu frueh'); assert.ok(summe(C, 20) > 55000); assert.ok(summe(C, C.HOECHST) > 300000);
});
test('Jeder Rang ist mit den Teilen darunter erreichbar, Voraussetzungen liegen nicht hoeher', () => {
  const { C } = bau(); for (const h in C.BAUM) C.BAUM[h].zweige.forEach((_, z) => { const l = C.BAUM[h].teile.filter((t) => t.z === z); for (const t of l) { assert.ok(C.RANG[t.r], h + '/' + t.id); const unten = l.filter((q) => q.r < t.r).reduce((a, q) => a + (q.stufen || 1) * (q.kosten || 1), 0); assert.ok(unten >= C.RANG[t.r].p, h + '/' + t.id + ' braucht ' + C.RANG[t.r].p + ', darunter liegen nur ' + unten); if (t.braucht) { const v = l.find((q) => q.id === t.braucht); assert.ok(v && v.r <= t.r, h + '/' + t.id); } if (t.taste) assert.ok(t.r >= 3 && t.lv >= 8, h + '/' + t.id + ' ist zu frueh zu haben'); } });
});
test('Eine Kraft braucht Punkte im Zweig, Level und Pruefung', () => {
  const { C, PROG } = bau(); assert.strictEqual(C.punkte(), 1); assert.match(C.darf('kobalt', 'drohne'), /erst 6 Punkte/); PROG.heldStand.kobalt.ep = summe(C, 9);
  for (const id of ['sensoren', 'sensoren', 'sensoren', 'kuehlung', 'ladung', 'ladung']) assert.ok(C.kaufe('kobalt', id), id); assert.strictEqual(C.darf('kobalt', 'drohne'), 'Prüfung läuft'); assert.ok(!C.kaufe('kobalt', 'drohne')); for (let i = 0; i < 30; i++) C.ko(); assert.strictEqual(C.darf('kobalt', 'drohne'), null); assert.ok(C.kaufe('kobalt', 'drohne')); assert.strictEqual(C.hat('drohne'), 1); assert.strictEqual(C.punkte(), 1);
});
test('Umlernen gibt alles zurueck, Pruefungen bleiben', () => {
  const { C, PROG } = bau(); C.level(); PROG.heldStand.kobalt.ep = summe(C, 9); C.kaufe('kobalt', 'linse'); C.ko(); assert.ok(C.umlernen('kobalt')); assert.strictEqual(C.punkte(), 9); assert.strictEqual(PROG.heldStand.kobalt.pr.ko, 1);
});
test('Alter Stand: Erfahrung bleibt, Punkte kommen zurueck, das Alte liegt gesichert daneben', () => {
  const { C, PROG, h } = bau({ heldStand: { kobalt: { ep: 30000, s: { drohne: 1, linse: 2 } }, haupt: { ep: 9000, s: { spuersinn: 1 } } }, skills: { zipweite: 1 }, fertigkeitspunkte: 3 });
  assert.ok(C.umgestiegen); assert.strictEqual(PROG.heldStand.kobalt.ep, 30000); assert.strictEqual(C.hat('drohne', 'kobalt'), 0); assert.strictEqual(PROG.heldStandAlt.kobalt.s.linse, 2); assert.strictEqual(PROG.heldStandAlt.skills.zipweite, 1); assert.strictEqual(C.level('kobalt').n, 14); h.rang = 9; assert.strictEqual(C.punkte('haupt'), 1 + C.level('haupt').n - 1 + 9);
  const zwei = bau(JSON.parse(JSON.stringify(PROG))); assert.ok(!zwei.C.umgestiegen, 'der Umstieg darf nur einmal laufen');
});
test('Die Fertigkeiten des Haupthelden wirken ueber PROG.skills und passen zu den Stufen in game.js', () => {
  const { C, PROG } = bau(); PROG.heldStand.haupt.ep = summe(C, 6); C.kaufe('haupt', 'zipweite'); C.kaufe('haupt', 'zipweite'); assert.strictEqual(PROG.skills.zipweite, 2); const g = lies('game.js'); for (const t of C.BAUM.haupt.teile) if (t.alt) { const m = g.match(new RegExp('  ' + t.id + ": \\{ zweig: '\\w+', name: '[^']+', stufen: (\\d), wert: \\[([^\\]]+)\\]")); assert.ok(m, t.id); assert.strictEqual(+m[1], t.stufen); assert.strictEqual(m[2].split(',').length, t.stufen + 1); }
});

test('Taste 4 nutzt die alten Freischaltungen auch nach einem Neustart', () => {
  const { PROG } = bau();
  const pruefe = { haupt:['spuersinn','Spürsinn'], orkan:['auge','Sturmzug'], basalt:['horcht','Felswall'], kobalt:['drohne','Späherdrohne'], sehne:['horch','Horchpfeil'] };
  for (const [id,[key]] of Object.entries(pruefe)) {
    PROG.heldStand[id] = { v: 2, ep: 30000, s: { [key]: 1 }, pr: {ko:0,auf:0,kombo:0} };
  }
  const { C, h } = bau(JSON.parse(JSON.stringify(PROG)));
  for (const [id, [key,name]] of Object.entries(pruefe)) {
    h.jetzt = id;
    const vier = C.module().filter(m => m.taste === 4);
    assert.equal(vier.length,1); assert.equal(vier[0].name,name);
    assert.equal(C.hat(key),1); assert.equal(C.anzeige().filter(m=>m.k==='4').length,1);
  }
});
