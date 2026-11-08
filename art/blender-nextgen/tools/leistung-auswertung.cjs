'use strict';
/* Auswertung der Leistungsreihe (leistung-varianten.cjs, A..D x Runden).
   Je Variante: Median und Spannweite ueber die Runden fuer gesamt/strasse/dach/luft,
   Gegneranteil, Zustand beim Einfrieren (Gegnerzahl, Modelle, aktive Wagen) und
   Zeit bis bereit. Zusaetzlich die Korrelation "Wagen/Zivis beim Einfrieren" gegen calls,
   damit sichtbar wird, was die Streuung wirklich treibt.
   node leistung-auswertung.cjs <ordner> [> bericht.json] */
const fs = require('node:fs'), path = require('node:path');
const dir = process.argv[2];
const NAMEN = { A: 'f4f2b2b (Referenz)', B: '+Enforcer v1', C: '+Enforcer v2 (2 Calls)', D: '+Enforcer v2 + Web-Hero v2' };
const med = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const runde = (x) => Math.round(x * 10) / 10;
const korr = (xs, ys) => { const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sx += (xs[i] - mx) ** 2; sy += (ys[i] - my) ** 2; }
  return sx && sy ? +(sxy / Math.sqrt(sx * sy)).toFixed(2) : null; };
const laeufe = fs.readdirSync(dir).filter((f) => /^[A-D]\d+\.json$/.test(f)).map((f) => ({ v: f[0], r: +f.slice(1, -5), j: JSON.parse(fs.readFileSync(path.join(dir, f))) }));
const aus = { varianten: {}, alleLaeufe: [] };
for (const v of 'ABCD') {
  const L = laeufe.filter((l) => l.v === v).sort((a, b) => a.r - b.r);
  if (!L.length) continue;
  const feld = (f) => { const w = L.map(f); return { median: runde(med(w)), min: runde(Math.min(...w)), max: runde(Math.max(...w)), werte: w.map(runde) }; };
  aus.varianten[v] = { name: NAMEN[v], runden: L.length,
    gesamt: feld((l) => l.j.gesamt.calls), strasse: feld((l) => l.j.proLage.strasse.calls), dach: feld((l) => l.j.proLage.dach.calls),
    luft: feld((l) => l.j.proLage.luft.calls), gesamtOhneGegner: feld((l) => l.j.gesamt.callsOhneGegner),
    luftOhneGegner: feld((l) => l.j.proLage.luft.callsOhneGegner),
    gegnerAnteil: feld((l) => l.j.gesamt.gegnerAnteil), gegnerAnteilMax: feld((l) => l.j.gesamt.gegnerAnteilMax),
    dreieckeMio: feld((l) => l.j.gesamt.dreiecke / 1e6), tBereitS: feld((l) => l.j.tBereitMs / 1000),
    heapMB: feld((l) => (l.j.mem && l.j.mem.jsHeapMB) || 0),
    wagenAktiv: feld((l) => l.j.lage0.wagenAktiv), zivis: feld((l) => l.j.lage0.zivis), gegner: feld((l) => l.j.lage0.gegner),
    modelle: L.map((l) => l.j.lage0.modelle), held: L[0].j.lage0.held, enforcer: L[0].j.lage0.enforcer };
  for (const l of L) aus.alleLaeufe.push({ lauf: v + l.r, calls: l.j.gesamt.calls, ohneGegner: l.j.gesamt.callsOhneGegner,
    luft: l.j.proLage.luft.calls, wagenAktiv: l.j.lage0.wagenAktiv, zivis: l.j.lage0.zivis, tBereitS: runde(l.j.tBereitMs / 1000) });
}
const A = aus.alleLaeufe;
if (A.length > 3) aus.korrelation = {
  callsZuWagenAktiv: korr(A.map((a) => a.wagenAktiv), A.map((a) => a.calls)),
  callsZuZivis: korr(A.map((a) => a.zivis), A.map((a) => a.calls)),
  callsZuBereitzeit: korr(A.map((a) => a.tBereitS), A.map((a) => a.calls)) };
/* Gleiche Stelle, gleiche Runde: Differenz zur Referenz je Probe (ohne Gegner), Median */
aus.probenDiffZuA = {};
for (const v of 'BCD') {
  const d = [];
  for (const l of laeufe.filter((x) => x.v === v)) {
    const a = laeufe.find((x) => x.v === 'A' && x.r === l.r); if (!a) continue;
    l.j.probenRoh.forEach((p, i) => d.push(p.calls - a.j.probenRoh[i].calls));
  }
  if (d.length) aus.probenDiffZuA[v] = { median: med(d), min: Math.min(...d), max: Math.max(...d), n: d.length };
}
console.log(JSON.stringify(aus, null, 1));
