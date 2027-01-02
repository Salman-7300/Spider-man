/* Zeitrennen (rennen.js) und Funk mit Einsatzpause (funk.js) */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..');
function lade(datei) { const window = {}; new Function('window', fs.readFileSync(path.join(W, datei), 'utf8'))(window); return window; }
const R = lade('rennen.js').CITY_RENNEN, F = lade('funk.js');
const HELDEN = ['haupt', 'kobalt', 'orkan', 'sehne', 'basalt'];

test('jeder Held hat drei Level, und sie werden laenger', () => {
  for (const h of HELDEN) { assert.ok(R.ARTEN[h], h); assert.equal(R.STRECKEN[h].length, 3); const n = R.STRECKEN[h].map((s) => s.length); assert.ok(n[0] < n[1] && n[1] < n[2], h + ' ' + n); }
});
test('Gold ist schneller als Silber, Silber schneller als Bronze, jedes Level braucht laenger', () => {
  for (const h of HELDEN) { R.ZEITEN[h].forEach((z) => assert.ok(z[0] < z[1] && z[1] < z[2], h)); for (let m = 0; m < 3; m++) assert.ok(R.ZEITEN[h][0][m] < R.ZEITEN[h][1][m] && R.ZEITEN[h][1][m] < R.ZEITEN[h][2][m], h); }
});
test('die Medaille richtet sich nach der Zeit', () => {
  const [g, s, b] = R.ZEITEN.haupt[0]; assert.equal(R.medaille('haupt', 1, g), 3); assert.equal(R.medaille('haupt', 1, g + .1), 2); assert.equal(R.medaille('haupt', 1, s + .1), 1); assert.equal(R.medaille('haupt', 1, b + .1), 0);
});
test('Gold liegt ueber der Zeit, die der Selbstlaeufer braucht', () => {
  const lauf = { haupt: [12.2, 28, 45], kobalt: [19.2, 32.7, 49.4], orkan: [13.4, 24.2, 40.3], basalt: [16.4, 30.4, 47.3] };
  for (const h in lauf) lauf[h].forEach((t, i) => assert.ok(R.ZEITEN[h][i][0] > t * 1.15, h + (i + 1)));
});
test('jeder Held rennt auf seine Art', () => {
  assert.deepEqual(HELDEN.map((h) => R.ARTEN[h].art), ['ring', 'ring', 'ring', 'tor', 'platte']);
  for (const p of R.STRECKEN.sehne.flat()) { const q = Math.abs(p[0] % 1) > .2, l = Math.abs(p[1] % 1) > .2; assert.ok(q !== l, 'Tor steht nicht mitten im Block: ' + p); }
});

function funk(menge = 'normal') {
  const z = { betrieb: false, kampf: false, pausiert: false, nein: false, gesagt: [] };
  const f = F.CITY_FUNK({ zufall: () => .5, menge: () => menge, hud: () => null, touch: () => false, melde: (t) => z.gesagt.push(t), klang() {}, nein: () => z.nein, pausiert: () => z.pausiert, betrieb: () => z.betrieb, kampf: () => z.kampf });
  const t = (s) => { for (let i = 0; i < s * 10; i++) f.takt(.1); }; return { f, z, t };
}
test('nach einem Einsatz ist mindestens eine Minute Ruhe', () => {
  const { f, z, t } = funk(); t(5); z.betrieb = true; t(20); z.betrieb = false; t(59); assert.ok(!f.dran()); t(32); assert.ok(f.dran());
});
test('nur einer kommt dran, nach zwoelf Sekunden darf auch der andere', () => {
  const { f, z, t } = funk(); t(5); z.betrieb = true; t(5); z.betrieb = false; t(76); assert.equal([f.bereit('stadt'), f.bereit('auftrag')].filter(Boolean).length, 1); t(13); assert.ok(f.bereit('stadt') && f.bereit('auftrag'));
});
test('der Regler aendert die Pause', () => {
  const soll = (m) => { const { f } = funk(m); f.neuesSoll(); return f.soll; }; assert.ok(soll('selten') >= 120); assert.equal(soll('normal'), 75); assert.ok(soll('viel') < 30);
});
test('eine Rempelei haelt die Uhr nur an, eine Schlaegerei stellt sie zurueck', () => {
  const { f, z, t } = funk(); t(20); const s = f.seit; z.kampf = true; t(5); assert.ok(Math.abs(f.seit - s) < .2); t(6); assert.equal(f.seit, 0);
});
test('drinnen und im Film steht die Uhr', () => { const { f, z, t } = funk(); t(10); const s = f.seit; z.pausiert = true; t(50); assert.equal(f.seit, s); });
test('eine Anfrage: annehmen startet, liegen lassen kostet nichts', () => {
  const { f, z, t } = funk(); let n = 0; assert.ok(f.biete({ titel: 'a', text: 'b', zeichen: 'c', tun: () => { n++; } })); assert.ok(!f.biete({ tun() {} })); assert.ok(f.taste()); assert.equal(n, 1); assert.equal(f.an, null);
  f.biete({ tun: () => { n++; } }); t(17); assert.equal(f.an, null); assert.equal(n, 1); assert.equal(f.taste(), false); assert.deepEqual(z.gesagt, []);
});
const game = fs.readFileSync(path.join(W, 'game.js'), 'utf8');
test('Ignorieren kostet kein Ansehen', () => {
  assert.match(game, /if \(erfolg \|\| dabei\) setzeRuf\(erfolg \? \+5 : -4\)/); assert.match(game, /if \(e\.dabei\) setzeRuf\(-3\)/); assert.match(game, /if \(c\.vonMir && liegenMein\+\+ === 0\) setzeRuf/);
});
test('Rennen und Fahrauftraege starten nicht von selbst', () => {
  assert.ok(!/moeglich\.push\('rennen'\)/.test(game)); assert.match(game, /if \(FUNK \? funkBiete\(art\) : starteAuftrag\(art\)\)/);
});
test('Einstellung, Skripte und Speicherplatz sind da', () => {
  const html = fs.readFileSync(path.join(W, 'index.html'), 'utf8'); for (const t of ['id="setEinsatz"', 'value="selten"', 'value="viel"', 'funk.js', 'rennen.js']) assert.ok(html.includes(t), t); assert.match(game, /rennen: \{\},/);
});
