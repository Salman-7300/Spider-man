/* ======================= Karosserien 3.12 =======================
   Die Wagen bis 3.11 waren rund wie ein Stueck Seife: ein Koerper ohne
   Kanten, duenne Saeulen, aufgemalte Lichter. Hier entsteht jede Bauart neu,
   so wie ein Auto gezeichnet wird:

     Grundriss   eine Linie rund um den Wagen, vorn und hinten mit Ecken
     Schnitt     Schweller, Lichtkante, Hohlkehle unter der Schulter, Schulter
     Haube       eigene Flaeche zwischen den Kotfluegeln, mit Sicken und Fuge
     Kanzel      A-, B- und C-Saeule, Dachholm, gewoelbte Scheiben
     Gesicht     Scheinwerfer mit Linsen und Tagfahrlicht, die um die Ecke
                 laufen, Grill mit Lamellen, Lufteinlaesse, Rueckleuchten

   Die Haut wird je Punkt ausgerechnet, auch ihre Richtung. Deshalb laufen
   Spiegelungen ruhig ueber den ganzen Wagen. Sitze, Lenkrad, Tuer, Beulen und
   Stoss benutzen dieselben Masse (S) wie vorher.
   Ersetzt bauen() und rad() in karosse.js.   (?wagen=alt) */
