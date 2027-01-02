'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(P, f), 'utf8');
/* ---- Einstieg: laufen, schwingen, schlagen, ausweichen ---- */
function einstieg(gegner) {
  const w = {}; vm.runInNewContext(lies('erste.js'), { window: w, Math, setTimeout });
  const p = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, onGround: true, state: 'ground', dodgeT: 0 }, G = [], log = [];
  const S = w.CITY_ERSTE({ player: p, enemies: G, touch: () => false, laeuft: () => true, beginnt() { log.push('an'); }, sprich: (t) => log.push('sagt ' + t), bremse: (k) => log.push('bremse ' + k), marke: () => {}, geschafft: () => log.push('ok'), beendet: (f) => log.push('ende ' + f),
    gegner: gegner || ((n) => { const g = []; for (let i = 0; i < n; i++) g.push({ pos: { x: 2, y: 0, z: i }, hp: 100, hpMax: 100, dead: false, attackCd: 0, warnT: 0 }); G.push(...g); return g; }) });
  return { S, p, G, log, lauf: (n, f) => { for (let i = 0; i < n && S.an; i++) { if (f) f(i); S.takt(1 / 60); } } };
}
test('Einstieg laeuft einmal komplett durch', () => {
  const E = einstieg(), { S, p, G, log } = E; assert.ok(S.start()); assert.ok(!S.start());
  p.vel.x = 5; E.lauf(240); assert.equal(S.SCHRITTE[S.i].id, 'schwingen'); p.state = 'swing'; p.onGround = false; p.vel.x = 25; E.lauf(500); assert.equal(S.SCHRITTE[S.i].id, 'schlagen'); assert.equal(G.length, 0, 'in der Luft kommen noch keine Gegner');
  p.state = 'ground'; p.onGround = true; p.vel.x = 0; E.lauf(60); assert.equal(G.length, 2); E.lauf(400, (i) => { if (i % 40 === 0) G[0].hp -= 12; }); assert.equal(S.SCHRITTE[S.i].id, 'ausweichen');
  for (let k = 0; k < 2; k++) { G[0].warnT = .2; E.lauf(6); p.dodgeT = .3; E.lauf(6); p.dodgeT = 0; G[0].warnT = 0; E.lauf(50); } E.lauf(120); assert.ok(!S.an); assert.equal(S.zaehler.fertig, 1); assert.ok(log.includes('bremse 0.12') && log.includes('ende true'));
});
test('Gegner im Einstieg kommen neu, wenn der Held davonschwingt', () => {
  const E = einstieg(), { S, p, G } = E; S.start(); p.vel.x = 5; E.lauf(240); p.state = 'swing'; p.vel.x = 25; E.lauf(500); p.state = 'ground'; p.vel.x = 0; E.lauf(60); assert.equal(G.length, 2); p.pos.x = 300; E.lauf(260); assert.equal(G.length, 4);
});
test('Ohne freien Platz bleibt der Einstieg nicht haengen, Enter beendet ihn', () => {
  const E = einstieg(() => null), { S, p } = E; S.start(); p.vel.x = 5; E.lauf(240); p.state = 'swing'; p.vel.x = 25; E.lauf(500); p.state = 'ground'; p.vel.x = 0; E.lauf(3000); assert.ok(!S.an);
  const F = einstieg(); F.S.start(); assert.ok(!F.S.taste('KeyA')); assert.ok(F.S.taste('Enter')); assert.equal(F.S.zaehler.abgebrochen, 1);
});
/* ---- Drehbuch ---- */
test('Vorspann: Einstellungen in Folge, etwa eine Minute, Texte vertont', () => {
  const s = lies('introbuch.js'), ab = [...s.matchAll(/\{ ab: ([\d.]+)/g)].map((m) => +m[1]); assert.ok(ab.length > 20); for (let i = 1; i < ab.length; i++) assert.ok(ab[i] > ab[i - 1], ab[i] + ' nach ' + ab[i - 1]); assert.ok(ab[ab.length - 1] < 70);
  const nurText = (t) => t.toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim(), alle = new Set(Object.values(JSON.parse(lies('assets/ton/stimmen.json')).stimmen).flatMap((q) => Object.keys(q).map(nurText))); for (const m of s.matchAll(/'(SALTO|KOBALT|GANOVE|GANOVIN)', \w+, '([^']+)'/g)) assert.ok(alle.has(nurText(m[2])), 'ohne Stimme: ' + m[2]);
});
test('Vorspann laesst sich ueberspringen und erneut ansehen', () => {
  assert.ok(lies('index.html').includes('id="introKnopf"')); const g = lies('game.js'); assert.ok(g.includes("getElementById('introKnopf')")); assert.ok(g.includes('introEnde(r, neu)')); assert.ok(fs.statSync(path.join(P, 'assets/intro.bin')).size < 2.5e6);
});
