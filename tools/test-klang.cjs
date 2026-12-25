/* Klang und Musik: Dateien da, Karte vollstaendig, jeder benutzte Name vorhanden, Quellen genannt. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const W = path.resolve(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8'), gross = (f) => fs.statSync(path.join(W, f)).size, K = JSON.parse(lies('assets/ton/effekte.json'));

test('Jedes Geraeusch, das der Code ruft, steht in der Karte', () => {
  const da = (n) => K[n] || Object.keys(K).some((k) => k.replace(/\d+$/, '') === n); const namen = new Set();
  for (const f of ['klang.js', 'kobalt.js', 'sehne.js', 'orkan.js', 'helikopter.js', 'musik.js']) { const t = lies(f); for (const m of t.matchAll(/(?:\bT|K\.ton|S\.ton)\(([^{]*?)[,)] ?\{?/g)) for (const q of m[1].matchAll(/'([a-z_]+\d*)'/g)) namen.add(q[1]); for (const m of t.matchAll(/dauer\([^,]+, ([^,]+(?:\?[^,]+)?), /g)) for (const q of m[1].matchAll(/'([a-z]+)'/g)) namen.add(q[1]); }
  assert.ok(namen.size > 25, 'nur ' + namen.size + ' Namen gefunden'); for (const n of namen) if (n !== 'rollen' && n !== 'strasse') assert.ok(da(n), n + ' fehlt in effekte.json');
});
test('Die Karte ist sinnvoll: nichts ueberlappt, Schleifen sind lang genug', () => {
  let bis = 0; for (const n in K) { const [a, l, s] = K[n]; assert.ok(a >= bis, n); bis = a + l; assert.ok(l > .05, n); if (s) assert.ok(l > .5, n + ' ist als Schleife zu kurz'); }
  for (const g of ['schlag_l', 'schlag_m', 'schlag_s', 'schlag_f', 'wusch', 'lauf', 'geh', 'hupekurz']) assert.ok(Object.keys(K).filter((k) => k.startsWith(g)).length >= 3, g);
});
test('Alle Dateien liegen bei und bleiben klein genug', () => {
  const m = lies('musik.js'), n = [...m.matchAll(/'((?:stadt|kampf|boss|film)\d)'/g)].map((q) => q[1]); assert.ok(n.filter((q) => q.startsWith('stadt')).length >= 8); for (const q of new Set(n)) { const g = gross('assets/ton/' + q + '.ogg'); assert.ok(g > 3e5 && g < 3.2e6, q + ' ' + g); }
  for (const q of ['effekte', 'strasse', 'gitarre1', 'gitarre2', 'eimer', 'epos', 'sieg']) assert.ok(gross('assets/ton/' + q + '.ogg') > 1e5, q); assert.ok(gross('assets/ton/effekte.ogg') < 2.5e6);
  const u = lies('assets/ton/QUELLEN.md'); assert.match(u, /CC0/); for (const q of new Set(n)) assert.ok(u.includes(q), q + ' ohne Quelle');
});
test('Ohne Datei bleibt der alte Klang: klang.js ersetzt erst nach dem Laden', async () => {
  const win = {}; vm.runInNewContext(lies('klang.js'), { window: win, Math, JSON, Object, Map, WeakMap, Promise, Error, fetch: () => Promise.resolve({ ok: false, status: 404 }) }); let n = 0; const S = { punch: () => n++, kontext: () => ({ decodeAudioData: 1 }), stumm: () => false, pegel: () => 1 }; const T = win.CITY_KLANG({ SFX: S }); await T.lade(); assert.strictEqual(T.da, false); S.punch(); assert.strictEqual(n, 1); T.takt(.1);
});
test('Seite: beide Dateien vor game.js, Taste N, Radio unten rechts', () => {
  const h = lies('index.html'); assert.ok(h.indexOf('klang.js?v=') > 0 && h.indexOf('klang.js?v=') < h.indexOf('game.js?v=') && h.indexOf('musik.js?v=') < h.indexOf('game.js?v=')); assert.match(h, /#radio \{ position:fixed; right:/); assert.match(lies('game.js'), /case 'KeyN': if \(RADIO\) RADIO\.naechster\(\)/);
});
