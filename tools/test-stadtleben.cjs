/* Gangart, Paare, Runden auf Plaetzen und Taxi: Einbindung und Regeln. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const W = path.resolve(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8'), game = lies('game.js'), leute = lies('leute.js'), taxi = lies('taxi.js'), gang = lies('gangart.js');

test('Zusaetzliche Drehungen werden vor der Grundbewegung zurueckgenommen', () => {
  const a = game.indexOf('if (GANG) GANG.zurueck(c.visual);\n    c.visual.play(zAnim'), b = game.indexOf('GANG.nach(c, dt, dRaum, speed'), h = game.indexOf('LEUTE.haltung(c, dt, dRaum, speed);');
  assert.ok(a > 0 && a < h && h < b, 'Reihenfolge: zurueck, play, haltung, nach');
});
test('Wer ins Taxi steigt, darf auf die Fahrbahn und wird nicht weggestossen', () => {
  assert.match(game, /c\.vorhaben\.art === 'taxi' \|\| c\.vorhaben\.art === 'aussteigen'/); assert.match(game, /c\.vorhaben\.auto === car && \(car\.taxiHalt \|\| car\.manoever\)\)\) continue/);
});
test('Ein Taxi gibt seinen Halt immer wieder frei', () => {
  assert.match(taxi, /function fertig\(e\)[^\n]*c\.taxiHalt = null/); assert.match(taxi, /if \(e\.c\.vorhaben !== e\.w \|\| e\.c\.state !== 'walk'\) \{ fertig\(e\)/); assert.match(lies('strom.js'), /!c\.taxiHalt/);
});
test('Neue Stellen fuer Leute liegen ausser Sicht', () => {
  assert.match(gang, /const sicht = \(x, z\)/); assert.match(gang, /sicht\(n\.x, n\.z\)\) continue/); assert.match(gang, /sicht\(x, z\) \|\| !o\.offen\(x, z, 2\.3\)\) continue/);
});
test('Module sind auf der Seite und haengen an leute.js', () => {
  const s = lies('index.html'); for (const f of ['strom', 'gangart', 'taxi']) assert.match(s, new RegExp(f + '\\.js\\?v=\\d+')); assert.match(leute, /L\.gang\.fuehrt/); assert.match(leute, /L\.taxi\.fuehrt/); assert.match(leute, /L\.taxi\.takt/);
});
