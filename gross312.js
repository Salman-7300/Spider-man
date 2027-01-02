/* ======================= Bus, Laster, Rettung, Feuerwehr 3.12 =======================
   Neben den neuen Pkw standen die grossen Wagen noch wie aus Kisten gebaut
   da. Hier bekommen sie dieselbe Machart: eine Haut, die rund um den Wagen
   laeuft, mit Ecken im Grundriss, schraeger Front, gerundeter Dachkante,
   ausgeschnittenen Radlaeufen und Fenstern, dazu Scheinwerfer mit Linsen.

     huelle(...)  Flaeche ueber (s, y): s laeuft um den Wagen (0 = vorn
                  Mitte, + rechts, - links), y ist die Hoehe
     bus, laster, rettung   liefern Geometrien; Innenraum, Sitze, Lenkrad und
                  Stoss bleiben die vorhandenen aus city-visuals.js/karosse.js

   Die Feuerwehr entsteht weiter in unfall.js aus dem Laster.  (?wagen=alt) */
(function () {
  'use strict';
  const K = window.CITY_KAROSSE; if (!K || !K.sammler312) return;
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, weich = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const plus = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const SCHWARZ = 0x0d1013, PLASTE = 0x1c2024, CHROM = 0x8b949a;
  const linear = (P) => (y) => { if (y <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return mix(P[i - 1][1], P[i][1], (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };

  /* w halbe Breite, zr Heck, Zf(y) Front je Hoehe, z0 ab hier rueckt die Seite mit der Front nach hinten,
     rv/rh Eckradien, bug Woelbung der Front, e(y) Einzug, raeder [z ...], Ra Radlauf, ry Radmitte */
  function huelle(o) {
    const { w, zr, Zf, z0, rv, rh, bug = 0, e, raeder = [], Ra = .56, ry = .46 } = o, zf = o.zf, L1 = w - rv, B1 = rv * Math.PI / 2, L2 = zf - rv - (zr + rh), B2 = rh * Math.PI / 2, L3 = w - rh, S = L1 + B1 + L2 + B2 + L3, ab = (f, y) => (f(y + .004) - f(y - .004)) / .008;
    const sz = (z) => L1 + B1 + (zf - rv - z), sh = (x) => S - x, zs = (s) => zf - rv - (Math.abs(s) - L1 - B1);
    function riss(s) { const k = s < 0 ? -1 : 1, a = Math.abs(s); if (a <= L1) { const u = a / (L1 || 1), n = norm([2 * bug * a / (L1 * L1 || 1), 0, 1]); return [k * a, zf + bug * (1 - u * u), k * n[0], n[2]]; } if (a <= L1 + B1) { const q = (a - L1) / rv; return [k * (L1 + rv * Math.sin(q)), zf - rv + rv * Math.cos(q), k * Math.sin(q), Math.cos(q)]; } if (a <= L1 + B1 + L2) return [k * w, zf - rv - (a - L1 - B1), k, 0]; if (a <= L1 + B1 + L2 + B2) { const q = (a - L1 - B1 - L2) / rh; return [k * (w - rh + rh * Math.cos(q)), zr + rh - rh * Math.sin(q), k * Math.cos(q), -Math.sin(q)]; } return [k * (S - a), zr, 0, -1]; }
    const bogen = (s, y) => { const a = Math.abs(s); if (a < L1 + B1 || a > L1 + B1 + L2) return y; const z = zs(s); for (const q of raeder) { const d = Math.abs(z - q); if (d < Ra) return Math.max(y, ry + Math.sqrt(Ra * Ra - d * d)); } return y; };
    /* -> [Punkt, Richtung] */
    function haut(s, y, hub) { const q = riss(s), t = e(y), dt = ab(e, y), h = hub || 0; let x = q[0] - q[2] * t, z = q[1] - q[3] * t, dz = 0; if (z > z0) { const k = (Zf(y) - z0) / (zf - z0); dz = (z - z0) * ab(Zf, y) / (zf - z0); z = z0 + (z - z0) * k; } const n = norm([q[2], dt - q[3] * dz, q[3]]); return [[x + n[0] * h, y + n[1] * h, z + n[2] * h], n]; }
    const H = { S, sz, sh, zs, haut, L1, B1, riss, bogen };
    /* Netzlinien: glatte Strecken grob, Ecken und Radlaeufe fein */
    H.linien = (F, extra) => { const l = [0], nimm = (v) => { if (v > 1e-4 && v < S - 1e-4) l.push(v); }; const nv = F > .8 ? 4 : 2, na = F > .8 ? 5 : 2, nr = F > .8 ? 11 : 5; for (let i = 1; i <= nv; i++) nimm(L1 * i / nv); for (let i = 1; i <= na; i++) nimm(L1 + B1 * i / na); nimm(L1 + B1 + L2); for (let i = 1; i <= na; i++) nimm(L1 + B1 + L2 + B2 * i / na); for (const q of raeder) for (let i = 0; i <= nr; i++) nimm(sz(q + Ra * Math.cos(Math.PI * i / nr))); l.push(S); const r = l.concat(l.map((v) => -v), extra || []).sort((a, b) => a - b); return r.filter((v, i) => !i || v - r[i - 1] > .004); };
    /* Die Flaeche selbst. loecher: [s0, s1, y0, y1]; farbe(s, y) -> [Farbe, Helligkeit]; innen: Rueckseite */
    H.flaeche = (Z, F, Y, loecher, farbe, opt = {}) => {
      const hub = opt.hub || 0, sg = opt.innen ? -1 : 1, us = H.linien(F, loecher.flatMap((q) => [q[0], q[1]])), M = us.length, P = [], da = new Map();
      for (const y of Y) for (const s of us) P.push(haut(s, bogen(s, y), hub));
      /* Farbe je Feld, nicht je Ecke: sonst verlaufen Lack und Fensterband ineinander */
      const ecke = (k, f) => { const key = k + '|' + f[0] + '|' + f[1]; if (!da.has(key)) { const [p, n] = P[k]; da.set(key, Z.ecke(p, [n[0] * sg, n[1] * sg, n[2] * sg], f[0], f[1])); } return da.get(key); };
      for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < M - 1; i++) { const sm = (us[i] + us[i + 1]) / 2, ym = (Y[j] + Y[j + 1]) / 2; if (loecher.some((q) => sm > q[0] && sm < q[1] && ym > q[2] && ym < q[3]) || opt.weg && opt.weg(sm, ym)) continue; const f = farbe(sm, ym), a = j * M + i, q = [a, a + 1, a + M, a + M + 1].map((k) => ecke(k, f)); Z.drei(q[0], q[1], q[2]); Z.drei(q[1], q[3], q[2]); }
    };
    /* Dach: vom oberen Rand zur Mittellinie */
    H.dach = (Z, F, y, farbe, woelb = .03) => { const us = H.linien(F), T = [0, .2, .6, 1], a = haut(0, y)[0][2], b = haut(S, y)[0][2]; const st = Z.P.length / 3, M = us.length; for (const t of T) for (const s of us) { const p = haut(s, y)[0], mz = klemm(p[2], b + .25, a - .25), q = [mix(p[0], 0, t), y + woelb * (1 - (1 - t) * (1 - t)), mix(p[2], mz, t)]; Z.ecke(q, norm([p[0] * .05 * (1 - t), 1, 0]), farbe, 1); } for (let j = 0; j < T.length - 1; j++) for (let i = 0; i < M - 1; i++) { const k = st + j * M + i; Z.drei(k, k + 1, k + M); Z.drei(k + 1, k + M + 1, k + M); } };
    /* Stueck auf der Haut (Scheibe, Blende, Streifen) */
    H.feld = (Z, s0, s1, y0, y1, hub, fa, hell, m = 4, n = 1) => Z.gitter(m, n, (u, v) => haut(mix(s0, s1, u), mix(y0, y1, v), hub)[0], typeof fa === 'function' ? fa : () => [fa, hell === undefined ? 1 : hell], null, { nor: (u, v) => haut(mix(s0, s1, u), mix(y0, y1, v))[1] });
    H.quer = (s0, s1, y, m = 6, hub = 0) => Array.from({ length: m + 1 }, (_, i) => haut(mix(s0, s1, i / m), y, hub));
    H.senk = (s, y0, y1, m = 2, hub = 0) => Array.from({ length: m + 1 }, (_, i) => haut(s, mix(y0, y1, i / m), hub));
    /* Gummirahmen um ein Loch */
    H.rahmen = (Z, q, b = .030, d = .010, f = SCHWARZ, m = 2) => { const [s0, s1, y0, y1] = q; Z.leiste(H.quer(s0 - b / 2, s1 + b / 2, y0, m), b, d, f); Z.leiste(H.quer(s0 - b / 2, s1 + b / 2, y1, m), b, d, f); Z.leiste(H.senk(s0, y0, y1), b, d, f); Z.leiste(H.senk(s1, y0, y1), b, d, f); };
    /* Radlauf: Lippe aussen, dunkles Gehaeuse innen */
    H.radlauf = (Z, F, f, tief = .42, lippe = .045) => { for (const z of raeder) for (const k of [-1, 1]) { const m = F > .8 ? 14 : 6, R = []; for (let i = 0; i <= m; i++) { const a = mix(-.10, Math.PI + .10, i / m), zz = z + Ra * Math.cos(a), y = ry + Ra * Math.sin(a), h = haut(k * sz(zz), y, 0); R.push([h[0], [k, 0, 0]]); } if (F > .8) Z.leiste(R, lippe, .016, f); Z.gitter(m, 1, (u, v) => { const a = mix(-.3, Math.PI + .3, u), x = mix(w - .01, w - tief, v); return [k * x, ry + Ra * Math.sin(a), z + Ra * Math.cos(a)]; }, () => [0x0b0d0f, 1], null, { nor: (u) => { const a = mix(-.3, Math.PI + .3, u); return [0, -Math.sin(a), -Math.cos(a)]; } }); } };
    /* Scheinwerfer: schwarzes Gehaeuse, Linsen, Tagfahrlicht, Blinker. s von innen nach aussen */
    H.lampe = (Z, L, F, s0, s1, y, h, zahl, blink = true) => { const k = s0 < 0 ? -1 : 1, a = Math.abs(s0), b = Math.abs(s1); H.feld(Z, k * (a - .012), k * (b + .012), y - h / 2 - .012, y + h / 2 + .012, .003, 0x050607, 1, 8, 2); H.feld(Z, k * a, k * b, y - h / 2, y + h / 2, .006, (u, v) => [0x1a2127, .5 + .9 * v], 1, 8, 2);
      L.band(H.quer(k * (a + .012), k * (b - .016), y + h / 2 - .014, 8), .016, .011, 0xffffff); const e = blink ? b - .075 : b - .02; if (blink) H.feld(L, k * (b - .070), k * (b - .018), y - h / 2 + .018, y + h / 2 - .034, .011, 0xffa436, .72, 3, 1);
      for (let i = 0; i < zahl; i++) { const sm = k * mix(a, e, (i + .5) / zahl), r = Math.min(h * .36, (e - a) / zahl * .44), q = haut(sm, y - .010, .008), n = norm([q[1][0] * .5, 0, q[1][2]]); if (F > .8) Z.linse(q[0], n, r, [[1.14, 0x0b0e11], [1.12, 0x8e9aa3, 1, .006], [.98, 0x6a757d, 1, .007], [.9, 0x0d1114, 1, .002]], 14); L.linse(plus(q[0], n, .006), n, r * .80, [[0, 0xffffff], [.32, 0xeaf3ff], [.60, 0x8ea6ba], [.86, 0x32414e], [1, 0x161d23]], F > .8 ? 12 : 6); } };
    return H;
  }
  const rund = (y0, r, grund) => (y) => { const t = klemm((y - y0) / r, 0, .985); return (grund ? grund(y) : 0) + r * (1 - Math.sqrt(1 - t * t)); };   // Dachkante
  const dachY = (y0, r, n) => Array.from({ length: n }, (_, i) => y0 + r * .985 * Math.sin((i + 1) / n * Math.PI / 2));
  const grau = (T, f, k) => new T.Color(f).multiplyScalar(k).getHex();
  function spiegel(Z, x, y, z, s, hoch, farbe, fein) { if (fein) Z.leiste([[[s * (x - .20), y + hoch * .8, z - .04], [0, .3, .95]], [[s * (x - .06), y + hoch * 1.02, z + .05], [0, .3, .95]], [[s * x, y + hoch * .9, z + .05], [0, .3, .95]]], .045, .028, SCHWARZ); Z.kissen(s * x, y, z, .085, hoch, .060, farbe, .42, 1, !fein); Z.gitter(4, 4, (u, v) => [s * x + (u - .5) * .135, y + (v - .5) * hoch * 1.72, z - .0595], 0x8fa3b2, [s * x, y, 99]); }
  function schild(Z, H, s, y, hub = .012) { const q = H.haut(s, y, hub), n = norm([q[1][0], 0, q[1][2]]), g = [n[2], 0, -n[0]]; Z.gitter(1, 1, (u, v) => [q[0][0] + g[0] * (u - .5) * .31, y + (v - .5) * .155, q[0][2] + g[2] * (u - .5) * .31], 0xd6d2bf, null, { nor: () => n }); for (let i = 0; i < 6; i++) Z.gitter(1, 1, (u, v) => { const a = -.105 + i * .042 + (u - .5) * .024; return [q[0][0] + g[0] * a + n[0] * .002, y - .014 + (v - .5) * .066, q[0][2] + g[2] * a + n[2] * .002]; }, 0x1c2c4a, null, { nor: () => n }); }

  /* ---------------- Stadtbus ---------------- */
  function bus(T, typ, farbe, F = 1) {
    const S4 = K.sammler312, A = S4(T), Z = S4(T), G = S4(T), L = S4(T), Br = S4(T), nah = F > .8, B = typ.breite, LG = typ.laenge, w = B / 2, vo = LG / 2, rad = [vo - 2.05, -vo + 1.6], dach = 0xdfe4e2, band = 0x11161a;
    const Zf = linear([[.3, vo - .03], [.55, vo], [1.0, vo], [2.40, vo - .17], [2.75, vo - .23]]), e = rund(2.53, .17, (y) => .030 * weich(.52, .30, y)), H = huelle({ w, zr: -vo, zf: vo, Zf, z0: vo - 1.2, rv: .33, rh: .17, bug: .055, e, raeder: rad, Ra: .56, ry: .46 }), sz = H.sz, R = (a, b, y0, y1) => [sz(b), sz(a), y0, y1], LK = (a, b, y0, y1) => [-sz(a), -sz(b), y0, y1];
    /* Scheiben: rechts sieben, links mit zwei Tueren */
    const u = 1.14, o = 2.36, wr = []; for (const [a, b] of [[-vo + .36, -3.02], [-2.94, -1.62], [-1.54, -.22], [-.14, 1.18], [1.26, 2.58], [2.66, 3.34], [3.44, 4.34]]) wr.push(R(a, b, u, o)); for (const [a, b] of [[-vo + .36, -3.02], [-2.94, -1.98], [-1.90, -.96], [.28, 1.30], [1.38, 2.34], [2.42, 3.16]]) wr.push(LK(a, b, u, o));
    const tuer = [LK(3.39, 3.83, .46, 2.30), LK(3.90, 4.35, .46, 2.30), LK(-.80, -.39, .46, 2.30), LK(-.32, .10, .46, 2.30)], front = [-(H.L1 + H.B1 * .55), H.L1 + H.B1 * .55, .98, 2.30], loch = [...wr, ...tuer, front];
    const Y = [.30, .37, .46, .52, .76, .98, 1.09, u, o, 2.30, 2.42, 2.53, ...dachY(2.53, .17, nah ? 5 : 2)].sort((a, b) => a - b), c = farbe, hell = grau(T, farbe, 1.28);
    const lack = (s, y) => { const a = Math.abs(s), v = a < H.L1 + H.B1 * .8; if (y > 2.425) return [dach, 1]; if (y >= 1.085 && !(a > H.S - w + .17)) return [band, 1]; if (v && y > .965) return [band, 1]; if (y < .42) return [0x1b2024, 1]; return [y > .50 && y < .515 ? hell : c, 1]; };
    H.flaeche(A, F, Y, loch, lack); H.dach(A, F, Y[Y.length - 1], dach, .025);
    H.flaeche(Z, .5, [.50, .98, u, 2.30, o, 2.48], loch, (s, y) => [y < 1.1 ? 0x9aa5a4 : 0xc6cdca, .9], { hub: -.045, innen: true });
    for (const q of wr) { H.feld(G, q[0], q[1], q[2], q[3], -.006, 0xb7d1d6, 1, 1, 1); if (nah) H.rahmen(Z, q, .026, .005, 0x07090b, 1); }
    for (const q of tuer) { H.feld(G, q[0], q[1], q[2], q[3], -.010, 0xb7d1d6, 1, 1, 1); H.rahmen(Z, q, .052, .012, 0x14181c, 1); if (nah) Z.leiste(H.senk(q[0] + (q[1] - q[0]) * (Math.abs(q[0]) > Math.abs(q[1]) ? .84 : .84), .95, 1.75, 1, .012), .022, .022, 0xe0b83c); }
    H.feld(G, front[0], front[1], front[2], front[3], -.006, 0xadc7d1, 1, nah ? 14 : 6, 3); if (nah) { H.rahmen(Z, front, .036, .008, 0x07090b, 12); Z.leiste(H.senk(0, .98, 2.30, 4, 0), .018, .006, 0x0a0c0e); for (const k of [-1, 1]) Z.leiste([H.haut(k * .10, 1.02, .012), H.haut(k * .42, 1.32, .014), H.haut(k * .78, 1.62, .014)], .020, .014, 0x08090b); }
    /* Gesicht: Blende, Scheinwerfer, Lufteinlass, Stossfaenger */
    H.feld(Z, -.50, .50, .80, .93, .004, 0x0a0d10, 1, 8, 1); if (nah) { for (let i = 0; i < 3; i++) Z.leiste(H.quer(-.48, .48, .825 + i * .040, 8, .004), .010, .008, 0x39434a); const m = H.haut(1e-4, .70, .012); Z.linse(m[0], m[1], .062, [[0, 0xe3e8eb], [.55, 0xaab4bb], [.70, 0x20262b], [.9, CHROM], [1.05, 0x8a949b]], 16); }
    for (const k of [-1, 1]) { H.lampe(Z, L, F, k * .60, k * (H.L1 + H.B1 * .62), .715, .165, 2); if (nah) { H.feld(Z, k * .74, k * 1.02, .40, .49, .006, 0x0a0c0e, 1, 4, 1); H.feld(L, k * .80, k * .96, .425, .462, .012, 0xe9f2fa, .8, 3, 1); } }
    H.feld(Z, -.58, .58, .385, .50, .005, 0x07090b, 1, 10, 1); if (nah) for (let i = 0; i < 2; i++) Z.leiste(H.quer(-.56, .56, .42 + i * .04, 8, .005), .009, .008, 0x2c3338); schild(Z, H, 1e-4, .575);
    /* Anzeige ueber der Scheibe */ H.feld(Z, -.98, .98, 2.335, 2.60, .006, 0x06080a, 1, 10, 2);
    /* Heck */
    const hs = (x) => x > 0 ? H.sh(x) : -H.sh(-x); H.feld(Z, hs(.86), hs(.02), 1.46, 2.22, .006, 0x0c1116, 1, 2, 1); H.feld(Z, hs(-.86), hs(-.02), 1.46, 2.22, .006, 0x0c1116, 1, 2, 1); H.feld(Z, hs(.80), hs(.0001), .42, .62, .006, 0x0a0c0e, 1, 2, 1); H.feld(Z, hs(-.80), hs(-.0001), .42, .62, .006, 0x0a0c0e, 1, 2, 1);
    if (nah) for (let i = 0; i < 4; i++) for (const k of [-1, 1]) Z.leiste(H.quer(hs(k * .78), hs(k * .001), .45 + i * .045, 2, .006), .016, .010, 0x30383e);
    for (const k of [-1, 1]) { H.feld(Z, hs(k * 1.02), hs(k * 1.16), .66, 1.34, .005, 0x1a0506, 1, 3, 1); H.feld(Br, hs(k * 1.035), hs(k * 1.145), 1.02, 1.30, .010, 0xffffff, 1, 3, 1); H.feld(Br, hs(k * 1.035), hs(k * 1.145), .70, .80, .010, 0xffffff, .5, 3, 1); H.feld(L, hs(k * 1.035), hs(k * 1.145), .90, .98, .010, 0xffa436, .55, 3, 1); H.feld(Z, hs(k * 1.035), hs(k * 1.145), .82, .88, .010, 0xc7d0d6, .8, 3, 1); H.feld(Br, hs(k * .60), hs(k * .90), 2.46, 2.50, .010, 0xffffff, .9, 2, 1); }
    { const y = .71, z = -vo - .012; Z.gitter(1, 1, (a, b) => [(a - .5) * .31, y + (b - .5) * .155, z], 0xd6d2bf, [0, y, 0]); }
    H.radlauf(Z, F, 0x15191c);
    /* Fugen, Klappen, Seitenblinker, Reflektoren */
    if (nah) { for (const k of [-1, 1]) { for (const z of [-3.95, -2.45, -.95, 1.25].filter((z) => k > 0 || z < -.9 || z > .2)) Z.band(H.senk(k * sz(z), .42, 1.08, 1), .008, .0015, 0x0c0e10); Z.band(H.quer(k * sz(-2.52), k * sz(2.06), .515, 10), .010, .0015, 0x0c0e10); for (const z of [-4.3, -1.9, .9, 3.9]) { const p = H.haut(k * sz(z), .60, .006); if (k > 0 || z < 3) H.feld(L, k * sz(z + .045), k * sz(z - .045), .59, .625, .008, 0xff9a2c, .45, 1, 1); } } }
    for (const k of [-1, 1]) spiegel(Z, w + .20, 1.98, vo + .10, k, .215, 0x14181b, nah);
    /* Dach: Klimageraet, Luke, Leiste */
    A.kissen(0, 2.765, -vo + 2.5, .74, .105, 1.20, 0xc9cfcd, .30, 1, !nah); A.kissen(0, 2.755, 1.55, .58, .080, .82, 0xc9cfcd, .30, 1, !nah); if (nah) for (const z of [-vo + 1.95, -vo + 3.05]) Z.linse([0, 2.872, z], [0, 1, 0], .30, [[0, 0x2c3338], [.25, 0x1a1f23], [.9, 0x0e1114], [1, 0x6d777d, 1, .01]], 16);
    Z.gitter(1, 1, (a, b) => [(a - .5) * (B - .1), .335, (b - .5) * (LG - .2)], 0x101316, null, { nor: () => [0, -1, 0] });
    return { haut: A.ende(), zier: Z.ende(), glas: G.ende(), licht: L.ende(), brems: Br.ende(), raeder: rad, tuer: [3.36, 4.38], anzeige: [0, 2.465, H.haut(0, 2.465, .010)[0][2]] };
  }

  /* ---------------- Lastwagen: Kabine und Kasten ---------------- */
  function laster(T, typ, farbe, F = 1) {
    const S4 = K.sammler312, A = S4(T), Z = S4(T), G = S4(T), L = S4(T), Br = S4(T), nah = F > .8, B = typ.breite, LG = typ.laenge, vo = LG / 2, w = B / 2, hk = vo - 2.28, radV = vo - 1.2;
    const Zf = linear([[.3, vo - .02], [.62, vo], [1.46, vo - .015], [2.30, vo - .30], [2.60, vo - .42]]), e = rund(2.28, .16, (y) => .035 * weich(1.48, 2.3, y) + .02 * weich(.5, .36, y)), H = huelle({ w, zr: hk, zf: vo, Zf, z0: hk + .25, rv: .25, rh: .06, bug: .05, e, raeder: [radV], Ra: .585, ry: .46 }), sz = H.sz;
    const u = 1.50, o = 2.22, seite = [hk + .24, vo - .27], sr = [sz(seite[1]), sz(seite[0]), u, o], sl = [-sr[1], -sr[0], u, o], front = [-(H.L1 + H.B1 * .42), H.L1 + H.B1 * .42, 1.52, 2.20], loch = [sr, sl, front];
    const Y = [.36, .44, .60, .84, 1.06, 1.30, 1.46, u, 1.52, 1.85, 2.20, o, 2.28, ...dachY(2.28, .16, nah ? 5 : 2)];
    const lack = (s, y) => { const a = Math.abs(s), v = a < H.L1 + H.B1 * .9; if (y < .60) return [0x23292e, 1]; if (v && y > 1.455 && y < 2.27 || !v && a < sr[1] + .05 && y > 1.47 && y < 2.25) return [0x12161a, 1]; return [farbe, 1]; };
    H.flaeche(A, F, Y, loch, lack); H.dach(A, F, Y[Y.length - 1], farbe, .03);
    H.flaeche(Z, .5, [.82, 1.30, u, 1.85, o, 2.28], loch, (s, y) => [y < 1.5 ? 0x27313a : 0x8d979b, .9], { hub: -.05, innen: true }); Z.gitter(1, 1, (a, b) => [(a - .5) * (B - .14), 2.30, mix(hk + .1, vo - .45, b)], 0x9aa4a6, null, { nor: () => [0, -1, 0] });
    for (const q of [sr, sl]) { H.feld(G, q[0], q[1], q[2], q[3], -.006, 0xffffff, 1, 2, 2); if (nah) H.rahmen(Z, q, .030, .007, 0x07090b, 2); } H.feld(G, front[0], front[1], front[2], front[3], -.006, 0xffffff, 1, nah ? 12 : 5, 3);
    if (nah) { H.rahmen(Z, front, .036, .009, 0x07090b, 10); for (const k of [-1, 1]) Z.leiste([H.haut(k * .08, 1.545, .012), H.haut(k * .40, 1.70, .014), H.haut(k * .74, 1.84, .014)], .020, .014, 0x08090b); }
    /* Sonnenblende */ Z.gitter(nah ? 12 : 4, 2, (a, b) => { const s = mix(-(H.L1 + H.B1 * .5), H.L1 + H.B1 * .5, a), q = H.haut(s, 2.27, .0)[0], n = H.riss(s); return [q[0] + n[2] * b * .11, 2.29 - .085 * b * b, q[2] + n[3] * b * .17]; }, 0x14181b, [0, 0, 1]); Z.gitter(nah ? 12 : 4, 2, (a, b) => { const s = mix(-(H.L1 + H.B1 * .5), H.L1 + H.B1 * .5, a), q = H.haut(s, 2.27, .0)[0], n = H.riss(s); return [q[0] + n[2] * b * .11, 2.285 - .085 * b * b, q[2] + n[3] * b * .17]; }, 0x0c0f11, [0, 9, 3]);
    if (nah) for (const x of [-.62, 0, .62]) H.feld(L, x - .05, x + .05, 2.345, 2.375, .012, 0xffa436, .7, 2, 1);
    /* Grill, Scheinwerfer, Stossfaenger */
    H.feld(Z, -.78, .78, .90, 1.40, .003, (a, b) => [0x07090b, .8 + .4 * b], 1, 10, 3); if (nah) { for (let i = 0; i < 5; i++) Z.leiste(H.quer(-.745, .745, .955 + i * .092, 10, .004), .046, .020, i === 4 ? CHROM : 0x2b3238); const r = []; for (let i = 0; i <= 10; i++) r.push(H.haut(mix(-.79, .79, i / 10), 1.41, 0)); Z.leiste(r, .020, .016, CHROM); for (const k of [-1, 1]) Z.leiste(H.senk(k * .79, .89, 1.41, 2), .020, .016, CHROM); const m = H.haut(1e-4, 1.23, .030); Z.linse(m[0], m[1], .070, [[0, 0xe3e8eb], [.55, 0xaab4bb], [.70, 0x20262b], [.9, CHROM], [1.05, 0x8a949b]], 16); }
    for (const k of [-1, 1]) { H.lampe(Z, L, F, k * .56, k * (H.L1 + H.B1 * .72), .735, .175, 3); if (nah) { H.feld(Z, k * .62, k * .92, .44, .54, .005, 0x07090b, 1, 4, 1); H.feld(L, k * .70, k * .84, .465, .515, .011, 0xe9f2fa, .8, 3, 1); } }
    H.feld(Z, -.50, .50, .46, .585, .005, 0x0a0c0e, 1, 8, 1); if (nah) for (let i = 0; i < 2; i++) Z.leiste(H.quer(-.48, .48, .50 + i * .045, 6, .005), .010, .008, 0x30383e); schild(Z, H, 1e-4, .665);
    /* Tuer, Griff, Tritt, Radlauf */
    if (nah) for (const k of [-1, 1]) { const zv = vo - .24, zh = hk + .17; Z.band(H.senk(k * sz(zh), .66, 2.27, 4), .010, .0015, 0x0b0d0f); Z.band(H.senk(k * sz(zv), 1.02, 1.49, 2), .010, .0015, 0x0b0d0f); Z.band(H.quer(k * sz(zh), k * sz(radV - .56), .66, 2), .010, .0015, 0x0b0d0f); H.feld(Z, k * sz(hk + .50), k * sz(hk + .28), 1.335, 1.395, .003, 0x0a0c0e, 1, 2, 1); A.kissen(...H.haut(k * sz(hk + .39), 1.378, .018)[0], .010, .013, .095, farbe, .5); Z.kissen(k * (w - .04), .44, hk + .22, .075, .030, .16, 0x3a4147, .3); H.feld(L, k * sz(vo - .36), k * sz(vo - .44), 1.20, 1.235, .008, 0xffa436, .55, 1, 1); }
    H.radlauf(Z, F, 0x15191c, .46, .060);
    for (const k of [-1, 1]) { spiegel(Z, w + .17, 1.92, vo - .20, k, .25, 0x15191c, nah); if (nah) Z.kissen(k * (w + .17), 1.52, vo - .20, .075, .085, .055, 0x15191c, .42); }
    /* Windleitblech: Kante des Kastens wird weich angestroemt */
    { const zb = hk - .10, zvn = (a) => hk + 1.02 - .10 * a * a; A.gitter(nah ? 14 : 6, nah ? 6 : 3, (a, b) => { const x = (a - .5) * 2, r = 1 - Math.pow(Math.abs(x), 6) * .55, t = b; return [x * (w - .12), 2.40 + .39 * Math.sin(t * Math.PI / 2) * (.35 + .65 * r), mix(zvn(x), zb + .05, Math.pow(t, .8))]; }, farbe, [0, 2.0, hk + .2]); for (const k of [-1, 1]) A.gitter(nah ? 8 : 4, 1, (a, b) => { const h = .39 * Math.sin(Math.pow(a, 1 / .8) * Math.PI / 2) * (.35 + .65 * .45); return [k * (w - .12), 2.38 + b * (h + .02), mix(zvn(1), zb + .05, a)]; }, grau(T, farbe, .92), [0, 2.4, hk]); }
    return { haut: A.ende(), zier: Z.ende(), glas: G.ende(), licht: L.ende(), hk };
  }

  /* ---------------- Rettungswagen ---------------- */
  function rettung(T, F = 1) {
    const S4 = K.sammler312, A = S4(T), Z = S4(T), G = S4(T), L = S4(T), Br = S4(T), nah = F > .8, WEISS = 0xc9cecc, ROT = 0xc2281f, GELB = 0xe3d94a, zh = .62;
    /* Kabine mit kurzer Haube */
    const w = .99, zf = 2.62, Zf = linear([[.3, 2.58], [.50, zf], [.86, 2.60], [.97, 2.52], [1.05, 2.40], [1.20, 2.16], [1.24, 2.12], [2.00, 1.76], [2.14, 1.66]]), e = rund(1.98, .14, (y) => .055 * weich(1.15, 2.05, y) + .02 * weich(.45, .32, y)), H = huelle({ w, zr: zh, zf, Zf, z0: .95, rv: .30, rh: .02, bug: .07, e, raeder: [1.76], Ra: .50, ry: .41 }), sz = H.sz;
    const u = 1.24, o = 1.95, sr = [sz(2.28), sz(.84), u, o], sl = [-sr[1], -sr[0], u, o], front = [-(H.L1 + H.B1 * .5), H.L1 + H.B1 * .5, 1.26, 1.94], loch = [sr, sl, front];
    const Y = [.32, .36, .40, .45, .50, .70, .86, .92, .97, 1.01, 1.05, 1.12, 1.20, u, 1.26, 1.60, 1.94, o, 1.98, ...dachY(1.98, .14, nah ? 5 : 2)], lack = (s, y) => { const a = Math.abs(s); if (y < .47) return [0x1d2226, 1]; if (y > 1.215 && y < 1.965 && a < sr[1] + .04) return [0x12161a, 1]; return [WEISS, 1]; };
    H.flaeche(A, F, Y, loch, lack); H.dach(A, F, Y[Y.length - 1], WEISS, .02);
    H.flaeche(Z, .5, [.64, 1.05, u, 1.60, o, 2.0], loch, (s, y) => [y < 1.2 ? 0x2c353b : 0xa7afb0, .9], { hub: -.045, innen: true, weg: (s, y) => Math.abs(s) < H.L1 + H.B1 && y < 1.24 });
    for (const q of [sr, sl]) { H.feld(G, q[0], q[1], q[2], q[3], -.005, 0xb7d6db, 1, 3, 2); if (nah) H.rahmen(Z, q, .028, .006, 0x07090b, 3); } H.feld(G, front[0], front[1], front[2], front[3], -.005, 0xa7c6cc, 1, nah ? 12 : 5, 3); if (nah) { H.rahmen(Z, front, .034, .008, 0x07090b, 10); for (const k of [-1, 1]) Z.leiste([H.haut(k * .06, 1.275, .012), H.haut(k * .36, 1.42, .013), H.haut(k * .68, 1.56, .013)], .018, .012, 0x08090b); }
    /* Haubenfuge, Grill, Lichter */
    if (nah) { Z.band(H.quer(-(H.L1 + H.B1 * .55), H.L1 + H.B1 * .55, .965, 20), .011, .006, 0x0b0d0f); for (const k of [-1, 1]) { Z.band([H.haut(k * (H.L1 + H.B1 * .55), .955), H.haut(k * (H.L1 + H.B1 * .62), 1.08), H.haut(k * (H.L1 + H.B1 * .62), 1.20)], .010, .0015, 0x0b0d0f); Z.band(H.senk(k * sz(.78), .52, 1.97, 3), .010, .0015, 0x0b0d0f); } }
    H.feld(Z, -.46, .46, .70, .90, .003, (a, b) => [0x07090b, .8 + .4 * b], 1, 10, 2); if (nah) { for (let i = 0; i < 4; i++) Z.leiste(H.quer(-.44, .44, .725 + i * .050, 8, .003), .014, .011, i === 3 ? CHROM : 0x2c343a); const m = H.haut(1e-4, .81, .020); Z.linse(m[0], m[1], .052, [[0, 0xe3e8eb], [.55, 0xaab4bb], [.70, 0x20262b], [.9, CHROM], [1.05, 0x8a949b]], 16); }
    for (const k of [-1, 1]) { H.lampe(Z, L, F, k * .52, k * (H.L1 + H.B1 * .80), .815, .165, 2); if (nah) { H.feld(Z, k * .62, k * .84, .42, .51, .005, 0x07090b, 1, 4, 1); H.feld(L, k * .68, k * .78, .445, .485, .011, 0xe9f2fa, .8, 3, 1); H.feld(L, k * .30, k * .40, .60, .635, .012, 0x4f95ff, .9, 2, 1); } }
    H.feld(Z, -.54, .54, .40, .50, .008, 0x0a0c0e, 1, 8, 4); schild(Z, H, 1e-4, .585, .016); H.radlauf(Z, F, 0x15191c, .40, .045);
    for (const k of [-1, 1]) { spiegel(Z, w + .15, 1.48, 1.98, k, .165, 0x15191c, nah); if (nah) { H.feld(Z, k * sz(1.06), k * sz(.86), 1.105, 1.155, .003, 0x0a0c0e, 1, 2, 1); A.kissen(...H.haut(k * sz(.96), 1.142, .016)[0], .009, .012, .085, WEISS, .5); } }
    /* Kasten */
    const bw = 1.065, br = -2.47, M = huelle({ w: bw, zr: br, zf: .76, Zf: () => .76, z0: 9, rv: .10, rh: .09, bug: 0, e: rund(2.28, .12, (y) => .015 * weich(.56, .46, y)), raeder: [-1.64], Ra: .50, ry: .41 }), mz = M.sz, MY = [.44, .52, .56, .98, 1.27, 1.9, 2.28, ...dachY(2.28, .12, nah ? 4 : 2)];
    M.flaeche(A, F, MY, [], (s, y) => [y < .54 ? 0x1d2226 : WEISS, 1]); M.dach(A, F, MY[MY.length - 1], WEISS, .03); M.radlauf(Z, F, 0x15191c, .40, .045);
    /* Warnstreifen: rote und gelbe Felder versetzt, an Kasten und Kabine */
    for (const k of [-1, 1]) { const n = 9, za = br + .12, ze = .70, d = (ze - za) / n; for (let i = 0; i < n; i++) for (const r of [0, 1]) M.feld(Z, k * mz(za + i * d), k * mz(za + (i + 1) * d), .98 + r * .145, .98 + (r + 1) * .145, .004, (i + r) % 2 ? GELB : ROT, 1, 1, 1); for (let i = 0; i < 4; i++) for (const r of [0, 1]) { const a = .66 + i * .33, b = a + .33; if (b < 2.0) H.feld(Z, k * sz(a), k * sz(b), .94 + r * .085, .94 + (r + 1) * .085, .004, (i + r) % 2 ? GELB : ROT, 1, 2, 1); }
      M.feld(Z, k * mz(br + .10), k * mz(-2.19), .60, .635, .004, ROT, 1, 1, 1); M.feld(Z, k * mz(-1.09), k * mz(.72), .60, .635, .004, ROT, 1, 1, 1); if (nah) { for (const z of [-.28, .52]) Z.band(M.senk(k * mz(z), .60, 2.24, 1), .010, .0045, 0x59636a); M.feld(Z, k * mz(-.20), k * mz(.44), 1.50, 2.02, .003, 0x1a2329, 1, 1, 1); Z.leiste(M.quer(k * mz(-.22), k * mz(-.05), 1.38, 1, .004), .035, .022, 0x59636a); for (const z of [-2.1, .3]) { M.feld(L, k * mz(z - .09), k * mz(z + .09), 2.13, 2.19, .012, 0x4f95ff, .95, 1, 1); M.feld(Z, k * mz(z - .11), k * mz(z + .11), 2.11, 2.21, .006, 0x0c0f12, 1, 1, 1); } } }
    /* Hecktueren */
    const hs = (x) => x > 0 ? M.sh(x) : -M.sh(-x); for (const k of [-1, 1]) { M.feld(Z, hs(k * .84), hs(k * .10), 1.52, 2.10, .005, 0x15202a, 1, 1, 1); for (let i = 0; i < 6; i++) M.feld(Z, hs(k * (.90 - i * .145)), hs(k * (.90 - (i + 1) * .145 + (i === 5 ? .005 : 0))), .62, 1.38, .004, (i + (k > 0 ? 1 : 0)) % 2 ? GELB : ROT, 1, 1, 1); M.feld(Z, hs(k * .955), hs(k * 1.035), .70, 1.36, .006, 0x1a0506, 1, 2, 1); M.feld(Br, hs(k * .965), hs(k * 1.028), 1.10, 1.33, .011, 0xffffff, 1, 2, 1); M.feld(Br, hs(k * .965), hs(k * 1.028), .73, .84, .011, 0xffffff, .5, 2, 1); M.feld(L, hs(k * .965), hs(k * 1.028), .95, 1.05, .011, 0xffa436, .55, 2, 1); if (nah) { Z.leiste(M.senk(hs(k * .055), .80, 2.0, 1, .006), .022, .022, 0x8b959b); for (const y of [.75, 1.45, 2.15]) Z.kissen(k * .93, y, br - .012, .045, .03, .016, 0x8b959b, .4); } }
    Z.gitter(1, 1, (a, b) => [(a - .5) * .016, mix(.58, 2.20, b), br - .007], 0x0c0e10, [0, 1, 0]); Z.kissen(0, .46, br - .03, .98, .055, .10, 0x2a3036, .3, 1, !nah); Z.gitter(1, 1, (a, b) => [(a - .5) * .31, .535 + (b - .5) * .13, br - .135], 0xd6d2bf, [0, .5, 0]);
    Z.gitter(1, 1, (a, b) => [(a - .5) * 1.9, .46, mix(br + .1, 2.4, b)], 0x101316, null, { nor: () => [0, -1, 0] });
    A.kissen(0, 2.42, -1.0, .56, .060, .70, 0xcfd5d3, .30, 1, !nah);
    return { haut: A.ende(), zier: Z.ende(), glas: G.ende(), licht: L.ende(), brems: Br.ende(), seite: bw };
  }

  /* Je Bauart und Farbe einmal rechnen, dazu die grobe Fassung fuer weiter weg */
  const lager = new Map();
  const holen = (key, bau) => { if (!lager.has(key)) { const a = bau(1), b = bau(.4); for (const k of ['haut', 'zier', 'glas', 'licht', 'brems']) if (a[k]) a[k].userData.fernForm = b[k]; lager.set(key, a); } return lager.get(key); };
  window.CITY_GROSS312 = {
    bus: (T, typ, farbe) => holen('bus|' + farbe + '|' + typ.laenge + '|' + typ.breite, (F) => bus(T, typ, farbe, F)),
    laster: (T, typ, farbe) => holen('lkw|' + farbe + '|' + typ.laenge + '|' + typ.breite, (F) => laster(T, typ, farbe, F)),
    rettung: (T) => holen('rtw', (F) => rettung(T, F)), huelle
  };
})();
