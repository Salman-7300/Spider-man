'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), g = lies('game.js'), u = lies('unfall.js'), h = lies('index.html'), rad = lies('rad.js');
const stueck = (von, bis) => { const a = g.indexOf(von); assert.ok(a > 0, von); const b = g.indexOf(bis, a + von.length); return g.slice(a, b); };
test('Eingebunden vor game.js', () => assert.ok(h.indexOf('unfall.js?v=') > 0 && h.indexOf('unfall.js?v=') < h.indexOf('game.js?v=')));
test('Unfallwagen stehen und werden umfahren', () => {
  assert.ok(g.includes('if (car.wrack) { car.tempoJetzt = 0; continue; }'));
  assert.ok(g.includes('for (const h of UNFALL.wracks())'));
  assert.ok(/o\.manoever \|\| o\.wrack\) && ABSTAND/.test(g));
  assert.ok(rad.includes('o.unfallNah') && rad.includes('c.wrack ?'));
});
test('Unfaelle sind selten', () => { const m = g.match(/art: 'unfall',\s+gewicht: (\d+)/); assert.ok(+m[1] <= 12); });
test('Jeder Held oeffnet und loescht auf seine Art', () => {
  for (const k of ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt']) assert.ok(new RegExp(k + ": \\['").test(u), k);
  const t = stueck('function megaTuerAuf(e) {', 'function megaTuerBild');
  assert.ok(t.includes("if (weit && !K) { SFX.web()"), 'Netz nur ohne andere Kraft'); assert.ok(t.includes('e.tuerKraft = { t: 0'));
});
test('Niemand bleibt im Wagen zurueck', () => {
  assert.ok(g.includes("for (const k of e.klemmt || []) if (k.f.imWagen) {"));
  const a = stueck('function evAblaufUnfall(e) {', '/* ======================= Gemeinsames');
  assert.ok(a.includes('if (rest <= 0 || feuerwehr') && a.includes('e.lebenszeit > e.maxLeben - 20'));
});
test('Die Feuerwehr zaehlt nicht gegen Streife und Rettungswagen', () => {
  const q = stueck('function respVoll()', '\n'), f = vm.runInNewContext('const RESP_MAX=2,RESP={liste:[]};' + q + ';({RESP,respVoll})');
  f.RESP.liste.push({ art: 'feuer' }, { art: 'ems' }); assert.equal(f.respVoll(), false); f.RESP.liste.push({ art: 'polizei' }); assert.equal(f.respVoll(), true);
});
test('Fluchtwagen: kein Parker, kein Wrack; rammen statt hindurchfahren', () => {
  const q = stueck('function fluchtTaugt(c)', '\n'), f = vm.runInNewContext(q + ';fluchtTaugt');
  assert.equal(f({}), true); for (const k of ['manoever', 'taxiHalt', 'wrack', 'schub', 'eventId', 'kaputt']) assert.equal(f({ [k]: true }), false, k);
  assert.ok(g.includes('car.flucht ? fluchtTempo(car, ziel, dt) : ABSTAND.tempo(car, ziel, dt)'));
  assert.equal((g.match(/fluchtTaugt\(c\)/g) || []).length >= 4, true);
});