(function () {
  'use strict';
  const K = window.CITY_KAROSSE; if (!K || /[?&]wagen=alt/.test(window.location ? window.location.search : '')) return;
  const SCHWARZ = 0x0d1013, PLASTE = 0x1c2024, CHROM = 0x8b949a, GUMMI = 0x131619;
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, weich = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hoch = Math.pow;
  const glocke = (x, m, b) => Math.exp(-((x - m) / b) * ((x - m) / b));
  const plus = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], weg = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /* weiche Kurve durch Stuetzpunkte ohne Ueberschwingen */
  function kurve(P) { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(d[n - 2]);
    return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; }

  function sammler(T) {
    const P = [], N = [], C = [], I = [], c = new T.Color(), S = {
      P, N, C, I, ecke(p, n, f, k) { c.setHex(f); k = k === undefined ? 1 : k; P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c.r * k, c.g * k, c.b * k); return P.length / 3 - 1; },
      /* fn(u, v) -> [x, y, z]; farbe: Zahl oder fn(u, v, p) -> [Farbe, Helligkeit]; innen: Punkt auf der Rueckseite
         us, vs: eigene Teilung; nor(u, v): Richtung, wenn sie bekannt ist */
      gitter(m, n, fn, farbe, innen, o = {}) {
        const us = o.us || Array.from({ length: m + 1 }, (_, i) => i / m), vs = o.vs || Array.from({ length: n + 1 }, (_, i) => i / n), s = P.length / 3, h = 1e-3, L = []; let w = 0;
        for (const v of vs) for (const u of us) { const p = fn(u, v); let q = o.nor ? o.nor(u, v) : null; if (!q) { const a = weg(fn(Math.min(1, u + h), v), fn(Math.max(0, u - h), v)), b = weg(fn(u, Math.min(1, v + h)), fn(u, Math.max(0, v - h))); q = norm(kreuz(a, b)); } L.push([p, q]); if (innen) w += punkt(q, weg(p, innen)); }
        const sg = w < 0 ? -1 : 1; let i = 0; for (const v of vs) for (const u of us) { const [p, q] = L[i++], f = typeof farbe === 'function' ? farbe(u, v, p) : [farbe, 1]; S.ecke(p, sg < 0 ? [-q[0], -q[1], -q[2]] : q, f[0], f[1]); }
        const M = us.length; for (let j = 0; j < vs.length - 1; j++) for (let k = 0; k < M - 1; k++) { const a = s + j * M + k, b = a + 1, d = a + M, e = d + 1; S.drei(a, b, d); S.drei(b, e, d); } return S; },
      /* Dreieck so herum, dass es zur Richtung seiner Ecken passt; leere fallen weg */
      drei(a, b, d) { const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], B = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], D = [P[d * 3], P[d * 3 + 1], P[d * 3 + 2]], q = kreuz(weg(B, A), weg(D, A)), l = Math.hypot(...q); if (l < 1e-9) return; const r = q[0] * (N[a * 3] + N[b * 3] + N[d * 3]) + q[1] * (N[a * 3 + 1] + N[b * 3 + 1] + N[d * 3 + 1]) + q[2] * (N[a * 3 + 2] + N[b * 3 + 2] + N[d * 3 + 2]); if (r < 0) I.push(a, d, b); else I.push(a, b, d); },
      /* Streifen auf einer Flaeche: L = [[Punkt, Richtung], ...] */
      band(L, breit, hub, f, k) { const n = L.length, s = P.length / 3, B = (i) => Array.isArray(breit) ? mix(breit[0], breit[1], i / (n - 1)) : breit; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)][0], b = L[Math.min(n - 1, i + 1)][0], q = norm(kreuz(weg(b, a), L[i][1])), p = plus(L[i][0], L[i][1], hub); for (const e of [-.5, .5]) S.ecke(plus(p, q, e * B(i)), L[i][1], f, k); } for (let i = 0; i < n - 1; i++) { const a = s + i * 2; S.drei(a, a + 1, a + 2); S.drei(a + 1, a + 3, a + 2); } return S; },
      /* Leiste mit Dicke: flacher Ruecken, zwei Flanken */
      leiste(L, breit, dick, f, k) { const n = L.length, B = (i) => Array.isArray(breit) ? mix(breit[0], breit[1], i / (n - 1)) : breit, R = L.map(([p, r], i) => { const a = L[Math.max(0, i - 1)][0], b = L[Math.min(n - 1, i + 1)][0], q = norm(kreuz(weg(b, a), r)), h = B(i) / 2; return [plus(p, q, -h), plus(plus(p, q, -h * .82), r, dick), plus(plus(p, q, h * .82), r, dick), plus(p, q, h), q, r]; });
        for (const [u, v, w] of [[0, 1, 4], [1, 2, 5], [2, 3, 4]]) { const s = P.length / 3; for (const r of R) { const q = w === 5 ? r[5] : norm(plus(u ? r[4] : [-r[4][0], -r[4][1], -r[4][2]], r[5], .55)); S.ecke(r[u], q, f, k); S.ecke(r[v], q, f, k); } for (let i = 0; i < n - 1; i++) { const a = s + i * 2; S.drei(a, a + 1, a + 2); S.drei(a + 1, a + 3, a + 2); } } return S; },
      kissen(x, y, z, a, b, d, f, hart, k, grob) { const e = hart || .4, q = (v) => Math.sign(v) * hoch(Math.abs(v), e); return S.gitter(grob ? 8 : 12, grob ? 4 : 6, (u, t) => { const w = u * 6.28318, h = (t - .5) * 3.1414, r = q(Math.cos(h)); return [x + a * r * q(Math.cos(w)), y + b * q(Math.sin(h)), z + d * r * q(Math.sin(w))]; }, f, [x, y, z], { nor: (u, t) => { const w = u * 6.28318, h = (t - .5) * 3.1414, p2 = (v) => Math.sign(v) * hoch(Math.abs(v), 2 - e); return norm([p2(Math.cos(h)) * p2(Math.cos(w)) / a, p2(Math.sin(h)) / b, p2(Math.cos(h)) * p2(Math.sin(w)) / d]); } }); },
      rohr(x, y, z, r, l, f, achse, m = 16) { return S.gitter(m, 1, (u, t) => { const w = u * 6.28318, p = Math.cos(w) * r, q = Math.sin(w) * r, h = (t - .5) * l; return achse === 'x' ? [x + h, y + p, z + q] : [x + p, y + q, z + h]; }, f, [x, y, z]); },
      /* Scheibe senkrecht zu r, Farben von innen nach aussen */
      linse(p, r, rad, F, m = 12) { const a = norm(Math.abs(r[1]) > .9 ? kreuz(r, [0, 0, 1]) : kreuz([0, 1, 0], r)), b = kreuz(r, a); return S.gitter(m, F.length - 1, (u, v) => { const w = u * 6.28318, q = rad * (F[Math.round(v * (F.length - 1))][0]); return plus(plus(plus(p, a, Math.cos(w) * q), b, Math.sin(w) * q), r, F[Math.round(v * (F.length - 1))][3] || 0); }, (u, v) => { const g = F[Math.round(v * (F.length - 1))]; return [g[1], g[2] === undefined ? 1 : g[2]]; }, null, { nor: () => r }); },
      ende() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(P.length / 3 > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; }
    }; return S;
  }

  /* Eigenheiten je Bauart. eckV/eckH: wie eckig der Grundriss vorn und hinten ist, bug: Tiefe der Rundung */
  const STIL = {
    stadt: { low: .20, WM: .935, eckV: 3.5, eckH: 4.0, tiefV: .80, tiefH: .55, grill: 'breit', licht: 'schmal', heck: 'band', chrom: 0 },
    limo: { low: .20, WM: .945, eckV: 3.7, eckH: 4.2, tiefV: .78, tiefH: .55, grill: 'hoch', licht: 'winkel', heck: 'breit', chrom: 1 },
    sport: { low: .17, WM: .955, eckV: 3.1, eckH: 3.6, tiefV: .92, tiefH: .60, grill: 'tief', licht: 'schlitz', heck: 'band', chrom: 0 },
    suv: { low: .28, WM: .955, eckV: 4.2, eckH: 4.8, tiefV: .66, tiefH: .46, grill: 'gross', licht: 'winkel', heck: 'hoch', chrom: 0, schutz: 1 },
    pickup: { low: .38, WM: .965, eckV: 4.8, eckH: 7, tiefV: .56, tiefH: .30, grill: 'wuchtig', licht: 'block', heck: 'hoch', chrom: 1, schutz: 1 },
    van: { low: .26, WM: .955, eckV: 4.2, eckH: 7.5, tiefV: .62, tiefH: .30, grill: 'schlicht', licht: 'block', heck: 'hoch', chrom: 0, schutz: 1 },
    klein: { low: .22, WM: .915, eckV: 3.3, eckH: 3.9, tiefV: .62, tiefH: .50, grill: 'klein', licht: 'rund', heck: 'rund', chrom: 1 },
    cabrio: { low: .19, WM: .93, eckV: 3.3, eckH: 3.7, tiefV: .84, tiefH: .62, grill: 'tief', licht: 'schmal', heck: 'breit', chrom: 1 },
    klassiker: { low: .27, WM: .94, eckV: 4.6, eckH: 4.6, tiefV: .58, tiefH: .58, grill: 'chrom', licht: 'doppel', heck: 'flosse', chrom: 1 },
    muscle: { low: .22, WM: .95, eckV: 4.3, eckH: 4.6, tiefV: .60, tiefH: .50, grill: 'maske', licht: 'maske', heck: 'drei', chrom: 0 },
  };

  /* nah: volle Form. fern (.40): gleiche Linien, ein Zehntel der Dreiecke */
  function bauen(T, S, farbe, W, fein) {
    const art = S.art || (S.sport ? 'sport' : S.suv ? 'suv' : S.premium ? 'limo' : 'stadt'), A = STIL[art], F = fein || 1, nah = F > .8, Q = (x, min = 2) => Math.max(min, Math.round(x * F));
    const H = S.hl || 2.32, b = S.belt, n = S.nose, R = S.roof, f = S.foot || 1.0, a = S.a, c = S.c, t = S.tail, w = S.width, rad = S.rad || .35, rz = S.rz || [1.36, -1.36], van = art === 'van', pick = art === 'pickup', offen = !!S.offen, steil = t < -H + .42, { low, WM } = A;
    const B = sammler(T), Z = sammler(T), G = sammler(T), L = sammler(T), Br = sammler(T), zwei = S.serie === 'trail' ? 0x15191c : S.serie === 'ev' ? 0x0f1418 : { klein: 0xeef0ee, klassiker: 0xf0ead8 }[art], dach = zwei ? new T.Color(zwei).multiplyScalar(.86).getHex() : farbe;
    const mitte = [0, .62, 0];

    /* ---- Grundriss: halbe Linie von hinten Mitte ueber die Flanke nach vorn Mitte ---- */
    const vA = H - A.tiefV, hA = -H + A.tiefH, roh = []; {
      const M = 260; for (let i = 0; i <= M; i++) { const g = (1 - i / M) * Math.PI / 2; roh.push([WM * hoch(Math.cos(g), 2 / A.eckH), hA - A.tiefH * hoch(Math.sin(g), 2 / A.eckH)]); }
      for (let i = 1; i < 120; i++) { const z = mix(hA, vA, i / 120); roh.push([WM, z]); } for (let i = 0; i <= M; i++) { const g = i / M * Math.PI / 2; roh.push([WM * hoch(Math.cos(g), 2 / A.eckV), vA + A.tiefV * hoch(Math.sin(g), 2 / A.eckV)]); } }
    const bogen = [0]; for (let i = 1; i < roh.length; i++) bogen.push(bogen[i - 1] + Math.hypot(roh[i][0] - roh[i - 1][0], roh[i][1] - roh[i - 1][1])); const GES = bogen[bogen.length - 1];
    const such = (l) => { let u = 0, o = bogen.length - 1; while (o - u > 1) { const m = u + o >> 1; if (bogen[m] <= l) u = m; else o = m; } return [u, klemm((l - bogen[u]) / (bogen[o] - bogen[u] || 1), 0, 1)]; };
    const riss = (l) => { const [i, q] = such(klemm(l, 0, GES)); return [mix(roh[i][0], roh[i + 1][0], q), mix(roh[i][1], roh[i + 1][1], q)]; };
    const quer = (l) => { const h = .035; if (l < h * .5) return [0, -1]; if (l > GES - h * .5) return [0, 1]; const p = riss(l - h), q = riss(l + h), dx = q[0] - p[0], dz = q[1] - p[1], k = Math.hypot(dx, dz) || 1; return [dz / k, -dx / k]; };      // nach aussen
    const bei = (z) => { let u = 0, o = GES; for (let i = 0; i < 30; i++) { const m = (u + o) / 2; if (riss(m)[1] < z) u = m; else o = m; } return (u + o) / 2; };

    /* ---- Oberkante rund um den Wagen (Guertel, Haubenkante, Heckkante) ---- */
    const heckH = pick || van ? b : steil ? b - .05 : art === 'klassiker' ? b - .06 : b - .045, hab = kurve([[-H - .01, heckH - .018], [-H + .30, heckH], [Math.min(t, -H + .5) + .1, heckH + .012], [-.5, b], [f - .30, b - .012], [f + .05, b - .045], [mix(f, H, .5), mix(b, n, .52) + .035], [H - .30, n + .030], [H + .01, n]].filter((q, i, l) => !i || q[0] > l[i - 1][0] + .02));
    const lauf = (z) => { for (const q of rz) { const r = rad + (A.schutz ? .068 : .050), d = z - q; if (Math.abs(d) < r) return rad + Math.sqrt(r * r - d * d) * (1.0); } return 0; }, arch = rad + (A.schutz ? .068 : .050);
    const unten = (z, vz) => low + (A.schutz ? .05 : .03) * weich(.55, 1, Math.abs(vz)) + .02 * weich(H - .9, H, Math.abs(z));
    const schulter = (z) => hab(z) - (art === 'klassiker' ? .085 : .105) - .035 * weich(-.2, -H, z) + .02 * weich(1.2, H, z), falz = (z) => mix(low + .20, low + .25, weich(H, -H, z));
    /* ---- Schnitt: wie weit die Haut hinter dem Grundriss liegt ---- */
    function zurueck(l, y, z, nz) {
      const o = hab(z), ys = schulter(z), yf = falz(z), vorn = weich(.35, .93, nz), hint = weich(.35, .93, -nz), flanke = 1 - vorn - hint; let d = 0;
      { let s; const k = .012; if (y > ys) { const q = (y - ys) / Math.max(.02, o - ys); s = .010 + .052 * hoch(q, 1.5) + .016 * q; } else if (y > yf) { const q = (ys - y) / (ys - yf); s = .010 + (art === 'klassiker' ? .010 : .030) * hoch(Math.sin(Math.PI * hoch(q, .58)), 1.25) - .006 * q; s = mix(s, .010, 0) + k * 0; } else { const q = (yf - y) / Math.max(.02, yf - low); s = .004 + .058 * hoch(q, 1.7); }
        for (const q of rz) { const e = Math.hypot(z - q, y - rad) - arch; if (e > -.06 && y > .2) s -= (A.schutz ? .010 : .024) * Math.exp(-Math.pow(Math.max(0, e) / .13, 2)) * weich(o, o - .16, y); } d += s * flanke; }
      if (vorn > 0) { const q = klemm((y - low) / (n - low), 0, 1.1); let s = art === 'klassiker' || art === 'muscle' ? .035 * hoch(1 - q, 2) + .018 * q : van || pick ? .050 * hoch(1 - klemm(q / .42, 0, 1), 1.8) + (q > .42 ? (q - .42) * (van ? .26 : .07) : 0) : .070 * hoch(1 - klemm(q / .36, 0, 1), 1.7) + (q > .36 ? .165 * hoch((q - .36) / .64, 1.35) * (art === 'sport' ? 1.35 : 1) : 0); s += .010 * glocke(q, .60, .045); d += s * vorn; }
      if (hint > 0) { const q = klemm((y - low) / (heckH - low), 0, 1.1); let s = .060 * hoch(1 - klemm(q / .34, 0, 1), 1.7) + .034 * weich(.47, .53, q) + (q > .5 ? .035 * (q - .5) : 0) - (steil || pick || van ? 0 : .030 * glocke(q, 1.0, .09)); if (steil) s += .05 * hoch(klemm((q - .5) / .5, 0, 1), 1.5); d += s * hint; }
      return d;
    }
    const haut = (l, y) => { const p = riss(l), q = quer(l), d = zurueck(l, y, p[1], q[1]); return [p[0] - q[0] * d, y, p[1] - q[1] * d]; };
    const hautN = (l, y) => { const h = .006, a1 = klemm(l + h, 0, GES), a0 = klemm(l - h, 0, GES), d = weg(haut(a1, y), haut(a0, y)), e = weg(haut(l, y + h), haut(l, y - h)), q = norm(kreuz(e, d)), g = quer(l); return q[0] * g[0] + q[2] * g[1] < 0 ? [-q[0], -q[1], -q[2]] : q; };
    const spiegel = (p, s) => [p[0] * s, p[1], p[2]];
    /* Punkt auf der Haut, gemessen ab Wagenmitte vorn (oder hinten): l > 0 rechts, l < 0 links */
    const vor = (l, y, vorn = true) => { const s = l < 0 ? -1 : 1, g = vorn ? GES - Math.abs(l) : Math.abs(l); const q = hautN(g, y); return [spiegel(plus(haut(g, y), q, .0035), s), spiegel(q, s)]; };
    const aufSeite = (z, y, s) => { const l = bei(z), p = haut(l, y), q = hautN(l, y); return [s * p[0], y, p[2], s * q[0], q[1], q[2]]; };
    const seite2 = (z, y, s) => { const q = aufSeite(z, y, s), h = .0025; return [[q[0] + q[3] * h, q[1] + q[4] * h, q[2] + q[5] * h], [q[3], q[4], q[5]]]; };
    /* Rolle oben: wie weit die Schulter nach innen laeuft, bis Haube, Scheibe oder Heckdeckel beginnt */
    const rolle = (z, nz) => { const tuer = weich(f + .18, f - .06, z) * weich(t - .05, t + .12, z); const g = mix(.095, offen ? .05 : .034, pick && z < t ? .0 : tuer); return mix(g, .055, weich(.4, .9, Math.abs(nz))); };
    const rand = (l, v) => { const p = riss(l), q = quer(l), o = hab(p[1]), e = haut(l, o), r = rolle(p[1], q[1]), g = v * Math.PI / 2; return [e[0] - q[0] * r * Math.sin(g), o + (r * .30 + .004) * (1 - Math.cos(g)) * .0 + r * .34 * Math.sin(g) * (1 - .35 * Math.sin(g)), e[2] - q[1] * r * Math.sin(g)]; };

    /* ---- Teilung: dicht an Ecken und Radlaeufen ---- */
    const st = []; { let g = 0; const gew = [0]; for (let i = 1; i < roh.length; i++) { const q0 = quer(bogen[i - 1]), q1 = quer(bogen[i]), dw = Math.acos(klemm(q0[0] * q1[0] + q0[1] * q1[1], -1, 1)); g += (bogen[i] - bogen[i - 1]) / (nah ? .24 : .46) + dw / (nah ? .19 : .52); gew.push(g); } const m = Math.ceil(g); let i = 0; for (let k = 0; k <= m; k++) { const z = g * k / m; while (i < gew.length - 2 && gew[i + 1] < z) i++; st.push(mix(bogen[i], bogen[i + 1], klemm((z - gew[i]) / (gew[i + 1] - gew[i] || 1), 0, 1))); }
      for (const q of rz) { const m2 = Q(13, 5); for (let k = 0; k <= m2; k++) st.push(bei(q - arch * Math.cos(Math.PI * k / m2))); if (nah) st.push(bei(q - arch - .014), bei(q + arch + .014)); } for (const z of [f, f + .1, t, t + .1]) st.push(bei(z)); }
    const ST = Array.from(new Set(st.map((x) => +x.toFixed(4)))).sort((x, y) => x - y).filter((x, i, l) => !i || x - l[i - 1] > .006 || i === l.length - 1); ST[0] = 0; ST[ST.length - 1] = GES;
    /* Reihen von unten nach oben, an den Kanten eng */
    /* Vorn und hinten sitzen die Kanten anders als an der Flanke: dort eigene Hoehen */
    const VORN = [0, .14, .27, .37, .47, .56, .61, .68, .77, .86, .94, 1], HINT = [0, .15, .30, .42, .48, .53, .60, .69, .78, .87, .94, 1];
    const reihe = (z, j, nz) => { if (j !== undefined && nz && Math.abs(nz) > .35) { const g = weich(.35, .85, Math.abs(nz)), o = hab(z), q = nah ? (nz > 0 ? VORN : HINT)[j] : [0, .36, .58, .84, 1][j]; return mix(reihe(z, j), mix(low, o, q), g); } const o = hab(z), ys = schulter(z), yf = falz(z), E = nah ? [low, mix(low, yf, .36), mix(low, yf, .78), yf + .008, mix(yf, ys, .24), mix(yf, ys, .50), mix(yf, ys, .76), ys - .014, ys, ys + .014, mix(ys, o, .55), o] : [low, yf, mix(yf, ys, .5), ys, o]; return j === undefined ? E.length : E[j]; }, NR = reihe(0), NV = nah ? 3 : 1;
    const ao = (z, y) => { const nr = Math.min(...rz.map((q) => Math.hypot(z - q, y - rad) - rad)); return (.70 + .30 * weich(low - .02, low + .22, y)) * (.72 + .28 * weich(.03, .16, nr)); };
    for (const s of [-1, 1]) {
      const i0 = B.P.length / 3, M = ST.length, VT = NR + NV;
      for (let j = 0; j < VT; j++) for (let i = 0; i < M; i++) { const l = ST[i], p0 = riss(l), z = p0[1], q = quer(l); let p, N;
        if (j < NR) { const y = reihe(z, j, q[1]), u = unten(z, q[1]), la = lauf(z), yy = Math.max(y, u, la); p = haut(l, yy); N = hautN(l, yy); B.ecke(spiegel(p, s), spiegel(N, s), farbe, ao(z, yy)); }
        else { const v = (j - NR + 1) / NV, h = .02; p = rand(l, v); const d = weg(rand(klemm(l + .006, 0, GES), v), rand(klemm(l - .006, 0, GES), v)), e = weg(rand(l, Math.min(1, v + h)), rand(l, v - h)); N = norm(kreuz(e, d)); if (N[1] < 0) N = [-N[0], -N[1], -N[2]]; B.ecke(spiegel(p, s), spiegel(N, s), farbe, 1); } }
      for (let j = 0; j < VT - 1; j++) for (let i = 0; i < M - 1; i++) { const k = i0 + j * M + i; B.drei(k, k + 1, k + M); B.drei(k + 1, k + M + 1, k + M); }
      /* Radlauf: umgelegte Kante, dunkle Schale, bei Gelaendewagen Kunststoff */
      for (const q of rz) { const m = Q(13, 5), ort = (u, tief, gr) => { const g = Math.PI * u, z = q - (arch + gr) * Math.cos(g), y = Math.max(low - .01, rad + (arch + gr) * Math.sin(g)), p = aufSeite(z, Math.max(y, lauf(z)), s); return [p[0] - s * tief, y, z]; };
        B.gitter(m, 1, (u, v) => ort(u, .034 * v, -.004 * v), (u, v) => [farbe, .62 - .30 * v], [0, rad - 3, q]); Z.gitter(Q(9, 4), 1, (u, v) => { const g = Math.PI * u; return [s * mix(WM - .05, .52, v), Math.max(.14, rad + (arch - .006) * Math.sin(g)), q - (arch - .006) * Math.cos(g)]; }, 0x090b0d, [0, rad + 9, q]); Z.gitter(1, 1, (u, v) => [s * .53, mix(.14, rad + arch, v), q + (u - .5) * 2 * arch], 0x07090b, [0, .5, q]);
        if (A.schutz && nah) { const Q2 = []; for (let i = 0; i <= 14; i++) { const g = Math.PI * (.01 + .98 * i / 14), z = q - (arch + .026) * Math.cos(g), y = rad + (arch + .026) * Math.sin(g), p = seite2(z, Math.max(y, low + .03), s); Q2.push([[p[0][0], y, z], p[1]]); } Z.leiste(Q2, .062, .012, PLASTE); } }
      /* Schwellerleiste */
      if (nah) { const z0 = rz[1] + arch + .03, z1 = rz[0] - arch - .03, Q2 = []; for (let i = 0; i <= 10; i++) { const p = seite2(mix(z0, z1, i / 10), low + (A.schutz ? .050 : .026), s); Q2.push(p); } Z.leiste(Q2, A.schutz ? .11 : .058, .010, PLASTE); if (A.schutz) { const Q3 = []; for (let i = 0; i <= 10; i++) Q3.push(seite2(mix(z0, z1, i / 10), low + .20, s)); Z.leiste(Q3, .050, .010, PLASTE); } }
    }
    Z.gitter(1, 1, (u, v) => [(u - .5) * 1.66, low + .02, (v - .5) * (2 * H - .34)], 0x090b0d, [0, 9, 0]);

    /* ---- Haube und Heckdeckel: Flaeche zwischen vier Kanten ---- */
    const kante = (l) => rand(l, 1), ecke45 = (vorn) => { let l = vorn ? GES : 0; for (let i = 0; i < 400; i++) { const q = quer(l); if (Math.abs(q[1]) < .72) break; l += vorn ? -.005 : .005; } return l; };
    function deckel(vorn, l0, quermitte, woelb, sicke, name) {
      const l1 = ecke45(vorn), S2 = (v) => kante(mix(l0, l1, v)), e0 = S2(0), e1 = S2(1), C = (u) => quermitte((u - .5) * 2, e0), K2 = (u) => { const e = (u - .5) * 2, p = kante(vorn ? mix(GES, l1, Math.abs(e)) : mix(0, l1, Math.abs(e))); return [p[0] * Math.sign(e || 1), p[1], p[2]]; };
      const flach = (u, v) => { const r = S2(v), li = [-r[0], r[1], r[2]], A2 = C(u), B2 = K2(u), m = (k) => mix(li[k], r[k], u) + mix(A2[k], B2[k], v) - mix(mix(k ? e0[k] : -e0[0], k ? e0[k] : e0[0], u), mix(k ? e1[k] : -e1[0], k ? e1[k] : e1[0], u), v), e = Math.abs(u - .5) * 2, rest = (1 - hoch(e, 3.2)); return [m(0), m(1) + woelb * rest * Math.sin(Math.PI * klemm(v * .86 + .08, 0, 1)) * (.55 + .45 * (1 - v)) + (sicke ? sicke * (weich(.50, .62, e) - weich(.62, .98, e)) * weich(1, .55, v) * weich(-.1, .25, v) : 0), m(2)]; };
      const us = nah ? [0, .03, .09, .16, .19, .22, .25, .28, .36, .5, .64, .72, .75, .78, .81, .84, .91, .97, 1] : null; B.gitter(Q(16, 4), Q(13, 3), flach, farbe, [0, b - 2, vorn ? H - .6 : -H + .5], { us });
      if (nah) { /* Fuge rundum */ const N1 = (u, v) => { const h = .004, d = weg(flach(Math.min(1, u + h), v), flach(Math.max(0, u - h), v)), g = weg(flach(u, Math.min(1, v + h)), flach(u, Math.max(0, v - h))), q = norm(kreuz(d, g)); return q[1] < 0 ? [-q[0], -q[1], -q[2]] : q; }; for (const s of [.004, .996]) Z.band(Array.from({ length: 11 }, (_, i) => [flach(s, i / 10 * .985), N1(s, i / 10 * .985)]), .0125, .0042, 0x0b0c0e); Z.band(Array.from({ length: 15 }, (_, i) => [flach(mix(.004, .996, i / 14), .985), N1(mix(.004, .996, i / 14), .985)]), .0125, .0042, 0x0b0c0e); }
      return flach;
    }
    const cowl = (e, r) => [e * r[0], r[1] + .012 * (1 - e * e), r[2] + (van ? .10 : .165) * (1 - Math.pow(Math.abs(e), 2.2))], lF = bei(f), lT = bei(t);
    const haube = deckel(true, lF, cowl, van ? .020 : art === 'klassiker' ? .050 : .040, art === 'sport' || art === 'muscle' ? .020 : van ? 0 : .012);
    const glasH = (e, r) => [e * r[0], r[1] + .008 * (1 - e * e), r[2] - (steil ? .05 : .11) * (1 - Math.pow(Math.abs(e), 2.2))]; if (!pick) deckel(false, lT, glasH, .018, 0);

    /* ---- Kanzel ---- */
    const holm = R - .060, kB = (z) => { const p = kante(bei(z)); return p; }, baucht = (v) => .024 * Math.sin(Math.PI * v), dZ = (z) => .012 * hoch((z - (a + c) / 2) / ((a - c) / 2 + .01), 2);
    if (!offen) {
      const post = S.post !== undefined ? S.post : S.seat.z - .40, zB = (g) => mix(t, f, g), zO = (g) => mix(c, a, g), ort = (g, v, ab = 0) => { const p = kB(zB(g)), x1 = w + .010 - dZ(zO(g)), z = mix(zB(g), zO(g), v); return [mix(p[0], x1, v) + baucht(v) + ab, mix(p[1], holm, v), z]; };
      const gAt = (z, v) => (z - mix(t, c, v)) / (mix(f, a, v) - mix(t, c, v)), ortN = (g, v) => { const h = .004, q = norm(kreuz(weg(ort(g, Math.min(1, v + h)), ort(g, Math.max(0, v - h))), weg(ort(Math.min(1, g + h), v), ort(Math.max(0, g - h), v)))); return q[0] < 0 ? [-q[0], -q[1], -q[2]] : q; };
      const streif = (ziel, g0, g1, v0, v1, ab, fa, hell, mu, mv, s) => ziel.gitter(Q(mu), Q(mv), (u, v) => { const vv = mix(v0, v1, v), g = mix(g0(vv), g1(vv), u), p = ort(g, vv), q = ortN(g, vv); return spiegel(plus(p, q, ab), s); }, [].concat(fa)[0] === undefined ? fa : () => [fa, hell], [0, b + .25, (a + c) / 2]);
      const wA = (v) => 1 - mix(.050, .042, v) / (f - t), gB0 = (v) => gAt(mix(post, post - .05, v) - .045, v), gB1 = (v) => gAt(mix(post, post - .05, v) + .045, v), cu = van ? 0 : steil ? .13 : art === 'klassiker' ? .24 : art === 'sport' || art === 'muscle' ? .30 : .27, co = steil ? .10 : art === 'sport' ? .30 : .17, gC = van ? gB0 : (v) => mix(cu, co, v) / mix(f - t, a - c, v), vG = .925;
      const g0 = () => 0, g1 = () => 1;
      for (const s of [-1, 1]) {
        streif(G, gC, gB0, .0, vG, -.004, 0xffffff, 1, 7, 5, s); streif(G, gB1, wA, .0, vG, -.004, 0xffffff, 1, 7, 5, s);
        streif(B, g0, gC, 0, vG, .002, dach, .95, van ? 10 : 6, 6, s); streif(B, wA, g1, 0, vG, .004, art === 'sport' || S.serie ? 0x0f1316 : dach, .95, 2, 7, s); streif(B, g0, g1, vG, 1, .003, dach, 1, 16, 3, s);
        streif(Z, gB0, gB1, 0, vG, .001, 0x0a0c0e, 1, 2, 5, s);
        if (nah) {
          const linie = (gf, v0, v1, m) => Array.from({ length: m + 1 }, (_, i) => { const v = mix(v0, v1, i / m), g = gf(v); return [spiegel(ort(g, v), s), spiegel(ortN(g, v), s)]; }), laengs = (v, ga, gb, m) => Array.from({ length: m + 1 }, (_, i) => { const g = mix(ga, gb, i / m); return [spiegel(ort(g, v), s), spiegel(ortN(g, v), s)]; }), zier = A.chrom ? CHROM : 0x0b0d0f;
          Z.leiste(laengs(.030, gC(.03) - .006, wA(.03) + .004, 9), .020, .012, zier); Z.leiste(laengs(vG - .004, gC(vG) - .004, wA(vG) + .003, 9), .014, .007, A.chrom ? CHROM : 0x0b0d0f); Z.leiste(linie(gC, .01, vG, 5), .016, .007, zier); Z.leiste(linie(wA, .01, vG, 5), .012, .006, 0x0b0d0f);
          if (!van && !S.zweisitzer && !steil && art !== 'sport' && art !== 'muscle') Z.leiste(linie((v) => gC(v) + mix(.24, .10, v) / (f - t), .01, vG, 5), .016, .005, 0x0b0d0f); if (steil && !van) Z.leiste(linie((v) => gC(v) + mix(.52, .44, v) / (f - t), .01, vG, 5), .050, .004, 0x0a0c0e);
        }
      }
      /* Frontscheibe, Heckscheibe */
      const scheibe = (ziel, unten2, oben2, bu, bo, sg, rr, fa, hell, ab) => ziel.gitter(Q(14, 4), Q(7, 2), (u, v) => { const e = (u - .5) * 2, x = mix(unten2[0] - rr, oben2[0] - rr, v), k = 1 - hoch(Math.abs(e), 2.2); return [e * (x + baucht(v) * .6), mix(unten2[1], oben2[1], v) + .018 * k * v + .030 * Math.sin(Math.PI * v) * .5 + ab, mix(unten2[2], oben2[2], v) + sg * (mix(bu, bo, v) * k + .020 * Math.sin(Math.PI * v) + ab)]; }, () => [fa, hell], [0, b - .3, (a + c) / 2]);
      const fu = kB(f), fo = [w - dZ(a), holm + .018, a], hu = kB(t), ho = [w - dZ(c), holm + .018, c], bO = .070, bH = steil ? .030 : .055;
      scheibe(G, [fu[0], fu[1] + .016, fu[2]], fo, van ? .10 : .165, bO, 1, .030, 0xffffff, 1, 0); if (van) scheibe(B, [hu[0], hu[1], hu[2]], ho, .05, .03, -1, .0, dach, .95, 0); else scheibe(G, [hu[0], hu[1] + .014, hu[2]], ho, steil ? .05 : .11, bH, -1, .030, 0xffffff, 1, 0);
      if (nah) { /* schwarzer Rand, Wischer, Wasserkasten */
        const rahmen = (un, ob, bu, bo, sg, y0) => { const P2 = (e, v) => { const k = 1 - hoch(Math.abs(e), 2.2), x = mix(un[0], ob[0], v) - .030; return [e * (x + baucht(v) * .6), mix(un[1] + y0, ob[1], v) + .018 * k * v + .030 * Math.sin(Math.PI * v) * .5, mix(un[2], ob[2], v) + sg * (mix(bu, bo, v) * k + .020 * Math.sin(Math.PI * v))]; }, N2 = (e, v) => { const h = .01, q = norm(kreuz(weg(P2(e + h, v), P2(e - h, v)), weg(P2(e, Math.min(1, v + h)), P2(e, Math.max(0, v - h))))); return q[2] * sg < 0 ? [-q[0], -q[1], -q[2]] : q; };
          Z.band(Array.from({ length: 15 }, (_, i) => { const e = mix(-.99, .99, i / 14); return [P2(e, .022), N2(e, .03)]; }), .050, .003, 0x08090b); Z.band(Array.from({ length: 15 }, (_, i) => { const e = mix(-.99, .99, i / 14); return [P2(e, .975), N2(e, .97)]; }), .046, .003, 0x08090b); for (const e of [-.985, .985]) Z.band(Array.from({ length: 8 }, (_, i) => [P2(e, i / 7), N2(e, klemm(i / 7, .02, .98))]), .034, .003, 0x08090b); return [P2, N2]; };
        const [P2, N2] = rahmen(fu, fo, van ? .10 : .165, bO, 1, .016); if (!van) rahmen(hu, ho, steil ? .05 : .11, bH, -1, .014);
        for (const [e0, e1, v1] of [[.52, -.06, .10], [-.10, -.66, .09]]) Z.leiste(Array.from({ length: 8 }, (_, i) => { const u = i / 7, e = mix(e0, e1, u), v = .03 + v1 * Math.sin(u * 1.3) * .6; return [P2(e, v), N2(e, v)]; }), .014, .016, 0x0a0c0e);
        Z.kissen(0, holm - .02, a - .02, .11, .035, .035, 0x101316, .5); }
      Z.gitter(Q(12, 4), 1, (u, v) => { const e = (u - .5) * 2, r = [fu[0], fu[1], fu[2]], p = cowl(e, r); return [p[0] * .985, p[1] + .004 + .014 * v, p[2] - .035 * v + .012]; }, 0x0b0d10, [0, 0, f - 1]);
      /* Dach: aussen rund in den Holm */
      const dachY = (e, v) => { const end = Math.min(weich(0, .09, v), weich(1, .93, v)), k = hoch(1 - hoch(Math.abs(e), 4.2), .55), L2 = .020 * Math.sin(Math.PI * klemm(v, 0, 1)); return mix(holm + .018, R - .012 + L2, k * (.62 + .38 * end)) + (1 - k) * -.018; }, zRand = (e, v) => { const k = 1 - hoch(Math.abs(e), 2.2); return mix(c - bH * k, a + bO * k, v); }, pano = nah && (S.serie === 'ev' || S.premium && !S.sport && !S.suv);
      B.gitter(Q(16, 4), Q(14, 3), (u, v) => { const e = (u - .5) * 2, z = zRand(e, v); return [e * (w + .010 - dZ(klemm(z, c, a))), dachY(e, v), z]; }, dach, [0, 0, (a + c) / 2], { us: nah ? [0, .012, .03, .06, .10, .16, .24, .34, .42, .5, .58, .66, .76, .84, .90, .94, .97, .988, 1] : null });
      if (pano) Z.gitter(12, 10, (u, v) => { const e = (u - .5) * 1.66, q = mix(.16, .97, v), z = zRand(e, q); return [e * w, dachY(e, q) + .004, z]; }, 0x07090c, [0, 0, 0]);
      if (A.schutz && !pick && !van) for (const s of [-1, 1]) { Z.leiste(Array.from({ length: 11 }, (_, i) => { const v = i / 10; return [[s * (w - .085), R - .008 + .052 * hoch(Math.sin(Math.PI * klemm(v * .96 + .02, 0, 1)), .35), mix(c + .06, a - .12, v)], [s * .25, .97, 0]]; }), .026, .016, 0x8f989e); }
      if (nah && !van && !pick && art !== 'klassiker') B.kissen(0, R + .022, c + .16, .012, .024, .062, dach, .7);
      if (steil && nah && !van) Z.leiste(Array.from({ length: 13 }, (_, i) => { const e = mix(-.92, .92, i / 12), p = [e * w, dachY(e, 0) + .004, zRand(e, 0) - .05]; return [p, [0, .96, -.28]]; }), .13, .012, dach === farbe ? 0x14181b : dach);
    } else {
      const fu = kB(f); G.gitter(Q(12, 4), Q(5, 2), (u, v) => { const e = (u - .5) * 2, k = 1 - hoch(Math.abs(e), 2.2); return [e * (mix(fu[0], w, v) - .03), mix(fu[1] + .012, R - .05, v) + .012 * k * v, mix(f, a, v) + mix(.165, .07, v) * k]; }, 0xffffff, [0, b, -1]);
      for (const s of [-1, 1]) { Z.leiste(Array.from({ length: 7 }, (_, i) => { const v = i / 6; return [[s * (mix(fu[0], w, v) - .010), mix(fu[1], R - .035, v), mix(f, a, v)], norm([s * .8, .25, .55])]; }), [.052, .040], .018, SCHWARZ); Z.kissen(s * .44, b + .19, -.54, .034, .17, .05, CHROM, .5); }
      Z.leiste(Array.from({ length: 13 }, (_, i) => { const e = (i / 12 - .5) * 2, k = 1 - hoch(Math.abs(e), 2.2); return [[e * w, R - .036 + .012 * k, a + .07 * k], [0, .8, .6]]; }), .036, .018, SCHWARZ); Z.gitter(12, 1, (u, v) => { const e = (u - .5) * 2, p = cowl(e, fu); return [p[0] * .985, p[1] + .004 + .014 * v, p[2] - .035 * v + .012]; }, 0x0b0d10, [0, 0, f - 1]);
      Z.gitter(Q(12, 4), Q(7, 2), (u, v) => { const e = (u - .5) * 2, q2 = Math.sin(Math.PI * v); return [e * .80, b - .02 + .13 * q2 * (1 - .4 * hoch(Math.abs(e), 4)), mix(-1.42, -.94, v)]; }, (u, v) => [0x241c18, .9 + .15 * Math.abs(Math.sin(v * 9))], [0, 0, -1.2]);
      B.gitter(Q(12, 4), 3, (u, v) => { const e = (u - .5) * 2, z = mix(-1.66, -1.34, v), p = kB(z); return [e * p[0], p[1] + .012 * (1 - e * e), z]; }, farbe, [0, -9, -1.5]);
    }
    /* ---- Ladeflaeche ---- */
    if (pick) { Z.gitter(1, 1, (u, v) => [(u - .5) * 1.66, .76, mix(-H + .06, t - .06, v)], 0x23282c, [0, 0, -1.5]); if (nah) for (let i = -4; i <= 4; i++) Z.gitter(1, 1, (u, v) => [i * .18 + (u - .5) * .07, .775, mix(-H + .07, t - .07, v)], 0x343a40, [0, 0, -1.5]);
      for (const s of [-1, 1]) Z.gitter(Q(6), 1, (u, v) => { const z = mix(-H + .06, t - .05, u), p = kB(z); return [s * mix(.83, p[0], v), mix(.76, p[1], v * v), z]; }, (u, v) => [0x1b1f23, .8 + .3 * v], [s * 3, .9, -1.5]); Z.gitter(1, 1, (u, v) => [(u - .5) * 1.66, mix(.76, b + .01, v), t - .05], 0x1b1f23, [0, .9, 3]); Z.gitter(Q(8), 1, (u, v) => { const p = kante(mix(0, ecke45(false), Math.abs(u - .5) * 2)); return [(u < .5 ? -1 : 1) * p[0], mix(.76, p[1], v), p[2] + .03 * (1 - v)]; }, 0x1b1f23, [0, .9, -9]);
      if (nah) for (const s of [-1, 1]) Z.leiste(Array.from({ length: 9 }, (_, i) => { const p = kB(mix(-H + .12, t - .10, i / 8)); return [[s * (p[0] + .018), p[1] + .004, p[2]], [0, 1, 0]]; }), .085, .012, PLASTE); }

    /* ---- Fugen, Griffe, Spiegel ---- */
    const vz = van ? 1.40 : f - .20, hz = S.seat.z - .40; const fuge = (P2) => { if (nah) for (const s of [-1, 1]) { const q = []; for (let i = 0; i < P2.length - 1; i++) for (let j = i ? 1 : 0; j <= 7; j++) q.push(seite2(mix(P2[i][0], P2[i + 1][0], j / 7), mix(P2[i][1], P2[i + 1][1], j / 7), s)); Z.band(q, .0125, .0042, 0x0b0c0e); } };
    fuge([[vz + .05, hab(vz) - .004], [vz, b - .28], [vz - .01, low + .13], [vz - .05, low + .085]]); fuge([[hz, hab(hz) - .004], [hz, low + .085]]); fuge([[vz - .05, low + .085], [hz, low + .085]]);
    if (!S.zweisitzer && !S.sport && !offen && !van) { const e = Math.max(t + .14, rz[1] + .30); fuge([[e - .03, hab(e) - .004], [e + .01, b - .26], [Math.max(e, rz[1] + arch + .035), rad + .28], [Math.max(e, rz[1] + arch + .05), low + .085]]); fuge([[hz, low + .085], [Math.max(e, rz[1] + arch + .05), low + .085]]); }
    if (van) { fuge([[-.55, b + .0], [-.55, low + .10]]); fuge([[-1.95, b], [-1.95, rad + .5]]); fuge([[-2.40, b - .18], [-.55, b - .18]]); }
    const gr = van ? [S.seat.z - .24, -.42] : S.zweisitzer || S.sport || offen ? [hz + .14] : [Math.max(-.92, rz[1] + .44), hz + .14];
    for (const s of [-1, 1]) {
      for (const z of gr) { const y = schulter(z) - .035; if (!nah) continue; Z.gitter(8, 3, (u, v) => { const p = seite2(z + (u - .5) * .19, y + (v - .5) * .050 * (1 - .5 * hoch(Math.abs(u - .5) * 2, 4)), s); return plus(p[0], p[1], .0022); }, 0x0a0c0e, [0, .7, z]); const p = seite2(z, y + .006, s); (A.chrom ? Z : B).kissen(p[0][0] + s * .020, y + .006, z, .009, .012, .088, A.chrom ? CHROM : farbe, .55); }
      /* Spiegel: Fuss, Schale, unten schwarz, Glas */
      const mz = f - .24, q = kB(mz), gross = van || pick, x = s * (q[0] + (gross ? .150 : .120)), y = q[1] + (gross ? .175 : .105), hy = gross ? .125 : .066;
      if (nah) Z.leiste([[[s * (q[0] - .02), q[1] + .010, mz + .01], [0, 1, 0]], [[s * (q[0] + .07), y - hy * .7, mz], [0, 1, 0]]], .055, .016, SCHWARZ); B.kissen(x, y + .006, mz + .006, .098, hy, .050, art === 'sport' || S.serie ? 0x0f1316 : farbe, .62, 1, !nah); if (nah) { Z.kissen(x, y - hy * .42, mz + .002, .099, hy * .62, .050, SCHWARZ, .62); Z.gitter(6, 4, (u, v) => { const e = (u - .5) * 2, g = (v - .5) * 2; return [x + e * .083 * (1 - .12 * g * g), y + g * hy * .80 * (1 - .14 * e * e), mz - .048]; }, 0x93a7b6, [x, y, 9]); const p = seite2(f + .28, hab(f + .28) - .15, s); L.leiste ? L.gitter(4, 1, (u, v) => plus(seite2(f + .26 + u * .085, hab(f + .28) - .155 + v * .020, s)[0], p[1], .006), () => [0xffa436, .55], [0, .7, 1]) : 0; }
    }

    /* ---- Gesicht ---- alles auf der Haut, gemessen von der Wagenmitte nach aussen */
    const flick = (ziel, l0, l1, yu, yo, hub, fa, hell, vorn = true, mu = 10, mv = 3) => ziel.gitter(Q(mu, 3), Q(mv, 1), (u, v) => { const l = mix(l0, l1, u), e = Math.abs(l), p = vor(l || 1e-4, mix(typeof yu === 'function' ? yu(e) : yu, typeof yo === 'function' ? yo(e) : yo, v), vorn); return plus(p[0], p[1], hub); }, typeof fa === 'function' ? fa : () => [fa, hell === undefined ? 1 : hell], [0, .6, 0]);
    const linieV = (l0, l1, y, m, vorn = true) => Array.from({ length: m + 1 }, (_, i) => { const l = mix(l0, l1, i / m); return vor(l || 1e-4, typeof y === 'function' ? y(Math.abs(l)) : y, vorn); });
    const schlL = { schlitz: [.50, 1.06, -.105, .024, .030, .05], schmal: [.46, 1.10, -.110, .036, .044, .03], winkel: [.50, 1.12, -.115, .052, .058, .02], block: [.56, 1.02, -.150, .088, .092, .0], rund: 0, doppel: 0, maske: [.16, .90, -.135, .070, .070, 0] }[A.licht];
    const auge = (e, y, r, s, an) => { const p = vor(s * e, y), q = norm([p[1][0] * .45, p[1][1] * .2, p[1][2]]), m = plus(p[0], q, .006); Z.linse(m, q, r, [[1.12, 0x0a0c0e], [1.10, CHROM, 1, .012], [.94, CHROM, .8, .014], [.90, 0x20262b, 1, .004], [.05, 0x12161a, 1, -.01]], nah ? 14 : 8); L.linse(plus(m, q, .004), q, r * .74, an ? [[0, 0xffffff], [.45, 0xf4f9ff], [.80, 0xa9c0d2], [1, 0x4a5a68]] : [[0, 0xdfe9f2], [.5, 0xb3c4d2], [1, 0x3a464f]], nah ? 12 : 6); };
    const gB = { breit: [.44, n - .150, .046], hoch: [.34, n - .165, .085], tief: [.46, low + .215, .052], gross: [.40, n - .195, .100], wuchtig: [.52, n - .195, .125], schlicht: [.40, n - .165, .060], klein: [.30, n - .215, .050], chrom: [.52, n - .165, .075], maske: [.86, n - .140, .078] }[A.grill];
    if (A.licht === 'maske') flick(Z, -.88, .88, gB[1] - gB[2] - .012, gB[1] + gB[2] + .012, .002, 0x07090b, 1, true, 22, 3);
    for (const s of [-1, 1]) {
      if (A.licht === 'rund') { auge(.60, n - .160, .098, s, true); if (nah) flick(L, s * .50, s * .70, low + .285, low + .300, .006, 0xffb24a, .55, true, 4, 1); }
      else if (A.licht === 'doppel') { for (const e of [.60, .78]) auge(e, n - .160, .070, s, e > .7); }
      else if (A.licht === 'maske') { for (const e of [.52, .70]) auge(e, n - .140, .060, s, e > .6); flick(L, s * .80, s * .87, n - .18, n - .10, .008, 0xffa436, .5, true, 3, 1); }
      else { const [e0, e1, dy, hi, ha, zug] = schlL, yM = (e) => n + dy + zug * weich(e0, e1, e), hh = (e) => { const u = (e - e0) / (e1 - e0); return mix(hi, ha, u) * hoch(klemm(1 - hoch(klemm((u - .62) / .40, 0, 1), 2), 0.02, 1), .6) * (.72 + .28 * weich(0, .12, u)); }, yu = (e) => yM(e) - hh(e), yo = (e) => yM(e) + hh(e);
        flick(Z, s * (e0 - .012), s * (e1 + .01), (e) => yu(e) - .007, (e) => yo(e) + .007, .0015, 0x050607, 1, true, 16, 4); flick(Z, s * e0, s * e1, yu, yo, .0035, (u, v) => [0x1a2127, .55 + .9 * v * v], 1, true, 16, 4);
        /* Tagfahrlicht: Linie unten, am Ende hochgezogen */
        const drl = Array.from({ length: 11 }, (_, i) => { const u = i / 10, e = mix(e0 + .012, e1 - .035, u); return vor(s * e, art === 'limo' || art === 'suv' ? yo(e) - .010 : yu(e) + .011); }); L.band(drl, .0135, .009, 0xffffff); if (nah && A.licht === 'winkel') L.band(Array.from({ length: 6 }, (_, i) => { const u = i / 5, e = e0 + .018; return vor(s * e, mix(yo(e) - .008, yu(e) + .010, u)); }), .0135, .009, 0xffffff); if (A.licht === 'block') L.band(Array.from({ length: 6 }, (_, i) => vor(s * (e1 - .10), mix(yo(e1 - .1) - .01, yu(e1 - .1) + .01, i / 5))), .014, .009, 0xffffff);
        if (nah) { const r = Math.min(.040, hi * .78, .046), N2 = A.licht === 'block' ? [.66, .80] : art === 'sport' ? [.62, .74] : [.62, .75, .87]; for (const e of N2) { const y = yM(e) + (art === 'limo' || art === 'suv' ? -.006 : .004), p = vor(s * e, y), q = norm([p[1][0] * .6, p[1][1] * .4, p[1][2]]); Z.linse(plus(p[0], q, .005), q, r * 1.0, [[1.14, 0x0b0e11], [1.12, 0x8e9aa3, 1, .006], [.98, 0x6a757d, 1, .007], [.9, 0x0d1114, 1, .002]], 12); L.linse(plus(p[0], q, .010), q, r * .80, [[0, 0xffffff], [.32, 0xeaf3ff], [.60, 0x8ea6ba], [.86, 0x32414e], [1, 0x161d23]], 12); }
          const e2 = e1 - .03; flick(L, s * (e2 - .05), s * e2, (e) => yM(e) - .006, (e) => yM(e) + .006, .010, 0xffa436, .75, true, 3, 1); } else flick(L, s * (e0 + .03), s * (e1 - .2), (e) => yM(e) - .02, (e) => yM(e) + .02, .010, 0xdfe9f2, .9, true, 4, 1); }
      /* Lufteinlass aussen, Nebellicht */
      if (nah && A.grill !== 'chrom') { const k = art === 'sport' ? 1.35 : 1; flick(Z, s * .64, s * .86, (e) => low + .055 + .04 * weich(.64, .86, e), (e) => low + .055 + (.135 + .05 * weich(.64, .86, e)) * k, .003, 0x07090b, 1, true, 6, 3); flick(L, s * .68, s * .80, low + .120, low + .134, .008, 0xe9f2fa, .85, true, 4, 1); Z.leiste(linieV(s * .645, s * .855, (e) => low + .050 + .04 * weich(.64, .86, e), 6), .012, .008, A.chrom ? CHROM : PLASTE); }

      /* ---- Rueckleuchten ---- */
      const yR = heckH - (pick || van || art === 'suv' ? .20 : steil ? .16 : .125), T2 = A.heck;
      if (T2 === 'hoch') { const h0 = .17; flick(Z, s * .76, s * 1.13, yR - h0, yR + h0 * .8, .002, 0x2a0607, 1, false, 8, 6); flick(Z, s * .78, s * 1.10, yR - h0 + .012, yR - h0 + .070, .005, 0x9aa4ab, .9, false, 6, 1); flick(Br, s * .785, s * 1.10, yR + h0 * .8 - .040, yR + h0 * .8 - .018, .008, 0xffffff, 1, false, 7, 1); flick(Br, s * .785, s * .815, yR - h0 + .08, yR + h0 * .8 - .018, .008, 0xffffff, 1, false, 2, 4); }
      else if (T2 === 'rund') { for (const y of [yR + .03, yR - .10]) { const p = vor(s * .70, y, false), q = norm([p[1][0] * .5, 0, p[1][2]]); Z.linse(plus(p[0], q, .006), q, .062, [[1.14, CHROM], [1.1, CHROM, 1, .010], [.96, 0x3a0808, 1, .008], [.05, 0x3a0808]], nah ? 12 : 6); Br.linse(plus(p[0], q, .012), q, y > yR ? .046 : .030, [[0, 0xffffff], [1, 0xffffff, .55]], nah ? 12 : 6); } }
      else if (T2 === 'flosse') { const p = vor(s * .74, yR - .02, false); for (const y of [yR + .02, yR - .07]) { const p3 = vor(s * .76, y, false), q = norm([p3[1][0] * .3, 0, p3[1][2]]); Z.linse(plus(p3[0], q, .008), q, .048, [[1.2, CHROM], [1.15, CHROM, 1, .014], [.96, 0x4a0a0a, 1, .010], [.05, 0x4a0a0a]], nah ? 12 : 6); Br.linse(plus(p3[0], q, .016), q, .034, [[0, 0xffffff], [1, 0xffffff, .5]], nah ? 12 : 6); } }
      else if (T2 === 'drei') { flick(Z, s * .20, s * .88, yR - .062, yR + .062, .002, 0x120304, 1, false, 10, 3); for (let i = 0; i < 3; i++) flick(Br, s * (.50 + i * .125), s * (.60 + i * .125), yR - .044, yR + .044, .008, 0xffffff, 1, false, 3, 2); }
      else { const e0 = T2 === 'band' ? .50 : .40, h1 = T2 === 'breit' ? .046 : .034, yu = (e) => yR - h1 * (.6 + .5 * weich(e0, .9, e)), yo = (e) => yR + h1 * (.8 + .3 * weich(e0, .9, e)); flick(Z, s * e0, s * 1.10, yu, yo, .002, (u, v) => [0x3a0708, .55 + .8 * v], 1, false, 14, 3); flick(Br, s * (e0 + .012), s * 1.085, (e) => yo(e) - .020, (e) => yo(e) - .007, .007, 0xffffff, 1, false, 12, 1); if (T2 === 'breit') flick(Br, s * (e0 + .012), s * .98, (e) => yu(e) + .008, (e) => yu(e) + .018, .007, 0xffffff, 1, false, 10, 1); if (nah) flick(Z, s * .62, s * .78, (e) => yR - .009, (e) => yR + .008, .006, 0xc9d2d8, .8, false, 4, 1); }
      if (nah) { flick(Z, s * .66, s * .86, low + .115, low + .135, .004, 0x6a1413, 1, false, 4, 1); if (art !== 'klassiker' && !van && S.serie !== 'ev') { const ex = art === 'sport' || art === 'muscle' ? .50 : .60, p = vor(s * ex, low + .055, false); const k = S.sport ? [0, .075] : [0]; for (const o of k) { Z.rohr(p[0][0] + s * o, low + .045, p[0][2] + .035, .034, .11, 0x8f989e, 'z', 18); Z.linse([p[0][0] + s * o, low + .045, p[0][2] - .018], [0, 0, -1], .030, [[0, 0x020303], [1, 0x0b0d0f]], 10); } } }
    }
    if (A.heck === 'band' && !S.zweisitzer || S.serie === 'ev' || art === 'sport') { const yR = heckH - (steil ? .16 : .125); flick(Z, -.52, .52, yR + .001, yR + .024, .002, 0x1a0405, 1, false, 14, 1); flick(Br, -.52, .52, yR + .008, yR + .017, .006, 0xffffff, .8, false, 14, 1); }

    /* Kuehlergrill */
    { const [gE, gY, gH] = gB, maske = A.grill === 'maske', schr = A.grill === 'hoch' ? .16 : A.grill === 'tief' ? -.22 : .06, halb = (y) => gE * (1 + schr * (y - gY) / gH * .5), ge = maske ? .44 : gE;
      if (!maske) Z.gitter(Q(16, 4), Q(5, 1), (u, v) => { const y = mix(gY - gH, gY + gH, v), p = vor(((u - .5) * 2 * halb(y)) || 1e-4, y); return plus(p[0], p[1], .002); }, (u, v) => [0x06080a, .8 + .5 * v], [0, .6, 0]);
      const zahl = { gross: 4, wuchtig: 3, hoch: 0, chrom: 6, maske: 4, tief: 2, breit: 3, schlicht: 3, klein: 3 }[A.grill]; if (nah) { for (let i = 0; i < zahl; i++) { const y = gY - gH + (i + .5) / zahl * gH * 2, e = (maske ? ge : halb(y)) - .012; Z.leiste(linieV(-e, e, y, 8), A.grill === 'gross' || A.grill === 'wuchtig' ? .020 : .009, .009, A.grill === 'chrom' || A.grill === 'wuchtig' ? CHROM : 0x2c3338); }
        if (A.grill === 'hoch') for (let i = 0; i < 15; i++) { const l = mix(-gE + .035, gE - .035, i / 14); Z.leiste([-.92, 0, .92].map((k) => vor((l * (1 + schr * k * .5)) || 1e-4, gY + gH * k)), .011, .010, CHROM); } if (A.grill === 'breit' || A.grill === 'klein') for (let i = 0; i < 9; i++) { const l = mix(-gE + .05, gE - .05, i / 8); Z.band([-.95, .95].map((k) => vor(l || 1e-4, gY + gH * k)), .004, .006, 0x171c20); }
        if (!maske) { const o = []; for (let i = 0; i <= 12; i++) o.push(vor(mix(-1, 1, i / 12) * halb(gY + gH) || 1e-4, gY + gH)); for (let i = 1; i <= 3; i++) o.push(vor(halb(gY + gH * (1 - i * .5)), gY + gH * (1 - i * .5))); for (let i = 1; i <= 12; i++) o.push(vor(mix(1, -1, i / 12) * halb(gY - gH) || 1e-4, gY - gH)); for (let i = 1; i <= 4; i++) o.push(vor(-halb(gY - gH * (1 - i * .5)), gY - gH * (1 - i * .5))); Z.leiste(o, A.grill === 'gross' || A.grill === 'wuchtig' ? .022 : .013, .012, A.chrom || A.grill === 'gross' ? CHROM : 0x23292e); }
        const em = vor(1e-4, A.grill === 'tief' ? n - .07 : gY + (A.grill === 'hoch' || A.grill === 'breit' ? 0 : gH * .0)), p = A.grill === 'tief' || A.grill === 'maske' ? em : em; Z.linse(plus(p[0], p[1], .020), p[1], .038, [[0, 0xe3e8eb], [.55, 0xaab4bb], [.70, 0x20262b], [.9, CHROM], [1.05, 0x8a949b]], 12); } }
    /* Unterer Lufteinlass, Lippe, Diffusor */
    if (A.grill !== 'tief' && A.grill !== 'chrom') { flick(Z, -.56, .56, low + .055, (e) => low + .055 + .105 * (1 - .25 * weich(.3, .56, e)), .003, (u, v) => [0x06080a, .8 + .4 * v], 1, true, 16, 3); if (nah) for (let i = 0; i < 2; i++) Z.leiste(linieV(-.53, .53, low + .088 + i * .036, 12), .007, .007, 0x23292e); }
    if (nah) { Z.leiste(linieV(-.92, .92, low + .022, 14), A.schutz ? .070 : .036, A.schutz ? .014 : .020, A.schutz ? PLASTE : 0x101316); flick(Z, -.72, .72, low + .012, low + .105, .004, 0x0c0f11, 1, false, 16, 2); if (art !== 'klassiker') for (const l of [-.24, -.08, .08, .24]) Z.leiste([[low + .02, 0], [low + .10, 0]].map(([y]) => vor(l, y, false)), .010, .018, 0x15191c); }
    /* Kennzeichen: New Yorker Art, erfunden */
    const schild = (vorn, y) => { const p = vor(1e-4, y, vorn), r = p[1], g = norm(kreuz([0, 1, 0], r)), o = kreuz(r, g), m = plus(p[0], r, .012); Z.gitter(1, 1, (u, v) => plus(plus(m, g, (u - .5) * .31), o, (v - .5) * .155), 0xd6d2bf, [0, y, 0], { nor: () => r }); if (nah) { Z.gitter(1, 1, (u, v) => plus(plus(plus(m, g, (u - .5) * .30), o, .052 + (v - .5) * .030), r, .002), 0x1f3a66, [0, y, 0], { nor: () => r }); for (let i = 0; i < 6; i++) Z.gitter(1, 1, (u, v) => plus(plus(plus(m, g, -.105 + i * .042 + (u - .5) * .024), o, -.018 + (v - .5) * .066), r, .002), 0x1c2c4a, [0, y, 0], { nor: () => r }); } };
    schild(true, A.grill === 'tief' ? low + .315 : low + .235); { const yS = pick ? low + .16 : steil || van ? heckH - .36 : art === 'klassiker' || art === 'muscle' ? low + .17 : heckH - .245; if (nah) flick(Z, -.21, .21, yS - .095, yS + .095, .002, 0x0c0f11, .9, false, 6, 2); schild(false, yS); if (nah && !steil && !pick) Z.leiste(linieV(-.20, .20, yS + .104, 6, false), .018, .014, A.chrom ? CHROM : 0x171b1e); if (nah) { const p = vor(1e-4, heckH - .055, false); Z.linse(plus(p[0], p[1], .010), p[1], .030, [[0, 0xdfe5e8], [.6, 0xa4aeb5], [.75, 0x22282c], [1, CHROM]], 12); } }

    /* ---- Zugaben je Bauart ---- */
    if (art === 'klassiker') { for (const v of [true, false]) { Z.leiste(linieV(-1.16, 1.16, low + .19, 30, v), .125, .048, CHROM); for (const s of [-1, 1]) { const p = vor(s * .46, low + .20, v); Z.kissen(p[0][0], low + .21, p[0][2] + (v ? .055 : -.055), .030, .075, .026, CHROM, .5); } } for (const s of [-1, 1]) { Z.leiste(Array.from({ length: 25 }, (_, i) => seite2(mix(-H + .34, H - .50, i / 24), b - .235, s)), .024, .009, CHROM); B.gitter(Q(10, 3), 3, (u, v) => { const z = mix(-H + .05, -H + .95, u), p = kB(z), h = .105 * hoch(1 - u, 1.25); return [s * (p[0] + .012 - .050 * v + .0), p[1] - .012 + h * Math.sin(v * Math.PI * .5), z + .04 * v]; }, farbe, [0, b - .4, -H + .5]); } }
    if (art === 'muscle') { const hY = (x, z) => { const r = kB(Math.min(z, H - .5)), u = klemm(x / (2 * r[0]) + .5, 0, 1); let v = 0; for (let i = 0; i < 24; i++) { const q = haube(u, v)[2]; v = klemm(v + (z - q) * .55, 0, 1); } return haube(u, v)[1]; }; B.kissen(0, hY(0, 1.50) + .012, 1.50, .27, .050, .34, farbe, .42); Z.kissen(0, hY(0, 1.78) + .022, 1.79, .20, .018, .06, 0x07090b, .4); for (const s of [-1, 1]) { Z.band(Array.from({ length: 12 }, (_, i) => { const z = mix(1.86, H - .10, i / 11); return [[s * .17, hY(s * .17, z), z], [0, .97, .2]]; }), .15, .006, 0xe9ecee); Z.band(Array.from({ length: 14 }, (_, i) => { const z = mix(c - .02, a + .03, i / 13); return [[s * .17, R + .004 + .018 * Math.sin(Math.PI * i / 13), z], [0, 1, 0]]; }), .15, .004, 0xe9ecee); } }
    if (S.serie === 'gt' || art === 'sport') { const y = heckH; for (const s of [-1, 1]) { if (S.serie === 'gt') { Z.leiste([[[s * .50, y + .0, -H + .30], [s, 0, 0]], [[s * .50, y + .20, -H + .20], [s, 0, 0]]], .09, .016, SCHWARZ); Z.kissen(s * .80, y + .215, -H + .20, .012, .070, .14, SCHWARZ, .22); } Z.leiste(Array.from({ length: 9 }, (_, i) => { const p = seite2(mix(rz[1] + arch + .06, rz[0] - arch - .06, i / 8), low + .02, s); return [p[0], [s * .35, -.1, 0].map((v, j) => j === 1 ? .9 : v)]; }), .07, .022, SCHWARZ); } if (S.serie === 'gt') Z.kissen(0, y + .21, -H + .20, .80, .014, .135, SCHWARZ, .35); else Z.leiste(Array.from({ length: 13 }, (_, i) => { const e = mix(-.94, .94, i / 12), p = kante(mix(0, ecke45(false), Math.abs(e))); return [[Math.sign(e || 1) * p[0], p[1] + .012, p[2] + .05], [0, .95, -.3]]; }), .09, .014, SCHWARZ); }
    if (S.serie === 'trail') { for (const s of [-1, 1]) Z.kissen(s * .955, low + .03, 0, .075, .030, .90, 0x1a1e22, .28); for (const z of [-1.30, .02]) Z.kissen(0, R + .080, z, .68, .020, .045, 0x1a1e22, .28); Z.kissen(0, R + .190, -.64, .58, .105, .92, 0x14181b, .55); }
    if (!nah) { Z.gitter(1, 1, (u, v) => [(u - .5) * 1.5, S.hip + .02, mix(t + .1, f - .1, v)], 0x15191d, [0, 0, 0]); for (const x of [-.44, .44]) Z.kissen(x, S.hip + .28, S.seat.z - .2, .22, .32, .07, S.leather, .5, 1, true); }
    const teil = [B.ende(), null, G.ende(), L.ende()], zier = Z.ende();
    if (nah && W) { const q = new W.Batch(); W.cabin(q, S); teil[1] = K.verbinde(T, [zier, q.finish()]); } else teil[1] = zier;
    return { teile: teil, brems: Br.ende(), seite: aufSeite };
  }

  /* ---- Rad: Reifen mit Flanke, tiefe Felge, Speichen mit Flanken, Bremse ---- */
  function radBau(T, art, F) {
    const Z = sammler(T), nah = (F || 1) > .8, m = nah ? 20 : 8; const dreh = (P2, k = 1) => Z.gitter(m, P2.length - 1, (u, v) => { const q = P2[Math.round(v * (P2.length - 1))], w = u * 6.28318; return [q[0], Math.cos(w) * q[1], Math.sin(w) * q[1]]; }, (u, v) => { const q = P2[Math.round(v * (P2.length - 1))]; return [q[2], (q[3] === undefined ? 1 : q[3]) * k]; }, [0, 0, 0], { nor: (u, v) => { const i = Math.round(v * (P2.length - 1)), p = P2[Math.max(0, i - 1)], q = P2[Math.min(P2.length - 1, i + 1)], dx = q[0] - p[0], dr = q[1] - p[1], l = Math.hypot(dx, dr) || 1, w = u * 6.28318, sg = P2.innen ? -1 : 1; return [sg * -dr / l * (P2.links ? -1 : 1), sg * Math.cos(w) * Math.abs(dx) / l, sg * Math.sin(w) * Math.abs(dx) / l]; } });
    const rf = art === 'klein' || art === 'klassiker' || art === 'van' ? .225 : art === 'pickup' || art === 'suv' ? .246 : .262, GU = 0x121416;
    if (!nah) { dreh([[-.116, rf, GU], [-.105, .348, GU], [.105, .348, GU], [.116, rf, GU]]); for (const s of [-1, 1]) { const P2 = [[s * .112, rf, 0x828b91], [s * .070, rf * .82, 0x2a2f33], [s * .096, .05, 0x7c858b], [s * .1, .001, 0x8a9399]]; P2.links = s < 0; Z.gitter(m, 3, (u, v) => { const q = P2[Math.round(v * 3)], w = u * 6.28318; return [q[0], Math.cos(w) * q[1], Math.sin(w) * q[1]]; }, (u, v) => [P2[Math.round(v * 3)][2], 1], null, { nor: (u) => [s * .94, Math.cos(u * 6.28318) * .3, Math.sin(u * 6.28318) * .3] }); } return Z.ende(); }
    /* Lauffläche mit Rillen */
    dreh([[-.100, .342, GU], [-.070, .351, GU], [-.012, .352, GU], [-.008, .345, 0x050606], [.008, .345, 0x050606], [.012, .352, GU], [.070, .351, GU], [.100, .342, GU]]);
    const flaeche = (s, P2, hart) => Z.gitter(m, P2.length - 1, (u, v) => { const q = P2[Math.round(v * (P2.length - 1))], w = u * 6.28318; return [s * q[0], Math.cos(w) * q[1], Math.sin(w) * q[1]]; }, (u, v) => { const q = P2[Math.round(v * (P2.length - 1))]; return [q[2], q[3] === undefined ? 1 : q[3]]; }, null, { nor: (u, v) => { const i = Math.round(v * (P2.length - 1)), q = P2[i], w = u * 6.28318, n = q[4] || [1, 0], l = Math.hypot(n[0], n[1]); return [s * n[0] / l, Math.cos(w) * n[1] / l, Math.sin(w) * n[1] / l]; } });
    const sp = { sport: 5, muscle: 5, limo: 10, suv: 6, pickup: 6, klein: 8, klassiker: 0, van: 0, cabrio: 7, stadt: 5 }[art] === undefined ? 5 : { sport: 5, muscle: 5, limo: 10, suv: 6, pickup: 6, klein: 8, klassiker: 0, van: 0, cabrio: 7, stadt: 5 }[art], hellA = art === 'sport' || art === 'muscle' ? 0x2c3135 : 0x7f878d, flank = art === 'sport' || art === 'muscle' ? 0x141618 : 0x3c4348;
    for (const s of [-1, 1]) {
      flaeche(s, [[.100, .342, GU, 1, [.7, .7]], [.116, .322, GU, 1, [1, .25]], [.1205, .300, 0x191c1e, 1, [1, 0]], [.1185, .278, GU, 1, [1, -.15]], [.110, rf + .004, GU, 1, [1, -.4]]]);
      if (art === 'klassiker') flaeche(s, [[.1215, .306, 0xe6e6e0, 1, [1, 0]], [.1205, .274, 0xe6e6e0, 1, [1, 0]]]);
      /* Horn, Bett, Bremsscheibe */
      flaeche(s, [[.112, rf + .006, hellA, 1, [1, .6]], [.121, rf, 0x9aa2a8, 1, [1, .2]], [.119, rf - .010, 0x8a9298, 1, [1, -.6]], [.100, rf - .016, flank, .9, [.2, -1]], [.030, rf - .022, 0x22272a, .7, [.1, -1]]]);
      flaeche(s, [[.040, rf - .020, 0x0a0c0d], [.036, .03, 0x0a0c0d]]); flaeche(s, [[.050, .172, 0x3d4347, 1, [1, .3]], [.056, .168, 0x8a9197], [.056, .088, 0x757d83], [.060, .084, 0x24292c, 1, [1, .5]], [.064, .050, 0x24292c]]);
      Z.gitter(7, 2, (u, v) => { const w = -.55 + u * 1.1 + Math.PI * .5, r = mix(.105, .182, v); return [s * (.066 + .010 * Math.sin(Math.PI * v)), Math.cos(w) * r, -Math.sin(w) * r]; }, art === 'sport' || art === 'muscle' ? 0xa3201c : 0x4b5257, null, { nor: () => [s, 0, 0] });
      if (sp) for (let i = 0; i < sp; i++) { const w0 = i / sp * 6.28318 + .3, paar = sp === 5 && art !== 'muscle' ? [-1, 1] : [0]; for (const k of paar) { const n = paar.length > 1 || sp > 7 ? 2 : 3, P2 = [], halbB = (v) => (sp >= 10 ? mix(.017, .020, v) : sp >= 7 ? mix(.026, .028, v) : paar.length > 1 ? mix(.017, .021, v) : mix(.036, .044, v)), wi = (v) => w0 + k * mix(.10, .27, v), x = (v) => mix(.104, .117, weich(0, .25, v)) - .016 * Math.sin(Math.PI * v);
          for (const [e, hub, fa, nn] of [[-1, -.030, flank, -1], [-1, 0, flank, -1], [-.82, .003, hellA, 0], [.82, .003, hellA, 0], [1, 0, flank, 1], [1, -.030, flank, 1]]) P2.push([e, hub, fa, nn]);
          for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) { const A2 = P2[p], B2 = P2[q], ruecken = p === 2; Z.gitter(1, n, (u, v) => { const e = mix(A2[0], B2[0], u), h = mix(A2[1], B2[1], u), r = mix(.040, rf - .006, v), w = wi(v), hb = halbB(v); return [s * (x(v) + h), Math.cos(w) * r - Math.sin(w) * e * hb, Math.sin(w) * r + Math.cos(w) * e * hb]; }, () => [ruecken ? hellA : p === 1 || p === 3 ? 0x9aa2a8 : flank, 1], null, { nor: (u, v) => { const w = wi(v), t = ruecken ? 0 : p < 2 ? -1 : 1, z = p === 1 || p === 3 ? .7 : ruecken ? 1 : .12; return norm([s * z, -Math.sin(w) * t, Math.cos(w) * t]); } }); } } }
      else if (art === 'klassiker') flaeche(s, [[.116, rf - .012, 0x8f989e, 1, [1, -.3]], [.128, .155, 0xa2abb1, 1, [1, .15]], [.138, .090, 0x7f888e, 1, [1, .5]], [.150, .060, 0xa9b2b8, 1, [1, .6]], [.154, .001, 0x9aa3a9, 1, [1, 0]]]);
      else { flaeche(s, [[.104, rf - .012, 0x5e676d, 1, [1, -.4]], [.088, .190, 0x50595f, 1, [1, -.3]], [.098, .120, 0x6a747a, 1, [1, .3]], [.112, .070, 0x59626a, 1, [1, .4]], [.114, .001, 0x6a747a]]); for (let i = 0; i < 10; i++) { const w = i / 10 * 6.28318; Z.linse([s * .0935, Math.cos(w) * .165, Math.sin(w) * .165], [s, 0, 0], .017, [[0, 0x050606], [1, 0x0b0d0e]], 8); } }
      flaeche(s, [[.100, .052, flank, 1, [.4, 1]], [.121, .046, hellA, 1, [1, .5]], [.124, .030, 0x1b1f22], [.126, .001, 0x24292d]]); if (sp) for (let i = 0; i < 5; i++) { const w = i / 5 * 6.28318 + .6; Z.linse([s * .1225, Math.cos(w) * .037, Math.sin(w) * .037], [s, 0, 0], .0065, [[0, 0xaab2b8], [1, 0x50585e]], 6); }
    }
    return Z.ende();
  }
  K.bauen = bauen; K.rad = radBau; K.stil312 = STIL; K.sammler312 = sammler;
})();
