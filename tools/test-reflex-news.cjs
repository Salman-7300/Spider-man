'use strict';
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(P, f), 'utf8'), THREE = require('three'), nur = (t) => t.toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim(), J = JSON.parse(lies('assets/ton/stimmen.json')).stimmen;
function baue(x = {}) {
  const w = {}; vm.runInNewContext(lies('reflex.js'), { window: w, Math, Set, Object }); const p = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), facing: 0, onGround: true, dead: false }, log = [], prog = w.CITY_REFLEX.leer(); let zeit = 0, kampf = false, e = null, frei = true;
  const S = w.CITY_REFLEX(THREE, Object.assign({ player: p, prog: () => prog, merken() {}, zeit: () => zeit, typ: { hp: 360 }, boden: () => 0, frei: () => true, platzFrei: () => true, brichAb() {}, melde: (t) => log.push(t), ruck() {}, staub() {}, zeitlupe() {}, kraft: () => ({ funke() {}, welle() {}, kugel() {}, spritzer() {}, takt() {} }), duo: () => false, hilfe: () => false, sprich: (t) => log.push('sagt ' + t), kampf: () => kampf, reif: () => true, nein: () => !frei, weg: () => false,
    baue: (ort, profil) => (e = { pos: ort.clone(), vel: new THREE.Vector3(), hp: profil.typ.hp, hpMax: profil.typ.hp, state: 'chase', profil }), entferne: () => log.push('weg'), sieg: (g, ende) => log.push('sieg ' + ende), nachricht: (wer) => log.push('news ' + wer), klang() {} }, x));
  const lauf = (s) => { for (let i = 0; i < s * 30; i++) { zeit += 1 / 30; S.takt(1 / 30); } }, hau = (art, dmg = 12) => { S.eingabe(art); const f = S.faktor(e || {}, dmg); if (e) e.hp = Math.max(e.hpMin || 0, e.hp - dmg * f); lauf(.35); return f; };
  return { S, p, log, prog, lauf, hau, w, e: () => e, setz: (k, f) => { if (k !== undefined) kampf = k; if (f !== undefined) frei = f; } };
}
test('REFLEX kommt erst nach einem Kampf und nie waehrend etwas anderes laeuft', () => {
  const B = baue(); B.lauf(170); assert.ok(!B.S.an, 'ohne Kampf nicht'); B.setz(true); B.lauf(8); assert.ok(!B.S.an, 'nicht mitten im Kampf'); B.setz(false, false); B.lauf(5); assert.ok(!B.S.an); B.setz(false, true); B.lauf(6); assert.ok(B.S.an); assert.equal(B.prog.treffen, 1);
});
test('Sie kennt den Lieblingsangriff, Abwechslung macht sie offen', () => {
  const B = baue(); for (let i = 0; i < 40; i++) B.hau(i % 8 ? 'schlag' : 'tritt'); assert.equal(B.S.liebling(), 'schlag'); assert.ok(B.S.komm()); B.lauf(5); assert.equal(B.S.an.z, 'kampf'); assert.ok(B.S.an.k.schlag >= .6); assert.ok(B.hau('schlag') < .3); assert.ok(B.log.some((t) => t.includes('Schläge')));
  assert.ok(B.hau('tritt') > .7); B.lauf(3); let max = 0; for (const a of ['fern', 'sprung', 'haken', 'tritt', 'fern', 'wurf']) max = Math.max(max, B.hau(a)); assert.equal(max, 1.6); assert.ok(B.S.zaehler.ueberrascht > 0); assert.ok(B.log.some((t) => /neu\. Gut|nicht gerechnet/.test(t)));
});
test('Immer derselbe Angriff bringt fast nichts, gemischt gewinnt man', () => {
  const zahl = (arten) => { const B = baue(); for (let i = 0; i < 30; i++) B.hau('schlag'); B.S.komm(); B.lauf(5); let n = 0; while (B.S.an.z === 'kampf' && n < 400) B.hau(arten[n++ % arten.length], 16); return n; }; const stur = zahl(['schlag']), bunt = zahl(['schlag', 'tritt', 'fern', 'haken', 'sprung']); assert.ok(bunt < 60, 'bunt ' + bunt); assert.ok(stur > bunt * 2.5, stur + ' gegen ' + bunt);
});
test('Sie stirbt nie, geht nach dem Sieg und kommt besser wieder; nach fuenf Siegen ist Schluss', () => {
  const B = baue(); let hp = 0; for (let i = 0; i < 5; i++) { assert.ok(B.S.komm()); B.lauf(5); const e = B.e(); assert.ok(e.hpMax > hp); hp = e.hpMax; assert.ok(e.hpMin > 0); e.hp = e.hpMin; B.lauf(9); assert.ok(!B.S.an); } assert.equal(B.prog.du, 5); assert.ok(B.prog.ende); assert.equal(B.log.filter((t) => t === 'sieg true').length, 1);
  const C = baue(); C.S.komm(); C.lauf(5); C.p.dead = true; C.lauf(4); assert.equal(C.prog.sie, 1); assert.ok(C.log.includes('news sie'));
});
test('Speicherstand wird geprueft', () => { const { w } = baue(), f = w.CITY_REFLEX.pruefe; assert.equal(JSON.stringify(f(null)), JSON.stringify(w.CITY_REFLEX.leer())); const g = f({ treffen: 3, du: -2, sie: 'x', ende: 1, h: { schlag: 5, boese: 9, tritt: NaN } }); assert.equal(g.treffen, 3); assert.equal(g.du, 0); assert.equal(g.sie, 0); assert.equal(JSON.stringify(g.h), '{"schlag":5}'); });
test('REFLEX, Nachrichtensprecherin und Passanten sind vertont', () => {
  const { w } = baue(), da = new Set(Object.keys(J.reflex).map(nur)); for (const l of Object.values(w.CITY_REFLEX.SAGT)) for (const t of l) assert.ok(da.has(nur(t)), t); const alle = new Set(Object.values(J).flatMap((q) => Object.keys(q).map(nur))); for (const t of ['City Swing News. Eilmeldung.', 'Und das sind die Bilder von eben.', 'Das ganze Viertel redet von dir.', 'Ich habe genug von dir gehört.']) assert.ok(alle.has(nur(t)), t);
  const g = lies('assets/boss-reflex.glb'); assert.ok(g.length > 1e6);
});
function news() {
  const w = {}, text = []; const ctx = new Proxy({}, { get: (o, k) => k === 'measureText' ? (t) => ({ width: t.length * 24 }) : k === 'fillText' ? (t) => text.push(t) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true }), leinwand = () => ({ width: 0, height: 0, getContext: () => ctx }); vm.runInNewContext(lies('nachrichten.js'), { window: w, Math, Set, Object, document: { createElement: leinwand } });
  const band = { image: Object.assign(leinwand(), { width: 4096, height: 64 }) }, szene = new THREE.Group(), gemerkt = [], tafeln = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([nx, nz], i) => ({ x: -125 + nx * 20, y: 12, z: 54 + nz * 20, nx, nz, w: 11, h: 7 + i })); const S = w.CITY_NACHRICHTEN(THREE, { szene, band: () => band, tafeln: () => tafeln, mitte: () => [-125, 54], spieler: () => ({ x: 0, z: 0 }), held: () => 'SALTO', ort: () => 'Midtown', merken: (l) => gemerkt.push(l.length), ansage() {} }); return { S, w, text, szene, band, gemerkt };
}
test('Aus einem Einsatz wird eine Schlagzeile mit Bild auf Band und Bildschirmen', () => {
  const { S, text, szene, band, gemerkt } = news(); const t = S.melde('ueberfall'); assert.ok(/SALTO/.test(t) && /Midtown/.test(t)); assert.ok(!S.nachBild({ width: 1600, height: 900 }), 'erst nach einem Moment'); for (let i = 0; i < 30; i++) S.takt(.02); assert.ok(S.nachBild({ width: 1600, height: 900 })); assert.ok(band.needsUpdate); assert.ok(text.some((q) => q.includes('CITY SWING NEWS') && q.includes(t.toUpperCase()))); assert.equal(szene.children.length, 4); assert.ok(szene.children.every((q) => q.visible)); assert.equal(S.zaehler.bilder, 1); assert.deepEqual(gemerkt, [1]); assert.ok(!S.nachBild({ width: 9, height: 9 }));
});
test('Schlagzeilen: hoechstens fuenf, alle Texte ohne offene Platzhalter, schlechte Presse gekennzeichnet', () => {
  const { S, w } = news(); for (const art of Object.keys(w.CITY_NACHRICHTEN.TEXTE)) for (let i = 0; i < 3; i++) { const t = S.satz(art, { P: 'KOBALT', T: 'ABRISS' }); assert.ok(t && !/[{}]/.test(t) && t.length < 80, t); } for (let i = 0; i < 9; i++) S.melde('gang'); assert.equal(S.liste.length, 5); assert.ok(S.frisch().gut); assert.ok(S.melde('angefahren')); assert.equal(S.frisch().gut, false); assert.ok(!S.melde('duo'), 'nicht zu oft'); for (let i = 0; i < 300; i++) S.takt(1); assert.equal(S.frisch(), null);
});
