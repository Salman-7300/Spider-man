'use strict';
/* 1.38.0: Wagen halten Abstand, Raeder, Bus, Parken, Helden auf Zuruf, Name und Regler */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function abstand(cars) { const w = {}; vm.runInNewContext(lies('abstand.js'), { window: w, Math, Map }); const A = w.CITY_ABSTAND({ cars }); A.bild(); return A; }
const wagen = (nr, axis, dir, s, lane, x) => Object.assign({ nr, axis, dir, s, lane, tempoJetzt: 0, typ: { art: 'pkw', laenge: 4.4, breite: 1.9 }, mesh: { visible: true, userData: {}, position: axis === 'x' ? { x: s, y: 0, z: lane } : { x: lane, y: 0, z: s }, rotation: { y: axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : dir > 0 ? 0 : Math.PI } } }, x);
test('Abstand: vor einem Wagen, der quer steht, wird gehalten - daneben nicht', () => {
  const a = wagen(1, 'x', 1, 0, 3, { tempoJetzt: 1 }), quer = wagen(2, 'z', 1, 3, 4.0), weit = wagen(3, 'x', 1, 40, 3), A = abstand([a, quer, weit]);
  assert.ok(A.tempo(a, 12, .02) < 1.5); const b = wagen(1, 'x', 1, 0, 3, { tempoJetzt: 1 }), neben = wagen(2, 'x', 1, 3, 6.2); assert.equal(abstand([b, neben]).tempo(b, 12, .02), 12);
});
test('Abstand: im Stau reicht die Fahrt des Vordermanns, im Kontakt nicht', () => {
  const a = wagen(1, 'x', 1, 0, 3, { tempoJetzt: 6 }), vorn = wagen(2, 'x', 1, 7.5, 3, { tempoJetzt: 8 }); assert.ok(abstand([a, vorn]).tempo(a, 12, .02) > 7);
  const b = wagen(1, 'x', 1, 0, 3, { tempoJetzt: 6 }), eng = wagen(2, 'x', 1, 4.55, 3, { tempoJetzt: 8 }); assert.equal(abstand([b, eng]).tempo(b, 12, .02), 0);
});
test('Abstand: die Spur wechselt nur, wer Platz hat', () => {
  const a = wagen(1, 'x', 1, 0, 3, { quer: 0, tempoJetzt: 5 }), n = wagen(2, 'x', 1, 4, 5.6, { tempoJetzt: 5 }); assert.equal(abstand([a, n]).seitlich(a, .9), false); assert.equal(abstand([a, n]).seitlich(a, -.4), true);
  assert.equal(abstand([a, wagen(3, 'x', 1, 30, 5.6)]).seitlich(a, .9), true);
});
test('Abstand: ein Ring aus wartenden Wagen loest sich, einer setzt zurueck', () => {
  const a = wagen(1, 'x', 1, 0, 0), b = wagen(2, 'z', 1, -1.6, 3.7), A = abstand([a, b]); b.klemmVon = a; let v = 0; for (let i = 0; i < 200; i++) { b.klemmVon = a; v = Math.min(v, A.tempo(a, 10, .05)); } assert.ok(a.rueck || v < 0 || A.zahl.zurueck > 0);
});
test('Strassenleben: Module eingebunden, vor game.js', () => {
  const h = lies('index.html'); for (const f of ['abstand', 'rad', 'bus', 'parken', 'gefaehrte']) { assert.ok(h.indexOf(f + '.js?v=') > 0, f); assert.ok(h.indexOf(f + '.js?v=') < h.indexOf('game.js?v='), f); }
  const g = lies('game.js'); assert.match(g, /ABSTAND\.tempo\(car, ziel, dt\)/); assert.match(g, /ABSTAND\.bild\(\)/); assert.match(g, /const AM_WAGEN = \{[^}]*busaus: 1, rad: 1/);
});
test('Radfahrer: sitzen auf dem Rad (kein Bodenausgleich) und fahren laenger als 16 Sekunden', () => {
  assert.match(lies('game.js'), /c\.vorhaben\.art === 'rad'\) \{ if \(c\.visual\.bodenRuhig\)/); assert.match(lies('leute.js'), /w\.art !== 'rad' && w\.art !== 'bus'\) \{ ende\(c\)/);
});
test('Name und Regler: SALTO ist aenderbar, Musik, Stimmen und Klang einzeln', () => {
  const h = lies('index.html'); for (const id of ['setName', 'setTonMusik', 'setTonStimmen', 'setTonKlang']) assert.ok(h.includes('id="' + id + '"'), id); assert.match(lies('helden.js'), /SALTO/);
});
