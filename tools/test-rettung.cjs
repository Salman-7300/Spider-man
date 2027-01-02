'use strict';
/* 1.39.0: Dachrettung je Held, KOBALT an der Drohne */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), g = lies('game.js'), r = lies('rettung.js'), d = lies('drohne.js');
test('Jeder Held rettet anders', () => {
  assert.match(r, /haupt: 'netz', kobalt: 'arme', orkan: 'wind', sehne: 'seil'/); for (const a of ['netz', 'arme', 'wind', 'seil']) assert.ok((r.match(new RegExp(a + ": '", 'g')) || []).length >= 1, a);
  assert.match(g, /if \(RETTUNG\) RETTUNG\.greife\(c, r, e\.dach\)/); assert.match(g, /if \(!RETTUNG \|\| RETTUNG\.art\(\) === 'netz'\) SFX\.web\(\)/);
});
test('Abgesetzt wird auf der Strasse, nie auf dem Dach', () => { assert.match(g, /bodenH < 2\.0 && player\.pos\.y - bodenH < 1\.6/); });
test('Der Haengende haelt sich an der Kante: gemessen wird die Hand', () => { assert.match(r, /r\.hoch \+= klemm\(_a\.y - \(D\.dachY \+ \.045\)/); });
test('Gerettete bekommen ihre Sachen zurueck und stehen wieder gerade', () => { assert.match(g, /if \(RETTUNG && c\.dachRettung\) RETTUNG\.absetzen\(c, c\.dachRettung\)/); assert.match(r, /S\.wieder = function/); });
test('Drohne: der Finger folgt dem Bild, auf dem Dach kniet KOBALT ohne Hocke darunter', () => { assert.match(d, /righthandindex4/); assert.match(d, /D\.haltung = \(\) => hw > \.02/); assert.match(g, /!\(DROHNE && DROHNE\.haltung && DROHNE\.haltung\(\)\)/); });
test('Eingebunden vor game.js', () => { const h = lies('index.html'); assert.ok(h.indexOf('rettung.js?v=') > 0 && h.indexOf('rettung.js?v=') < h.indexOf('game.js?v=')); });
