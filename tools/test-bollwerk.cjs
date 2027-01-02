'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8');

function stil() {
  global.window = {}; class V3 { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } clone() { return new V3(this.x, this.y, this.z); } }
  delete require.cache[require.resolve(path.join(W, 'bollwerk.js'))]; require(path.join(W, 'bollwerk.js'));
  const funke = () => {}, K = { schwer: true, zaehler: { treffer: 0 } }, SFX = { noise() {}, tone() {} }, p = { pos: new V3(0, 0, 0), facing: 0, vel: new V3(0, 0, 0), onGround: true, attackCd: 0 };
  const o = { player: p, enemies: [], SFX, ruck() {}, ist: () => true, eingabe: () => null, staub() {} };
  return { K, p, o, B: global.window.CITY_BOLLWERK({ Vector3: V3 }, K, o, { funke, blitz() {}, welle() {}, lebt: () => true, besteZiele: () => [], treffLicht() {}, stosse() {}, flaeche() {}, schuss() {} }) };
}
test('BOLLWERK: drei eigene Schlaege, nur der letzte schleudert', () => {
  const { B } = stil(); assert.deepEqual(B.folge.map((s) => s.bild), ['hammer', 'schwinger', 'doppel']); assert.deepEqual(B.folge.map((s) => !!s.finisher), [false, false, true]); assert.equal(B.folge[2].boden, true);
});
test('BOLLWERK: Panzerung laesst weniger durch, Rammstoss hat Abklingzeit', () => {
  const { B, p } = stil(); assert.ok(B.nimmt(20, null) < 20); assert.equal(B.ramme(), true); for (let i = 0; i < 80; i++) { B.vorher(); B.takt(1 / 60, null); } assert.equal(B.r, null); assert.equal(B.ramme(), false); p.onGround = true; for (let i = 0; i < 180; i++) B.takt(1 / 60, null); assert.equal(B.ramme(), true);
});
test('BOLLWERK: Taste, Reihenfolge der Dateien und Erzeugung in Klammer', () => {
  const g = lies('game.js'), h = lies('index.html'); assert.match(g, /case 'KeyB': ruestungRuf\(\)/); for (const f of ['bollwerk.js', 'ruestung.js']) assert.ok(h.indexOf('src="' + f) > 0 && h.indexOf('src="' + f) < h.indexOf('src="game.js'), f); assert.ok(h.indexOf('src="bollwerk.js') < h.indexOf('src="kobalt.js')); assert.match(lies('ruestung.js'), /o\.optik\(/);
});
