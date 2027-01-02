'use strict';
/* Die vereinfachten Figuren: was in der Hand liegt, gehoert nicht ins
   zusammengelegte Netz, und jede Stufe benutzt dieselbe Kleiderrechnung. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lies = (n) => fs.readFileSync(path.join(__dirname, '..', n), 'utf8');
const fig = lies('figuren.js'), spiel = lies('game.js'), pas = lies('passanten.js');

test('Dinge in der Hand werden nicht eingebacken', () => {
  assert.match(spiel, /obj\.userData\.lose = true;/);
  assert.equal((fig.match(/if \(m\.userData\.lose\) return;/g) || []).length, 2);
  assert.match(pas, /if \(\/Tuete\|Aktentasche\/\.test\(name\)\) \{ o\.userData\.lose = true;/);
});
test('Aendert sich die Kleidung, wird das Netz neu gebaut', () => {
  assert.match(fig, /bildVon\(e\.schalt\) !== e\.bild/);
});
test('Nah und fern faerben mit denselben Zahlen', () => {
  for (const z of ['(y0 - .56) * 3.4', '* 1.9', '.74) * .94', '.25, 1.5)', 't.b < t.r + .035', 'mit = .20', 'mit = .55']) {
    assert.ok(fig.includes(z), 'figuren.js: ' + z); assert.ok(pas.includes(z), 'passanten.js: ' + z);
  }
});
test('Die Schirmspitze hat eine Richtung (kein schwarzes Loch)', () => {
  assert.match(spiel, /g\.attributes\.normal\.setXYZ\(i, 0, 1, 0\)/);
});
