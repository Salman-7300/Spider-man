'use strict';
/* 1.37.1: Strassensperre im Rettungswagen-Auftrag, Arme der Verwandlung, Taste N */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('Sperre: wer flieht, verschwindet oder weit weg ist, zählt nicht mehr', () => {
  const a = lies('auftrag.js');
  for (const s of ['!e.flieht', '!e.anWand', 'o.enemies.indexOf(e) >= 0', '< 42)']) assert.ok(a.includes(s), s);
});
test('Sperre: ist zu sehen, hält den Verkehr auf und wird auch nach dem Auftrag weggeräumt', () => {
  const a = lies('auftrag.js'), g = lies('game.js');
  assert.match(a, /function sperreBauen\(S, p\)/); assert.match(a, /S\.da = true; sperreBauen\(S, p\)/);
  assert.match(g, /AUFTRAG\.raeumen\(dt\)/); assert.match(g, /for \(const S of AUFTRAG\.sperren\(\)\)/);
});
test('Verwandlung: die Arme bleiben auch ohne Kampf draußen', () => {
  const s = lies('symbiont.js'); assert.match(s, /RUHE = \.84/); assert.match(s, /L\.zu > 0 \? 0 : RUHE/);
});
test('Taste N: antippen nächster Titel, halten Musik aus', () => {
  const g = lies('game.js'); assert.match(g, /if \(e\.code === 'KeyN'\) radioTaste\(false\)/); assert.match(g, /EINST\.musik = aus \? 'stadt' : 'an'/);
});
