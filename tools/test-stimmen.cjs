/* Stimmen: Karte und Kette passen zusammen, jede wichtige Zeile ist da, Ablauf ohne Browser. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const W = path.resolve(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8'), J = JSON.parse(lies('assets/ton/stimmen.json')), B = fs.readFileSync(path.join(W, 'assets/ton/stimmen.bin'));
const glatt = (t) => t.toLowerCase().replace(/[^a-zäöüß ]/g, ' ').replace(/\s+/g, ' ').trim() + (/\?$/.test(t.trim()) ? '?' : '');

test('Jeder Eintrag zeigt auf eine ganze Ogg-Datei, nichts bleibt uebrig', () => {
  let sum = 0; for (const s in J.stimmen) for (const k in J.stimmen[s]) { const [a, l, d] = J.stimmen[s][k]; assert.equal(B.toString('latin1', a, a + 4), 'OggS', s + ' ' + k); assert.ok(a + l <= B.length && d > .2 && d < 7, s + ' ' + k + ' ' + d); assert.equal(k, glatt(k)); sum += l; } assert.equal(sum, B.length); assert.ok(B.length < 6e6, 'zu gross');
});
test('Film, Helfer und Ruestung: jede Zeile hat ihre Stimme', () => {
  const fehlt = [], da = (s, t) => { if (!(J.stimmen[s] || {})[glatt(t)]) fehlt.push(s + ': ' + t); }, texte = (q) => [...q.matchAll(/„([^“]+)“/g)].map((m) => m[1]);
  const f = lies('film.js'), a = f.indexOf('const SPRUECHE'), z = f.slice(a, f.indexOf('\n  }', a)); const teil = (n, bis) => z.slice(z.indexOf(n), bis ? z.indexOf(bis) : undefined);
  for (const [n, bis, st] of [['ENFORCER', 'SCHATTEN', 'enforcer'], ['SCHATTEN', 'ABRISS', 'schatten'], ['ABRISS', 'orkan:', 'abriss'], ['orkan: { rolle', 'sehne: { rolle', 'orkan'], ['sehne: { rolle', 'basalt: { rolle', 'sehne'], ['basalt: { rolle', 'held:', 'basalt']]) { const t = texte(teil(n, bis)); assert.ok(t.length, n); for (const q of t) da(st, q); } for (const h of ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt']) da(h, 'Zusammen.');
  const h = lies('helfer.js').split('\n'), o = h.find((l) => /const TEXT = \{ orkan/.test(l)), s = h.find((l) => /^\s+sehne: \{ name/.test(l)); for (const t of texte(o)) da('orkan', t); for (const t of texte(s)) da('sehne', t); for (const m of lies('ruestung.js').matchAll(/'KOBALT', '#\w+', '„([^“]+)“'/g)) da('kobalt', m[1]); assert.deepEqual(fehlt, []);
});
test('Helden, Bosse und Gegner haben Sprueche fuer ihre Anlaesse', () => {
  for (const h of ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt']) { for (const a of ['kampf', 'kombo', 'fokus1', 'fokus2', 'sieg', 'gruss', 'selfie', 'autogramm', 'abklatschen']) assert.ok(J.held[h][a] && J.held[h][a].length, h + ' ' + a); for (const a of ['selfie', 'autogramm', 'abklatschen']) assert.ok(J.held[h][a].length >= 5, h + ' sagt zu oft dasselbe: ' + a); } assert.equal(Object.keys(J.stimmen).filter((k) => /^z/.test(k)).length, 12); for (const b of ['enforcer', 'schatten', 'abriss']) assert.ok(J.boss[b].kampf.length >= 3 && J.boss[b].ende.length, b); for (const g of ['g1', 'g2']) assert.ok(J.gegner[g].length >= 3, g);
  for (const n of ['held', 'boss']) for (const s in J[n]) for (const a in J[n][s]) for (const t of J[n][s][a]) assert.ok(J.stimmen[s][glatt(t)], s + ' ' + t);
});
test('Jede Zeile, die der Code selbst waehlt, gibt es', () => {
  const s = lies('stimmen.js'), alle = new Set(Object.keys(J.stimmen).filter((k) => /^(z[mf]|g)\d$/.test(k)).flatMap((k) => Object.keys(J.stimmen[k] || {}))); const l = ['ANDERS', 'MUSTER', 'TELEFON', 'STAUNEN', 'ANGST'].flatMap((n) => { const i = s.indexOf(n + ' = '); return [...s.slice(i, s.indexOf(n === 'ANDERS' ? '};' : n === 'MUSTER' ? ']];' : ']', i)).matchAll(/'([A-ZÄÖÜ][^']+[.!?])'/g)].map((m) => m[1]); }); assert.ok(l.length >= 18, String(l.length)); for (const t of l) assert.ok(alle.has(glatt(t)), t);
});
test('Die meisten Sprechblasen der Passanten sind gesprochen, je Mann und Frau', () => {
  const t = new Set(); for (const f of ['leute.js', 'strasse.js', 'gewissen.js']) for (const m of lies(f).matchAll(/'„([^“']+)“'/g)) t.add(glatt(m[1])); const da = (g, k) => [1, 2, 3, 4, 5, 6].some((i) => J.stimmen['z' + g + i][k]); const ohne = [...t].filter((k) => !da('m', k) && !da('f', k)); assert.ok(t.size > 30, String(t.size)); assert.ok(ohne.length < t.size * .25, ohne.join(' | '));
});
function welt(extra) {
  const raus = [], c = { currentTime: 0, decodeAudioData: () => Promise.resolve({ duration: 1 }), createBufferSource: () => ({ playbackRate: {}, connect() {}, start() { raus.push(1); }, stop() {} }), createGain: () => ({ gain: { setTargetAtTime() {} }, connect() {} }) };
  const S = { kontext: () => c, stumm: () => false, pegel: () => .7, ziel: () => ({}), ruf() { S.alt = 1; }, schrei() {} }, win = {}; const buf = B.buffer.slice(B.byteOffset, B.byteOffset + B.length);
  vm.runInNewContext(lies('stimmen.js'), { window: win, Math, JSON, Object, Map, Set, WeakMap, Promise, Error, String, fetch: (u) => Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(J))), arrayBuffer: () => Promise.resolve(buf) }) });
  const leute = [{ pos: { x: 2, y: 0, z: 1 }, state: 'walk' }], o = Object.assign({ SFX: S, modus: () => o.m || 'an', ohr: () => ({ x: 0, y: 0, z: 0 }), pan: () => 0, held: () => o.h || 'haupt', name: () => 'HAUPTHELD', film: () => !!o.f, leute: () => leute, telefoniert: () => false, wer: (p) => (p === leute[0].pos ? { c: leute[0], frau: true } : null), zeige() { o.z = (o.z || 0) + 1; } }, extra);
  return { K: win.CITY_STIMMEN(o), S, o, leute, i: (x) => Object.assign({ held: o.h || 'haupt', kraft: null, manoever: null, kampf: 0, gegner: null, ko: 0, kombo: 0, leben: 1, zorn: false, boss: null, film: false, tempo: 0 }, x) };
}
test('Sprechblase spricht, zweimal dieselbe nicht sofort, "Aus" schweigt', async () => {
  const w = welt(); await w.K.lade(); assert.ok(w.K.da, w.K.fehler); w.K.blase('„Hilfe!“', w.leute[0].pos); assert.equal(w.K.zaehler.passant, 1); assert.match(w.K.zuletzt.stimme, /^zf/); w.K.blase('„Hilfe!“', w.leute[0].pos); assert.equal(w.K.zaehler.passant, 1); w.K.blase('Netzramme!', w.leute[0].pos); assert.equal(w.K.zaehler.gesagt, 1);
  const x = welt({ modus: () => 'aus' }); await x.K.lade(); x.K.blase('„Hilfe!“', x.leute[0].pos); x.K.held('selfie'); assert.equal(x.K.film('ORKAN', '„Jetzt!“'), 0); assert.equal(x.K.zaehler.gesagt, 0); const y = welt({ modus: () => 'helden' }); await y.K.lade(); y.K.blase('„Hilfe!“', y.leute[0].pos); assert.equal(y.K.zaehler.gesagt, 0); assert.ok(y.K.held('selfie') > 0);
});
test('Film duckt die Musik, danach ist wieder Ruhe', async () => {
  const w = welt(); await w.K.lade(); const d = w.K.film('ORKAN', '„Steh auf. Der Große gehört nicht dir allein.“'); assert.ok(d > 1); assert.equal(w.K.spricht(), true); for (let t = 0; t < d + .6; t += .1) w.K.takt(.1, w.i()); assert.equal(w.K.spricht(), false);
  w.K.film('SCHATTEN', '„Ganz still jetzt.“'); w.K.film('SEHNE', '„Halt ihn still!“'); w.K.takt(.05, w.i()); assert.equal(w.K.spricht(), true); w.K.takt(6, w.i()); assert.equal(w.K.spricht(), false);
});
test('Kampf, Kombo, Boss: jeder Anlass meldet sich, aber nicht staendig', async () => {
  const w = welt(), g = { pos: { x: 4, y: 0, z: 0 } }; await w.K.lade(); let n = 0; for (let r = 0; r < 12; r++) { for (let t = 0; t < 30; t += .1) w.K.takt(.1, w.i({ kampf: 1, gegner: g, ko: r * 3 + Math.floor(t / 10), kombo: Math.floor(t) })); for (let t = 0; t < 12; t += .1) w.K.takt(.1, w.i({ ko: r * 3 + 2 })); } n = w.K.zaehler.held; assert.ok(n >= 12 && n <= 50, 'Held ' + n); assert.ok(w.K.zaehler.gegner >= 6, 'Gegner ' + w.K.zaehler.gegner);
  const b = { boss: true, pos: { x: 5, y: 0, z: 0 }, hp: 100, hpMax: 100, schatten: {} }; for (let t = 0; t < 60; t += .1) { b.hp = 100 - t; w.K.takt(.1, w.i({ kampf: 1, gegner: b, boss: b, ko: 40 })); } const v = w.K.zaehler.boss; assert.ok(v >= 3 && v <= 9, 'Boss ' + v); b.dead = true; w.K.takt(.1, w.i({ boss: null, ko: 41 })); assert.equal(w.K.zuletzt.stimme, 'schatten');
});
test('Seite: Modul vor game.js, Einstellung da, Quellen genannt', () => {
  const h = lies('index.html'); assert.ok(h.indexOf('stimmen.js?v=') > 0 && h.indexOf('stimmen.js?v=') < h.indexOf('game.js?v=')); assert.match(h, /id="setStimmen"/); const q = lies('assets/ton/QUELLEN.md'); for (const n of ['Qwen3-TTS', 'Apache', 'erfunden']) assert.ok(q.includes(n), n);
});
