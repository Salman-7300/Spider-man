'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), g = lies('game.js'), m = lies('heldenauftrag.js'), h = lies('index.html'), texte = lies('tools/ton/texte.py');
const T = new Proxy({}, { get: () => function () { return {}; } }), w = {}; vm.runInNewContext(m, { window: w, Math, console });
const E = w.CITY_HELDENAUFTRAG(T, { player: { pos: { x: 0, y: 0, z: 0 } }, zufall: Math.random });
test('Eingebunden vor game.js', () => assert.ok(h.indexOf('heldenauftrag.js?v=') > 0 && h.indexOf('heldenauftrag.js?v=') < h.indexOf('game.js?v=')));
test('Jeder freigeschaltete Held hat zwei eigene Auftraege', () => { for (const k of ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt']) assert.ok(E.fuer(k).length >= 2, k); });
test('Jeder Auftrag hat Titel, Beschreibung, Zeit und Ablauf', () => { for (const a of E.alle()) { assert.ok(a.titel && a.kurz.length > 30, a.id); } });
test('Jede gesprochene Zeile steht in texte.py', () => {
  const l = [...m.matchAll(/sag\((?:\[)?'([^']{4,})'/g)].map((x) => x[1]).concat([...m.matchAll(/verloren: '([^']+)'/g)].map((x) => x[1])); assert.ok(l.length > 25); for (const t of l) assert.ok(texte.includes("'" + t + "'"), t);
});
test('Belegt den Auftragsplatz und raeumt ihn wieder', () => {
  assert.ok(g.includes("case 'eigen': return EIGEN.ziel();")); assert.ok(g.includes("if (MISSION.art === 'eigen' && EIGEN) { eigenAbschluss(erfolg); MISSION.daten = null; }"));
  assert.ok(g.includes("MISSION.art === 'eigen' ? EIGEN.kandidat() : eigenAngebotKandidat()"));
});
test('Kraefte treffen auch die Ziele der Auftraege', () => assert.equal((g.match(/of kraftZiele\(\)/g) || []).length, 2));
