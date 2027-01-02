/* Rechnet neben dem Spiel, auf einem eigenen Prozessorkern, einfachere
   Fassungen von Netzen (Aufrufe und Erklaerung in stufen.js).
   Vereinfacht wird mit meshoptimizer (MIT, lib/meshopt_simplifier.js). */
'use strict';
importScripts('lib/meshopt_simplifier.js?v=1');
let satz = null, neu = new Int32Array(0);
/* Gleiche Ecken zusammenlegen: je Ecke die Nummer der ersten gleichen (wie in stapel.js) */
function dicht(L, n) {
  let gr = 1; while (gr < n * 2) gr *= 2; const tafel = new Int32Array(gr).fill(-1), auf = new Uint32Array(n), P = L[0][0], ps = L[0][1], Q = L.length > 1 ? L[1][0] : null, s1 = Q ? L[1][1] : 0; let weg = 0;
  for (let i = 0; i < n; i++) {
    let h = Math.imul(P[i * ps], 73856093) ^ Math.imul(P[i * ps + 1], 19349663) ^ Math.imul(P[i * ps + 2], 83492791); for (let j = 0; j < s1; j++) h = Math.imul(h ^ Q[i * s1 + j], 2654435); h ^= h >>> 15; h &= gr - 1;
    for (;;) { const q = tafel[h]; if (q < 0) { tafel[h] = i; auf[i] = i; break; } let gleich = true; for (let l = 0; gleich && l < L.length; l++) { const F = L[l][0], s = L[l][1]; for (let j = 0; j < s; j++) if (F[i * s + j] !== F[q * s + j]) { gleich = false; break; } } if (gleich) { auf[i] = q; weg++; break; } h = (h + 1) & (gr - 1); }
  }
  return { auf, weg };
}
/* Aus den rohen Listen: Ort und daneben alles, was beim Vereinfachen als Abweichung zaehlt.
   Beim Bild richtet sich das Gewicht danach, wie viel davon auf einem Meter liegt. */
function bereite(r, I) {
  const n = r.P.n, s = (r.N ? 3 : 0) + (r.C ? 3 : 0) + (r.U ? 2 : 0) || 1, P = new Float32Array(n * 3), A = new Float32Array(n * s), w = [], lies = (q, i, k) => q.F[i * q.s + q.o + k] / q.t; let z = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = lies(r.P, i, k);
  if (r.N) { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) A[i * s + k] = lies(r.N, i, k); w.push(.3, .3, .3); z = 3; }
  if (r.C) { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) A[i * s + z + k] = lies(r.C, i, k); w.push(.6, .6, .6); z += 3; }
  if (r.U) {
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) A[i * s + z + k] = lies(r.U, i, k);
    let lp = 0, lu = 0, m = 0; const sch = Math.max(3, Math.floor(I.length / 900) * 3); for (let i = 0; i + 1 < I.length; i += sch) { const x = I[i], y = I[i + 1], d = Math.hypot(P[x * 3] - P[y * 3], P[x * 3 + 1] - P[y * 3 + 1], P[x * 3 + 2] - P[y * 3 + 2]); if (d < 1e-6) continue; lp += d; lu += Math.hypot(A[x * s + z] - A[y * s + z], A[x * s + z + 1] - A[y * s + z + 1]); m++; }
    const g = m && lu > 1e-6 ? Math.max(.05, Math.min(60, .7 / (lu / lp * (lp / m)))) : .5; w.push(g, g);
  }
  if (!w.length) w.push(0); return { P, A, s, w };
}
/* Ein Stueck Dreiecksliste: nur seine eigenen Ecken heraussuchen, vereinfachen, zuruecknummerieren */
function einfach(I, fehler, fahnen, faktor, bis) {
  const { P, A, s, w } = satz, m = I.length, alt = new Uint32Array(m), K = new Uint32Array(m); let z = 0;
  for (let i = 0; i < m; i++) { const a = I[i]; let q = neu[a]; if (q < 0) { q = neu[a] = z; alt[z++] = a; } K[i] = q; }
  const p = new Float32Array(z * 3), q = new Float32Array(z * s); for (let i = 0; i < z; i++) { const a = alt[i]; neu[a] = -1; p[i * 3] = P[a * 3]; p[i * 3 + 1] = P[a * 3 + 1]; p[i * 3 + 2] = P[a * 3 + 2]; for (let j = 0; j < s; j++) q[i * s + j] = A[a * s + j]; }
  const aus = []; let L = K, davor = 0;
  for (let nr = 0; nr < fehler.length; nr++) {
    const e = fehler[nr], g = faktor ? w.map((x) => x * faktor[nr]) : w; if (bis) { L = K.subarray(0, bis[nr]); davor = 0; } let r = L; if (L.length >= 24) { try { r = MeshoptSimplifier.simplifyWithAttributes(L, p, 3, q, s, g, null, 0, Math.sqrt(Math.max(1e-10, e * e - davor * davor)), fahnen)[0]; } catch (x) { r = L; } }
    if (r.length < L.length * .85) { L = r; davor = e; }
    const b = new Uint32Array(L.length); for (let i = 0; i < b.length; i++) b[i] = alt[L[i]]; aus.push(b);
  }
  return aus;
}
const FAHNEN = ['ErrorAbsolute', 'Prune', 'Permissive'], HAUT = ['ErrorAbsolute', 'Prune', 'Permissive', 'RegularizeLight'];
let folge = MeshoptSimplifier.ready;
onmessage = (ev) => { const m = ev.data; folge = folge.then(() => {
  if (m.art === 'dicht') { const r = dicht(m.L, m.n); postMessage({ nr: m.nr, weg: r.weg, auf: r.auf }, [r.auf.buffer]); return; }
  if (m.satz || m.roh) { satz = m.satz || bereite(m.roh, m.I); const n = satz.P.length / 3; if (neu.length < n) neu = new Int32Array(n).fill(-1); }
  const n = m.I.length, ab = m.ab || [0, n], teile = ab.length - 1, k = m.fehler.length, stufen = m.fehler.map(() => ({ l: [], ab: new Uint32Array(teile + 1), n: 0 }));
  for (let t = 0; t < teile; t++) { const I = m.I.subarray(ab[t], ab[t + 1]), r = einfach(I, m.fehler, m.haut ? HAUT : FAHNEN, m.faktor, m.bis); for (let i = 0; i < k; i++) { const S = stufen[i]; S.l.push(r[i]); S.n += r[i].length; S.ab[t + 1] = S.n; } }
  const weit = satz.P.length / 3 > 65535, aus = [], fort = []; for (const S of stufen) { const I = new (weit ? Uint32Array : Uint16Array)(S.n); let z = 0; for (const l of S.l) { I.set(l, z); z += l.length; } aus.push({ I, ab: S.ab }); fort.push(I.buffer, S.ab.buffer); }
  postMessage({ nr: m.nr, stufen: aus }, fort);
}).catch((x) => postMessage({ nr: m.nr, fehler: String(x && x.message || x) })); };
