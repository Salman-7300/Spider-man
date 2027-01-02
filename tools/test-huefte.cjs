'use strict';
/* Der Ort der Huefte steht in keiner Bewegungsdatei. Was eine Haltung daran
   aendert, muss deshalb auf die beim Bau gemerkte Ruhelage zurueckgehen -
   sonst laeuft der Held nach einer Filmszene Meter neben seinem Standort. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime, THREE } = require('./animation-test-runtime.cjs');
const quelle = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

test('reset() legt die gebaute Ruhelage zurueck, nicht den vorgefundenen Wert', () => {
  const a = quelle.indexOf('const bewegungsPosen = new WeakMap();'), b = quelle.indexOf('function netzUebergang(', a);
  const bewegungsPose = new Function('THREE', quelle.slice(a, b) + '; return bewegungsPose;')(THREE);
  const hips = new THREE.Bone(); hips.position.set(0, -3, -100); hips.userData.ruheOrt = hips.position.clone();
  const v = { knochen: { hips } }, m = bewegungsPose(v);
  hips.position.set(900, -8000, 37000);                       // schon verschoben, z. B. mitten im Flug
  m.huefte = hips; m.ursprung.copy(hips.position);            // so merkte es sich der Film
  hips.position.set(5, 5, 5); m.reset();
  assert.deepEqual(hips.position.toArray(), [0, -3, -100]);
});
test('Die Ruhelage wird beim Bau jeder Figur gemerkt und je Bild benutzt', () => {
  assert.match(quelle, /knochen\.hips\.userData\.ruheOrt = knochen\.hips\.position\.clone\(\)/);
  assert.match(quelle, /if \(h && h\.userData\.ruheOrt\) h\.position\.copy\(h\.userData\.ruheOrt\)/);
});
test('Nur an der Wand schiebt ein Haus die Figur aus seinem Grundriss', () => {
  assert.match(quelle, /const hk = \(player\.state === 'climb' \|\| player\.state === 'kante' \|\| player\.eckT > 0\)/);
});
