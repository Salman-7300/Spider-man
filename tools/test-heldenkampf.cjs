'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), h = lies('index.html'), g = lies('game.js');
function bau(wer = 'haupt') {
  const p = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, onGround: true, state: 'ground', hp: 80, hitT: 0, iFrames: 0, dodgeT: 0 }, log = [], w = {}; let zeit = 0;
  vm.runInNewContext(lies('heldenkampf.js'), { window: w, Math, Object });
  const S = w.CITY_HELDENKAMPF({}, { player: p, zeit: () => zeit, wer: () => wer, hatClip: () => true, maxHp: () => 100, einschlag: (...a) => log.push(['ein', ...a]), ausweichen: () => { p.dodgeT = .4; log.push(['weich']); }, dreh: (n) => log.push(['dreh', n]), frei: () => true, stoss() {}, landung() {}, staub() {}, spur() {} });
  return { S, p, log, uhr: (z) => { zeit = z; } };
}
const hammer = { eigen: { name: 'hammer', art: 'punch', wucht: 1.6, schwer: true }, wucht: 1.6 }, jab = { eigen: { name: 'jab_l', art: 'punch', wucht: .9 }, wucht: .9 };
test('Eingebunden vor game.js', () => assert.ok(h.indexOf('heldenkampf.js?v=') > 0 && h.indexOf('heldenkampf.js?v=') < h.indexOf('game.js?v=')));
test('Leichter Treffer: kein Rueckwurf, richtige Seite', () => { const { S, p, log } = bau(); S.getroffen(7, { x: 1, z: 0 }, jab); assert.equal(S.W, null); assert.equal(log[0][1], 'gerade'); assert.equal(log[0][5], -1); assert.ok(p.vel.x < 0 && p.vel.y === 0); });
test('Schwerer Treffer: jeder Held faengt sich anders, und es endet immer', () => {
  const arten = new Set();
  for (const w of ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt']) {
    const { S, p } = bau(w); S.getroffen(13, { x: 1, z: 0 }, hammer); assert.ok(S.W, w); arten.add(S.W.F.art); let k = 0, weit = 0;
    while (S.W && k++ < 200) { if (!p.onGround) { p.vel.y -= .45; p.pos.y += p.vel.y / 60; if (p.pos.y <= 0) { p.pos.y = 0; p.onGround = true; p.state = 'ground'; } } S.schritt(1 / 60); weit += Math.hypot(p.vel.x, p.vel.z) / 60; }
    assert.ok(k < 100, w + ' haengt'); assert.ok(weit > .4 && weit < 6, w + ' ' + weit);
  }
  assert.equal(arten.size, 5);
});
test('Kein Dauerwurf: zwei schwere Treffer kurz hintereinander werfen nur einmal', () => { const { S } = bau('kobalt'); S.getroffen(13, { x: 1, z: 0 }, hammer); for (let k = 0; k < 70; k++) S.schritt(1 / 60); assert.equal(S.W, null); S.getroffen(13, { x: 1, z: 0 }, hammer); assert.equal(S.W, null); });
test('Ausweichen laesst sich vormerken', () => { const { S, p, log } = bau(); p.dodgeT = .1; p.ausweichPuffer = { t: .5 }; for (let k = 0; k < 12; k++) { if (p.dodgeT > 0) p.dodgeT -= 1 / 60; S.schritt(1 / 60); if (log.length) break; } assert.equal(log[0][0], 'weich'); assert.equal(p.ausweichPuffer, null); });
test('Tritte hintereinander sind drei verschiedene, der dritte schliesst ab', () => { const { S, uhr } = bau(); const L = [0, .5, 1].map((z) => { uhr(z); return S.tritt(0); }); assert.equal(new Set(L.map((k) => k.art)).size, 3); assert.ok(L[2].finisher && !L[0].finisher); assert.equal(S.tritt(1), null, 'Feger bleibt'); });
test('Schlagmuster wechseln', () => { const { S } = bau(); const m = new Set(); let alt = -1; for (let k = 0; k < 40; k++) { S.folge(0); assert.notEqual(S.muster(), alt); alt = S.muster(); m.add(alt); } assert.equal(m.size, S.MUSTER.length); });
test('Der Schlag des Gegners kommt beim Helden an', () => assert.ok(g.includes('a.wucht, e.pos, a);')));
