/* ======================= Karosserien =======================
   Die Wagen waren aus Kaesten und Balken: harte Kanten, ebene Flaechen,
   Fensterrahmen wie Latten. Hier entsteht jede Bauart aus denselben Massen
   (Guertellinie, Dach, Scheibenfuss, Radstand) als gewoelbte Haut: runde
   Ecken, Radlaeufe, eingezogene Schweller, gebogene Scheiben, Fugen,
   Leuchten, die um die Ecke laufen. Weil die Masse gleich bleiben, passen
   Fahrer, Lenkrad, Tuerausschnitt, Beulen und Kollision wie vorher.
   window.CITY_KAROSSE(THREE, S, farbe, W) -> { teile: [Blech, Zier, Glas, Licht], brems }
   S = Masse aus carSpec/spec, W = Werkstatt (Innenraum) aus city-visuals.js */
(function () {
  'use strict';
  const SCHWARZ = 0x14181d, GUMMI = 0x1b1f24, CHROM = 0xc4ccd2, GRAU = 0x4a525a;
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, weich = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* weiche Kurve durch Stuetzpunkte [[x, y], ...], ohne Ueberschwingen */
  function kurve(P) { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(d[n - 2]);
    return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; }

  function sammler(T, F) {
    const g1 = (F || 1) > .8;
    const P = [], C = [], I = [], c = new T.Color(); const S = {
      P, I, ecke(x, y, z, f, k) { c.setHex(f); k = k === undefined ? 1 : k; P.push(x, y, z); C.push(c.r * k, c.g * k, c.b * k); return P.length / 3 - 1; },
      /* fn(u, v) -> [x, y, z, farbe, hell]; aussen: Punkt im Inneren, von dem die Flaeche wegzeigt */
      gitter(m, n, fn, innen) {
        const s = P.length / 3, i0 = I.length; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const q = fn(i / m, j / n, i, j); S.ecke(q[0], q[1], q[2], q[3], q[4]); }
        for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = s + j * (m + 1) + i, b = a + 1, d = a + m + 1, e = d + 1; I.push(a, b, d, b, e, d); }
        S.richte(i0, innen); return S; },
      richte(i0, innen) { let w = 0; const o = innen || [0, .7, 0]; for (let i = i0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2]; w += (uy * vz - uz * vy) * (P[a] - o[0]) + (uz * vx - ux * vz) * (P[a + 1] - o[1]) + (ux * vy - uy * vx) * (P[a + 2] - o[2]); }
        if (w < 0) for (let i = i0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } },
      /* Streifen auf einer Flaeche: L = Punkte mit Normale [x,y,z,nx,ny,nz] */
      band(L, breit, hoch, f, k) { const s = P.length / 3, i0 = I.length, n = L.length; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], p = L[i], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], N = [p[3], p[4], p[5]], q = [t[1] * N[2] - t[2] * N[1], t[2] * N[0] - t[0] * N[2], t[0] * N[1] - t[1] * N[0]], l = Math.hypot(...q) || 1; for (const e of [-1, 1]) S.ecke(p[0] + q[0] / l * e * breit / 2 + N[0] * hoch, p[1] + q[1] / l * e * breit / 2 + N[1] * hoch, p[2] + q[2] / l * e * breit / 2 + N[2] * hoch, f, k); }
        for (let i = 0; i < n - 1; i++) { const a = s + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const m = L[n >> 1]; S.richte(i0, [m[0] - m[3], m[1] - m[4], m[2] - m[5]]); return S; },
      /* Leiste mit Dicke, z. B. Fenstersaeule */
      leiste(L, breit, dick, f, k) { const i0 = I.length, s = P.length / 3, n = L.length; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], p = L[i], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], N = [p[3], p[4], p[5]], q = [t[1] * N[2] - t[2] * N[1], t[2] * N[0] - t[0] * N[2], t[0] * N[1] - t[1] * N[0]], l = Math.hypot(...q) || 1, w = Array.isArray(breit) ? mix(breit[0], breit[1], i / (n - 1)) : breit; for (const [e, h, g] of [[-1, -.6, .8], [-.8, 1, 1], [.8, 1, 1], [1, -.6, .8]]) S.ecke(p[0] + q[0] / l * e * w / 2 + N[0] * h * dick, p[1] + q[1] / l * e * w / 2 + N[1] * h * dick, p[2] + q[2] / l * e * w / 2 + N[2] * h * dick, f, (k || 1) * g); }
        for (let i = 0; i < n - 1; i++) for (let j = 0; j < 3; j++) { const a = s + i * 4 + j, b = a + 1, d = a + 4, e = d + 1; I.push(a, b, d, b, e, d); } const m = L[n >> 1]; S.richte(i0, [m[0] - m[3], m[1] - m[4], m[2] - m[5]]); return S; },
      kissen(x, y, z, a, b, d, f, hart, k) { const e = hart || .4, q = (v) => Math.sign(v) * Math.pow(Math.abs(v), e); return S.gitter(g1 ? 12 : 4, g1 ? 6 : 2, (u, t) => { const w = u * Math.PI * 2, h = (t - .5) * Math.PI, r = q(Math.cos(h)); return [x + a * r * q(Math.cos(w)), y + b * q(Math.sin(h)), z + d * r * q(Math.sin(w)), f, (k || 1) * (.84 + .16 * t)]; }, [x, y, z]); },
      rohr(x, y, z, r, l, f, achse) { return S.gitter(g1 ? 14 : 5, 1, (u, t) => { const w = u * 6.2832, p = Math.cos(w) * r, q = Math.sin(w) * r, h = (t - .5) * l; return achse === 'x' ? [x + h, y + p, z + q, f, 1] : [x + p, y + q, z + h, f, 1]; }, [x, y, z]); },
      scheibe(x, y, z, r, f, k, innen) { return S.gitter(g1 ? 18 : 6, 1, (u, t) => [x + Math.cos(u * 6.2832) * r * t, y + Math.sin(u * 6.2832) * r * t, z, f, k], innen); },
      ende() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(P.length / 3 > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); g.computeVertexNormals(); { const n = g.attributes.normal.array; for (let i = 0; i < n.length; i += 3) if (!(Math.hypot(n[i], n[i + 1], n[i + 2]) > .5)) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; } } g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeBoundingSphere(); return g; } }; return S;
  }

  /* fein = 1 nah, .45 fuer weiter weg */
  function bauen(T, S0, farbe, W, fein) {
    const S = S0, art = S.art || (S.sport ? 'sport' : S.suv ? 'suv' : S.premium ? 'limo' : 'stadt'), F = fein || 1, nah = F > .8, N = (x) => Math.max(2, Math.round(x * F));
    const H = S.hl || 2.32, b = S.belt, n = S.nose, R = S.roof, f = S.foot || 1.00, a = S.a, c = S.c, t = S.tail, w = S.width, rad = S.rad || .35, rz = S.rz || [1.36, -1.36], van = art === 'van', pick = art === 'pickup', offen = !!S.offen;
    const low = pick ? .40 : art === 'suv' || van ? .33 : art === 'sport' || art === 'muscle' ? .245 : .275, WM = pick ? .965 : van ? .955 : art === 'sport' ? .972 : .958, B = sammler(T, F), Z = sammler(T, F), G = sammler(T, F), L = sammler(T, F), Br = sammler(T, F);
    const zwei = S.serie==='trail'?0x202c32:S.serie==='ev'?0x142232:{ klein: 0xeef0ee, klassiker: 0xf0ead8 }[art], dach = zwei ? new T.Color(zwei).multiplyScalar(.86).getHex() : farbe, heckZ = pick ? -.60 : t;
    /* ---- Seitenansicht: Oberkante der Karosserie ---- */
    const steil = t < -H + .30, oben = kurve((pick ? [[-H, b - .005], [-.62, b - .004]] : steil ? [[-H, b - .13], [-H + .09, b - .03]] : [[-H, b - .17], [-H + .10, b - .055], [-H + .32, b - .005], [t - .04, b + .014]]).concat([[-.2, b], [f - .06, b - .028], [f + .16, b - .045], [mix(f, H, .55), mix(b - .05, n + .06, .55) + .010], [H - .42, n + .045], [H - .14, n - .012], [H, n - .125]]));
    /* ---- Von oben: Breite, vorn und hinten gerundet ---- */
    const breite = (z) => { const v = klemm((z - (H - .62)) / .62, 0, 1), h = klemm((-H + .50 - z) / .50, 0, 1); return WM * (1 - (art === 'klassiker' ? .17 : .20) * Math.pow(v, 2.7)) * (1 - (pick || van ? .06 : .15) * Math.pow(h, 2.9)) * (1 - .012 * Math.cos(z * 1.2 + .3)); };
    const lauf = (z) => { for (const q of rz) { const r = rad + (pick || art === 'suv' ? .075 : .058), d = z - q; if (Math.abs(d) < r) return rad + Math.sqrt(r * r - d * d); } return 0; };
    const unten = (z) => { const e = Math.pow(klemm((Math.abs(z) - H + .50) / .50, 0, 1), 2) * .075; return Math.max(low + e, lauf(z)); };
    /* Tiefe der Flanke in Hoehe y: Schweller eingezogen, Kante unter der Fensterlinie, Schulter rund */
    const seite = (z, y) => { const o = oben(z), v = klemm((y - low) / Math.max(.05, o - low), 0, 1), r = lauf(z), nahR = Math.min(...rz.map((q) => Math.hypot(z - q, y - rad) - rad - .06)); let x = -.075 * Math.pow(1 - weich(0, .30, v), 1.6) + .014 * Math.sin(Math.min(1, v / .8) * Math.PI) - .010 * weich(.60, .74, v) + .012 * weich(.70, .80, v) - .068 * Math.pow(klemm((v - .80) / .20, 0, 1), 2.4); if (nahR < .11 && nahR > -.05) x += (art === 'sport' || art === 'muscle' || pick || art === 'suv' ? .024 : .013) * (1 - weich(0, .11, Math.max(0, nahR))); return breite(z) + x; };
    const nSeite = (z, y, s) => { const e = .02, dx = (seite(z + e, y) - seite(z - e, y)) / (2 * e), dy = (seite(z, y + e) - seite(z, y - e)) / (2 * e), l = Math.hypot(1, dx, dy); return [s / l, -dy / l, -dx / l]; };
    const aufSeite = (z, y, s) => { const q = nSeite(z, y, s); return [s * seite(z, y), y, z, q[0], q[1], q[2]]; };
    /* Stationen: an den Radlaeufen dicht, sonst weit */
    const st = new Set([-H, H]); const add = (z) => { if (z > -H && z < H) st.add(+z.toFixed(4)); }; for (const q of rz) { const r = rad + (pick || art === 'suv' ? .075 : .058), m = N(13); for (let i = 0; i <= m; i++) add(q - r * Math.cos(Math.PI * i / m)); add(q - r - .004); add(q + r + .004); } for (const e of [.02, .05, .09, .15, .23, .34, .48]) if (nah || e === .05 || e === .15 || e === .34) { add(-H + e); add(H - e); } const mm = N(9); for (let i = 1; i < mm; i++) add(mix(rz[1] + rad + .1, rz[0] - rad - .1, i / mm)); let ZS = [...st].sort((x, y) => x - y); ZS = ZS.filter((z, i) => !i || z - ZS[i - 1] > .003);
    const ao = (z, y) => { const v = (y - low) / .42, nr = Math.min(...rz.map((q) => Math.hypot(z - q, y - rad) - rad)); return (.62 + .38 * weich(0, 1, v)) * (.74 + .26 * weich(.05, .20, nr)); };
    const nv = N(11), V0 = nah ? [0, .07, .17, .32, .50, .62, .70, .76, .82, .90, .96, 1] : [0, .30, .76, 1], hoch0 = pick ? (z) => z < -.62 ? Math.min(oben(z), b) : oben(z) : oben;
    for (const s of [-1, 1]) B.gitter(ZS.length - 1, V0.length - 1, (u, v, i, j) => { const z = ZS[i], y0 = unten(z), y = mix(y0, hoch0(z), V0[j]); return [s * seite(z, y), y, z, farbe, ao(z, y)]; }, [0, .7, 0]);
    /* Radlauf: umgelegte Kante und dunkle Schale */
    for (const q of rz) for (const s of [-1, 1]) { const r = rad + (pick || art === 'suv' ? .075 : .058), m = N(16), x0 = (z, y) => seite(z, y); B.gitter(m, 1, (u, v) => { const g = Math.PI * u, z = q - r * Math.cos(g), y = Math.max(low, rad + r * Math.sin(g)); return [s * (x0(z, y) - .045 * v), y, z, farbe, .55 - .2 * v]; }, [s * 2, rad, q]); Z.gitter(m, 2, (u, v) => { const g = Math.PI * u; return [s * mix(.925, .56, v), Math.max(low - .02, rad + r * Math.sin(g)), q - r * Math.cos(g), 0x0d1013, 1]; }, [s * .74, rad + r * 2.6, q]);
      if (nah && (pick || art === 'suv')) Z.leiste(Array.from({ length: m + 1 }, (_, i) => { const g = Math.PI * (.03 + .94 * i / m), z = q - (r + .018) * Math.cos(g), y = rad + (r + .018) * Math.sin(g); return [s * (x0(z, y) + .004), y, z, s, 0, 0]; }), .055, .012, GUMMI); }
    /* Haube, Kofferraum: gewoelbt, aussen genau auf der Schulter */
    const deckel = (z0, z1, m, woelb, sicke) => B.gitter(N(12), N(m), (u, v) => { const z = mix(z0, z1, v), e = (u - .5) * 2, x = e * seite(z, oben(z)); return [x, oben(z) + woelb(z) * (1 - Math.pow(Math.abs(e), 2.6)) + (sicke ? sicke * Math.exp(-Math.pow((Math.abs(e) - .52) / .10, 2)) * weich(H, H - .5, z) : 0), z, farbe, 1]; }, [0, -9, (z0 + z1) / 2]);
    deckel(f - .02, H, 11, (z) => .052 * weich(H + .02, H - .45, z) * weich(f - .4, f + .3, z) + .012, art === 'sport' || art === 'muscle' ? .016 : .009); if (!pick && !steil) deckel(-H, t + .03, 8, (z) => .030 * weich(-H, -H + .3, z), 0);
    /* Bug und Heck */
    const gesicht = (e, y, vorn) => { const z = vorn ? H : -H, o = oben(z), u0 = unten(z), v = klemm((y - u0) / (o - u0), 0, 1); return z + (vorn ? 1 : -1) * ((vorn ? .070 : .045) * (1 - Math.pow(Math.abs(e), 3)) * (.55 + .45 * Math.sin(Math.PI * klemm(v * .92 + .06, 0, 1))) + (v < .42 ? .030 * Math.sin(Math.PI * v / .42) : 0)); };
    const aufBug = (e, y, vorn) => { const z = vorn ? H : -H, x = e * seite(z, y), h = .02, dz = (gesicht(e + h, y, vorn) - gesicht(e - h, y, vorn)) / (2 * h * seite(z, y)), dy = (gesicht(e, y + h, vorn) - gesicht(e, y - h, vorn)) / (2 * h), s = vorn ? 1 : -1, l = Math.hypot(1, dz, dy); return [x, y, gesicht(e, y, vorn), -dz * s / l, -dy * s / l, s / l]; };
    for (const vorn of [true, false]) { const z = vorn ? H : -H; if (pick && !vorn) { B.gitter(N(10), N(5), (u, v) => { const e = (u - .5) * 2, y = mix(unten(z), b, v); return [e * seite(z, y), y, z - .02 * (1 - e * e), farbe, .7 + .3 * weich(0, .5, v)]; }, [0, .7, 0]); continue; }
      B.gitter(N(14), N(10), (u, v) => { const e = (u - .5) * 2, y = mix(unten(z), oben(z), v), q = aufBug(e, y, vorn); return [q[0], y, q[2] , farbe, .66 + .34 * weich(0, .55, v)]; }, [0, .7, 0]); }
    /* Boden */
    Z.gitter(1, 1, (u, v) => [(u - .5) * 1.72, low + .015, (v - .5) * (2 * H - .3), 0x0c0f12, 1], [0, 9, 0]);

    /* ---- Fahrgastzelle ---- */
    const gurtX = (z) => seite(z, oben(z)) - .006, rahm = R - .082, gurtY = (z) => oben(z) + .002;
    if (!offen) {
      const post = S.post !== undefined ? S.post : S.seat.z - .40, zA = (v) => mix(f - .02, a, v), zC = (v) => mix(t + .02, c, v), sx = (z, v) => mix(gurtX(z), w + .006, v) + .020 * Math.sin(Math.PI * v), sy = (z, v) => mix(gurtY(z), rahm, v);
      const punkt = (s, z0, z1, v) => { const zb = mix(z0, z1, v); return [s * sx(z0, v), sy(z0, v), zb]; }, nor = (s) => { const l = Math.hypot(rahm - b, gurtX(0) - w); return [s * (rahm - b) / l, (gurtX(0) - w) / l, 0]; };
      const cb = steil ? .15 : art === 'klassiker' ? .20 : .24, ca = steil ? .12 : .17;      // Breite der hinteren Saeule unten und oben
      for (const s of [-1, 1]) {
        const M = nor(s), g0 = van ? post + .02 : t + cb, g1 = van ? post - .03 : c + ca;
        G.gitter(N(9), N(4), (u, v) => { const p = punkt(s, mix(g0, f - .055, u), mix(g1, a - .035, u), v); return [p[0], p[1], p[2], 0xffffff, 1]; }, [0, b + .3, -.2]);
        /* hintere Saeule in Wagenfarbe */
        B.gitter(N(4), N(5), (u, v) => { const p = punkt(s, mix(t + .012, g0 + .01, u), mix(c - .01, g1 + .01, u), v); return [p[0] + s * .005, p[1], p[2], dach, .92]; }, [0, b + .3, -.2]);
        const kante = (z0, z1, h) => { const Q = [], m = N(6); for (let i = 0; i <= m; i++) { const v = i / m, p = punkt(s, z0, z1, v); Q.push([p[0] + M[0] * h, p[1] + M[1] * h, p[2], M[0], M[1], M[2]]); } return Q; };
        B.leiste(kante(f - .028, a - .012, .004), [.062, .052], .018, dach, .95); Z.leiste(kante(post, post - .04, .003), .075, .012, SCHWARZ); if (!van && !S.zweisitzer && !steil) Z.leiste(kante(g0 + .012, g1 + .008, .004), .022, .010, SCHWARZ);
        /* Zierleiste unter und ueber den Scheiben */
        const zg = [], zo = [], m = N(9); for (let i = 0; i <= m; i++) { const u = i / m, z = mix(g0 - .02, f - .04, u); zg.push([s * (gurtX(z) + .004), gurtY(z) + .006, z, s * .8, .6, 0]); const z2 = mix(g1 - .02, a - .02, u); zo.push([s * (w + .012), rahm - .004, z2, s, 0, 0]); } if (nah) Z.leiste(zg, .026, .008, art === 'klassiker' || S.premium ? CHROM : SCHWARZ); if (nah && !van) Z.leiste(zo.map((q) => [q[0] - s * .003, q[1] - .024, q[2] - .014, q[3], q[4], q[5]]), .030, .010, SCHWARZ); if (nah) Z.leiste(zo, .022, .008, art === 'klassiker' || S.premium ? CHROM : SCHWARZ);
      }
      /* Frontscheibe, Heckscheibe: gebogen */
      const scheibe = (z0, z1, y0, bau) => G.gitter(N(10), N(5), (u, v) => { const e = (u - .5) * 2, x = e * (mix(gurtX(z0), w, v) - .030); return [x, mix(y0, rahm + .012, v), mix(z0, z1, v) + bau * (1 - e * e) * (1 - .35 * v), 0xffffff, 1]; }, [0, b + .3, (a + c) / 2]);
      scheibe(f, a, oben(f) + .012, .060); if (van) B.gitter(N(8), N(5), (u, v) => { const e = (u - .5) * 2; return [e * (mix(gurtX(t), w, v) - .02), mix(oben(t), rahm + .012, v), mix(t, c, v) - .02 * (1 - e * e), dach, .92]; }, [0, b + .3, 0]); else if (!pick) scheibe(t + .02, c, oben(t) + .02, -.050); else { scheibe(t, c, b + .06, -.012); }
      Z.gitter(N(10), 1, (u, v) => { const e = (u - .5) * 2; return [e * (gurtX(f) - .02), oben(f) + .010 + v * .035, f + .012 + .062 * (1 - e * e) - v * .03, 0x101418, 1]; }, [0, 0, f]);
      /* Dach */
      B.gitter(N(10), N(11), (u, v) => { const z = mix(c - .035, a + .035, v), e = (u - .5) * 2, rand = Math.pow(Math.abs(e), 5), end = weich(0, .10, v) * weich(1, .92, v); return [e * (w + .016), mix(rahm + .010, R - .012, end) + .024 * Math.sin(Math.PI * v) * end - .058 * rand * end - (1 - end) * .010 * rand, z, dach, 1]; }, [0, 0, (a + c) / 2]);
      if (art === 'suv') for (const s of [-1, 1]) { const Q = []; for (let i = 0; i <= 8; i++) { const v = i / 8; Q.push([s * (w - .10), R + .004 + .05 * Math.sin(Math.PI * Math.pow(v, .8)) * .9, mix(c + .05, a - .10, v), 0, 1, 0]); } Z.leiste(Q, .028, .014, 0x9aa3aa); }
      if (nah && !van && !pick && art !== 'klassiker') B.kissen(0, R + .020, c + .14, .010, .022, .060, dach, .7);
    } else {
      G.gitter(N(10), N(4), (u, v) => { const e = (u - .5) * 2, rb = R - .04; return [e * (mix(gurtX(f), w, v) - .03), mix(oben(f) + .01, rb, v), mix(f, a, v) + .055 * (1 - e * e), 0xffffff, 1]; }, [0, b, -1]);
      for (const s of [-1, 1]) { const Q = []; for (let i = 0; i <= 4; i++) { const v = i / 4; Q.push([s * (mix(gurtX(f), w, v) - .012), mix(oben(f), R - .03, v), mix(f, a, v), s * .7, .3, .6]); } Z.leiste(Q, .040, .018, CHROM); Z.kissen(s * .44, b + .20, -.52, .035, .17, .035, CHROM, .5); }
      const q = []; for (let i = 0; i <= 8; i++) { const e = (i / 8 - .5) * 2; q.push([e * w, R - .03, a + .05 * (1 - e * e), 0, .8, .6]); } Z.leiste(q, .034, .016, CHROM);
      Z.gitter(N(10), N(6), (u, v) => { const e = (u - .5) * 2, q2 = Math.sin(Math.PI * v); return [e * .80, b - .03 + .14 * q2 * (1 - .4 * Math.pow(Math.abs(e), 4)), mix(-1.42, -.94, v), 0x3a2a22, .85 + .2 * Math.abs(Math.sin(v * 9))]; }, [0, 0, -1.2]);
      B.gitter(N(10), 3, (u, v) => { const z = mix(-1.66, -1.34, v), e = (u - .5) * 2; return [e * seite(z, oben(z)), oben(z) + .012 * (1 - e * e), z, farbe, 1]; }, [0, -9, -1.5]);
    }
    /* ---- Pickup: Ladeflaeche ---- */
    if (pick) { Z.gitter(1, 1, (u, v) => [(u - .5) * 1.70, .74, mix(-H + .05, -.64, v), 0x2b3036, 1], [0, 0, -1.5]); for (let i = -4; i <= 4 && nah; i++) Z.gitter(1, 1, (u, v) => [i * .18 + (u - .5) * .06, .755, mix(-H + .06, -.66, v), 0x3d444c, 1], [0, 0, -1.5]);
      for (const s of [-1, 1]) { Z.gitter(1, 1, (u, v) => [s * .85, mix(.74, b - .01, v), mix(-H + .05, -.64, u), 0x23282e, 1], [s * 3, .9, -1.5]); B.gitter(N(8), 1, (u, v) => { const z = mix(-H + .02, -.62, u); return [s * mix(gurtX(z) + .002, .85, v), b, z, farbe, 1]; }, [0, -9, -1.5]); const Q = []; for (let i = 0; i <= 6; i++) { const z = mix(-H + .04, -.66, i / 6); Q.push([s * .895, b + .012, z, 0, 1, 0]); } Z.leiste(Q, .10, .012, GUMMI); } Z.gitter(1, 1, (u, v) => [(u - .5) * 1.70, mix(.74, b - .01, v), -.635, 0x23282e, 1], [0, .9, 3]); B.gitter(1, 1, (u, v) => [(u - .5) * 1.70, mix(.74, b, v), -H + .05, farbe, .7], [0, .9, -9]); B.gitter(6, 2, (u, v) => { const e = (u - .5) * 2; return [e * (gurtX(-.6) - .01), mix(b - .02, b + .10, v), -.60 + .02 * v, farbe, .9]; }, [0, 0, 5]); }

    /* ---- Fugen, Griffe, Spiegel ---- */
    const vz = van ? 1.40 : .82, hz = S.seat.z - .40, FU = nah ? .0085 : 0;
    const fuge = (P2) => { if (FU) for (const s of [-1, 1]) { const Q = []; for (let i = 0; i < P2.length - 1; i++) { const m = 6; for (let j = i ? 1 : 0; j <= m; j++) Q.push(aufSeite(mix(P2[i][0], P2[i + 1][0], j / m), mix(P2[i][1], P2[i + 1][1], j / m), s)); } Z.band(Q, FU, .0022, 0x07090b, 1); } };
    fuge([[vz + .06, oben(vz) - .03], [vz, b - .30], [vz, low + .12]]); fuge([[hz, oben(hz) - .02], [hz, low + .12]]); fuge([[vz, low + .12], [hz, low + .12]]); if (!S.zweisitzer && !S.sport && !offen && !van) { const e = Math.max(t + .10, rz[1] + .34); fuge([[e, oben(e) - .02], [e + .02, b - .30], [Math.max(e, rz[1] + rad + .10), low + .16]]); }
    if (van) { fuge([[-.55, b + .02], [-.55, low + .10]]); fuge([[-1.95, b + .02], [-1.95, low + .10]]); }
    if (nah) { for (const s of [-1, 1]) { const Q = []; for (let i = 0; i <= 10; i++) { const z = mix(f + .04, H - .16, i / 10), e = .90; Q.push([s * e * seite(z, oben(z)), oben(z) + .016 + .010 * (1 - e), z, 0, 1, 0]); } Z.band(Q, .008, .003, 0x07090b); }
      const Q = []; for (let i = 0; i <= 12; i++) { const e = (i / 12 - .5) * 1.8, z = H - .13; Q.push([e * seite(z, oben(z)), oben(z) + (.052 * weich(H + .02, H - .45, z) + .012) * (1 - Math.pow(Math.abs(e), 2.6)) + .001, z, 0, .9, .4]); } Z.band(Q, .008, .004, 0x07090b); if (!pick && !steil && !van) { const Q2 = []; for (let i = 0; i <= 12; i++) { const e = (i / 12 - .5) * 1.7; Q2.push(aufBug(e, b - .30, false)); } Z.band(Q2, .008, .003, 0x07090b); } }
    const gr = van ? [S.seat.z - .24, -.42] : S.zweisitzer || S.sport || offen ? [S.seat.z - .26] : [Math.max(-.88, rz[1] + .42), S.seat.z - .12];
    for (const s of [-1, 1]) { for (const z of gr) { const q = aufSeite(z, b - .135, s); if (nah) Z.gitter(6, 3, (u, v) => { const p = aufSeite(z + (u - .5) * .20, b - .135 + (v - .5) * .055, s); return [p[0] + s * .0025, p[1], p[2], 0x0c0f12, 1]; }, [0, .7, z]); if (nah) Z.kissen(q[0] + s * .020, b - .128, z, .010, .011, .090, S.premium || art === 'klassiker' ? CHROM : farbe, .5); }
      const mz = f - .30, mx = gurtX(mz), gross = van || pick; if (nah) Z.leiste([[s * (mx - .02), oben(mz) + .03, mz + .02, 0, 1, 0], [s * (mx + .09), oben(mz) + .075, mz + .01, 0, 1, 0]], .05, .012, SCHWARZ); B.kissen(s * (mx + .125), oben(mz) + (gross ? .165 : .115), mz, .082, gross ? .125 : .062, .052, farbe, .55); if (nah) Z.gitter(6, 3, (u, v) => [s * (mx + .125) + (u - .5) * .13, oben(mz) + (gross ? .165 : .115) + (v - .5) * (gross ? .20 : .085), mz - .054, 0x8fa3b3, 1], [s * mx, 1, mz + .3]); }

    /* ---- Gesicht ---- */
    const flicken = (ziel, e0, e1, y0, y1, vorn, hoch, farbe2, k, form, m2, n2) => ziel.gitter(N(m2 || 8), N(n2 || 3), (u, v) => { let e = mix(e0, e1, u), y = mix(y0, y1, v); if (form) { const q = form(u, v); e += q[0]; y += q[1]; } const p = aufBug(klemm(e, -1, 1), y, vorn), ab = hoch + .009; return [p[0] + p[3] * ab, p[1] + p[4] * ab, p[2] + p[5] * ab, farbe2, k]; }, [0, .7, 0]);      // 9 mm Luft: sonst sticht das grob gerechnete Blech durch Leuchten und Grill
    const rund = art === 'klein' || art === 'klassiker' || art === 'muscle', yL = n - (art === 'suv' || pick || van ? .185 : .165);
    const kappe = (s, z0, z1, y0, y1, vorn, hoch, f3, k, ziel) => ziel.gitter(N(5), 2, (u, v) => { const z = mix(z0, z1, u), y = mix(mix(y0, y1, v), (y0 + y1) / 2, u * .55), p = aufSeite(z, y, s), ab = hoch + .009; return [p[0] + p[3] * ab, p[1] + p[4] * ab, p[2] + p[5] * ab, f3, k]; }, [0, .7, 0]);
    for (const s of [-1, 1]) {
      if (rund) { const mz2 = (e) => gesicht(e, yL, true); for (const e of art === 'klein' ? [.66] : [.56, .80]) { const r = art === 'klein' ? .118 : .086, x = s * e * seite(H, yL), z = mz2(e) - .015; Z.rohr(x, yL, z + .012, r + .014, .060, CHROM); Z.scheibe(x, yL, z + .030, r + .012, 0x9aa7b0, 1, [x, yL, z - 1]); L.gitter(nah ? 16 : 6, nah ? 4 : 1, (u, v) => [x + Math.cos(u * 6.2832) * r * v, yL + Math.sin(u * 6.2832) * r * v, z + .034 + .024 * (1 - v * v), 0xf1f6fa, .72 + .28 * (1 - v)], [x, yL, z - 1]); } }
      else { const d = art === 'sport' ? .040 : van || pick ? .085 : .055, sch = (u, v) => [0, s * 0 + (u - .5) * (art === 'sport' ? .05 : .022) + (v - .5) * -.0 * u]; flicken(Z, s * .46, s * 1.0, yL - d - .012, yL + d + .012, true, .004, 0x0b0e12, 1, sch, 8, 3); flicken(L, s * .51, s * .985, yL - d * .30, yL + d * .62, true, .010, 0xeaf3fa, 1, sch, 8, 2); kappe(s, H - .004, H - .24, yL - d - .01 + .011, yL + d + .012 + .011, true, .004, 0x0b0e12, 1, Z); kappe(s, H - .004, H - .17, yL - d * .30 + .011, yL + d * .62 + .011, true, .009, 0xeaf3fa, 1, L); }
      if (nah) { flicken(Z, s * .62, s * .86, low + .075, low + .15, true, .005, 0x0b0e12, 1, null, 4, 2); flicken(L, s * .68, s * .80, low + .10, low + .125, true, .010, 0xdfe9f0, .8, null, 3, 1); }
      /* Rueckleuchten */
      const yR = (pick ? b - .20 : van ? b - .10 : b - .27) + (art === 'klassiker' ? .06 : 0), hR = pick || van ? .17 : art === 'klein' ? .10 : art === 'sport' ? .026 : .052, e0 = pick || van ? .84 : art === 'klein' ? .74 : art === 'sport' ? .14 : .44; flicken(Z, s * (e0 - .02), s * 1, yR - hR - .012, yR + hR + .012, false, .004, 0x1a0b0c, 1, null, 7, 3); flicken(Br, s * e0, s * .985, yR - hR, yR + hR, false, .012, 0xffffff, 1, null, 7, 2); if (!pick) { kappe(s, -H + .004, -H + .17, yR - hR - .01, yR + hR + .01, false, .004, 0x1a0b0c, 1, Z); kappe(s, -H + .004, -H + .13, yR - hR, yR + hR, false, .011, 0xffffff, 1, Br); }
      if (nah) flicken(Z, s * .62, s * .84, low + .13, low + .155, false, .006, 0x5a1512, 1, null, 4, 1);
      if (nah && art !== 'klassiker' && !van) { const x = s * (art === 'sport' || art === 'muscle' ? .52 : .62); Z.rohr(x, low + .045, -H + .02, .036, .13, 0x9aa1a6); Z.scheibe(x, low + .045, -H - .042, .033, 0x08090a, 1, [x, 0, 0]); }
    }
    /* Kuehlergrill, Lufteinlass, Kennzeichen, Zeichen */
    const gY = yL - (art === 'sport' ? .11 : .015), gH = art === 'suv' || pick ? .115 : van ? .070 : art === 'sport' ? .030 : .070, gE = art === 'klein' ? .34 : art === 'sport' ? .50 : art === 'muscle' ? .42 : .40;
    flicken(Z, -gE, gE, gY - gH, gY + gH, true, .004, 0x090b0e, 1, null, 8, 3); const latten = art === 'suv' ? 3 : pick ? 3 : 5; for (let i = 0; i < latten && nah; i++) { const y = gY - gH + (i + .5) / latten * gH * 2, Q = []; for (let j = 0; j <= 10; j++) Q.push(aufBug(mix(-gE + .02, gE - .02, j / 10), y, true)); Z.band(Q, pick || art === 'suv' ? .022 : .010, .019, pick || art === 'suv' || art === 'klassiker' || S.premium ? CHROM : 0x5d666e); }
    if (nah) { const Q = [], o = [[-gE, -gH], [gE, -gH], [gE, gH], [-gE, gH], [-gE, -gH]]; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const u = j / 6; Q.push(aufBug(mix(o[i][0], o[i + 1][0], u), gY + mix(o[i][1], o[i + 1][1], u), true)); } Q.push(Q[0]); Z.band(Q, .016, .018, S.premium || pick || art === 'klassiker' ? CHROM : 0x2b3239); Z.kissen(0, gY + gH + .038, gesicht(0, gY + gH + .038, true) + .004, .030, .018, .008, CHROM, .8); }
    flicken(Z, -.66, .66, low + .075, low + .165, true, .004, 0x0b0e12, 1, (u, v) => [0, .02 * Math.pow(Math.abs(u - .5) * 2, 3) * (v - .5)], 10, 2); if (nah) flicken(Z, -.60, .60, low + .030, low + .095, false, .005, 0x12161a, 1, null, 8, 2);
    const schild = (vorn, y) => { const z = gesicht(0, y, vorn) + (vorn ? .014 : -.014); Z.gitter(1, 1, (u, v) => [(u - .5) * .32, y + (v - .5) * .155, z, 0xc9cfd2, 1], [0, y, 0]); if (nah) for (let i = 0; i < 6; i++) Z.gitter(1, 1, (u, v) => [-.098 + i * .039 + (u - .5) * .022, y - .004 + (v - .5) * .062, z + (vorn ? .002 : -.002), 0x22345a, 1], [0, y, 0]); }; schild(true, low + .20); schild(false, pick ? .60 : van ? .80 : b - .45);
    if (art === 'klassiker') { for (const v of [true, false]) { const Q = []; for (let i = 0; i <= 14; i++) { const e = (i / 14 - .5) * 2, p = aufBug(klemm(e, -.98, .98), .47, v); Q.push(p); } Z.leiste(Q, .14, .040, CHROM); } for (const s of [-1, 1]) { const Q = []; for (let i = 0; i <= 16; i++) Q.push(aufSeite(mix(-H + .10, H - .20, i / 16), .70, s)); Z.leiste(Q, .028, .008, CHROM); B.gitter(N(9), 3, (u, v) => { const z = mix(-1.30, -H + .02, u), h = .22 * weich(0, 1, u), q = mix(0, 1, v); return [s * (seite(z, oben(z)) + .02 * u - (v > .5 ? .05 : 0) * 0), oben(z) - .04 + h * Math.sin(Math.PI * Math.min(1, q * .5 + .0)) * 1.0, z, farbe, 1]; }, [0, .7, -1.8]); } }
    if (art === 'muscle') { B.kissen(0, oben(1.42) + .055, 1.42, .28, .045, .34, farbe, .45); for (const s of [-1, 1]) { const m = (z0, z1, y) => { const Q = []; for (let i = 0; i <= 10; i++) { const z = mix(z0, z1, i / 10); Q.push([s * .17, y(z), z, 0, 1, 0]); } Z.band(Q, .15, .004, 0xe9ecee); }; m(1.80, H - .03, (z) => oben(z) + .062); m(f + .02, 1.06, (z) => oben(z) + .062); m(c + .02, a - .02, (z) => R + .010 + .012 * Math.sin(Math.PI * (z - c) / (a - c))); if (!steil) m(-H + .06, t - .02, (z) => oben(z) + .032); } B.kissen(0, b + .15, -H + .14, .78, .018, .10, farbe, .5); for (const s of [-1, 1]) B.kissen(s * .60, b + .07, -H + .16, .022, .085, .06, farbe, .6); }
    if (art === 'sport') { B.kissen(0, oben(-H + .16) + .055, -H + .10, .70, .012, .085, farbe, .5); for (const s of [-1, 1]) flicken(Z, s * .74, s * .97, low + .16, low + .30, true, .005, 0x0b0e12, 1, null, 4, 2); }
    // Silhouetten und Leuchtensignaturen bleiben Teil der vorhandenen Geometrien.
    if(S.serie==='gt'){
      const y=oben(-H+.24);
      for(const s of [-1,1]){
        Z.kissen(s*.53,y+.116,-H+.23,.022,.13,.057,SCHWARZ,.25);
        Z.kissen(s*.79,y+.255,-H+.18,.016,.076,.133,SCHWARZ,.22);
        Z.kissen(s*.913,.296,0,.053,.04,.86,SCHWARZ,.25);
        for(let i=0;i<3;i++)Z.kissen(s*.48,oben(1.38+i*.11)+.046,1.38+i*.11,.135,.012,.028,0x151d27,.42);
      }
      Z.kissen(0,y+.24,-H+.17,.802,.022,.106,SCHWARZ,.35);
      L.kissen(0,y+.222,-H+.068,.34,.008,.01,0xfa321d,.25);
    }
    if(S.serie==='trail'){
      for(const s of [-1,1]){
        Z.kissen(s*.612,R+.017,-.68,.034,.05,1.04,0x29343e,.43);
        Z.kissen(s*.959,.386,0,.07,.043,.969,0x222935,.28);
        for(let i=-1;i<=1;i++)flicken(L,s*.63,s*.715,1.13+i*.096,1.196+i*.096,false,.012,0xf72819,1,null,3,1);
        for(const z of [-1.34,.04])Z.kissen(0,R+.08,z,.67,.023,.05,0x354956,.26);
      }
      Z.kissen(0,R+.198,-.61,.62,.126,1.01,0x303d48,.59);
      Z.kissen(0,R+.186,-.61,.625,.019,1.02,0x121921,.33);
    }
    if(S.serie==='ev'){
      flicken(Z,-.55,.55,gY-gH-.02,gY+gH+.025,true,.034,0x142232,1,null,12,4);
      flicken(L,-.72,.72,yL+.036,yL+.054,true,.043,0xbaefff,1,null,12,1);
      flicken(L,-.64,.64,b-.252,b-.228,false,.027,0xff351f,1,null,12,1);
      for(const s of [-1,1]){
        Z.kissen(s*.942,.357,0,.041,.018,.938,0xb5c6d6,.32);
        Z.kissen(s*.938,.91,.39,.033,.016,.107,CHROM,.32);
      }
    }
    if (!nah) { Z.gitter(1, 1, (u, v) => [(u - .5) * 1.6, S.hip + .02, mix(t, f, v), 0x22262c, 1], [0, 0, 0]); for (const x of [-.44, .44]) Z.kissen(x, S.hip + .28, S.seat.z - .2, .22, .32, .07, S.leather, .5); }
    const teil = [B.ende(), null, G.ende(), L.ende()], zier = Z.ende();
    if (nah && W) { const q = new W.Batch(); W.cabin(q, S); const g = q.finish(); teil[1] = verbinde(T, [zier, g]); } else teil[1] = zier;
    return { teile: teil, brems: Br.ende(), seite: aufSeite };
  }
  function verbinde(T, L) { let n = 0, m = 0; for (const g of L) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let o = 0, q = 0; for (const g of L) { const a = g.attributes; P.set(a.position.array, o * 3); N.set(a.normal.array, o * 3); if (a.color) C.set(a.color.array, o * 3); const k = g.index ? g.index.count : a.position.count; for (let i = 0; i < k; i++) I[q + i] = o + (g.index ? g.index.array[i] : i); q += k; o += a.position.count; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; }

  /* ---- Rad: Reifen mit Schulter, tiefe Felge, Speichen, Bremsscheibe ---- */
  function rad(T, art, F) {
    const Z = sammler(T, F), n = art === 'sport' ? 5 : art === 'limo' ? 10 : art === 'suv' || art === 'pickup' ? 6 : art === 'klassiker' ? 0 : art === 'muscle' ? 5 : 7, m = (F || 1) > .8 ? 20 : 8, nah = (F || 1) > .8;
    const dreh = (P2, f, k) => Z.gitter(m, P2.length - 1, (u, v, i, j) => { const w = u * 6.2832, [x, r, q, h] = P2[j]; return [x, Math.cos(w) * r, Math.sin(w) * r, q === undefined ? f : q, h === undefined ? k : h]; }, [0, 0, 0]);
    if (!nah) { dreh([[-.118, .245], [-.112, .338], [.112, .338], [.118, .245]], 0x15181c, 1); for (const s of [-1, 1]) dreh([[s * .118, .247, 0x70787e], [s * .095, .13, 0x5d656b], [s * .118, .0, 0x7a838a]], 0, 1); return Z.ende(); }
    dreh([[-.118, .245], [-.122, .29], [-.112, .335], [-.080, .350], [.080, .350], [.112, .335], [.122, .29], [.118, .245]], 0x15181c, 1);
    for (const s of [-1, 1]) { const x = (v) => s * v, i0 = Z.I.length; dreh([[x(.118), .247, 0x8d979f], [x(.126), .243, 0x98a2a9], [x(.120), .228, 0x7e8890], [x(.066), .222, 0x181c20], [x(.040), .02, 0x101316]], 0, 1); if (nah) { dreh([[x(.055), .165, 0x2c3136], [x(.060), .165, 0x474e54], [x(.060), .08, 0x3c4349], [x(.056), .08, 0x24282c]], 0, 1); }
      if (n) for (let i = 0; i < n; i++) { const w0 = i / n * 6.2832, b0 = art === 'sport' || art === 'muscle' ? .078 : n > 8 ? .032 : .060; const teile2 = art === 'sport' ? [-.10, .10] : [0]; for (const vs of teile2) Z.gitter(nah ? 4 : 2, nah ? 3 : 1, (u, v) => { const r = mix(.045, .238, v), w = w0 + vs * v, e = (u - .5) * (art === 'sport' ? b0 * .62 : b0) * (1 + .25 * v), tiefe = .122 - .016 * Math.sin(Math.PI * v) - .012 * Math.pow(Math.abs(u - .5) * 2, 2); return [x(tiefe), Math.cos(w) * r - Math.sin(w) * e, Math.sin(w) * r + Math.cos(w) * e, art === 'muscle' ? 0x4d545b : 0x9aa4ab, .74 + .3 * (1 - Math.abs(u - .5) * 2)]; }, [0, 0, 0]); }
      else dreh([[x(.124), .205, 0xdde3e7], [x(.136), .15, 0xe6ebee], [x(.146), .08, 0xc9d1d6], [x(.150), .0, 0xdfe5e9]], 0, 1); Z.gitter(m > 14 ? 14 : 8, 2, (u, v) => { const w = u * 6.2832, r = .046 * v; return [x(.134 - .012 * v * v), Math.cos(w) * r, Math.sin(w) * r, 0x9aa4ab, 1]; }, [0, 0, 0]); }
    return Z.ende();
  }
  /* ---- Aufdrucke: erfundene Firmen auf Lastern, Werbung am Bus ---- */
  const drucke = new Map();
  function druck(T, art) {
    if (drucke.has(art)) return drucke.get(art);
    const c = document.createElement('canvas'), w = 1024, h = art[0] === 'b' ? 224 : 384; c.width = w; c.height = h; const g = c.getContext('2d'), n = +art.slice(1);
    const text = (s, x, y, gr, f, stil) => { g.font = (stil || 'bold') + ' ' + gr + 'px Arial, Helvetica, sans-serif'; g.fillStyle = f; g.fillText(s, x, y); };
    if (art[0] === 'l') {
      if (n === 0) { g.fillStyle = '#e9ebe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8582b'; g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(300, 180, 520, 390, 1024, 210); g.lineTo(1024, 384); g.lineTo(0, 384); g.fill(); g.fillStyle = '#1f3f57'; g.beginPath(); g.moveTo(0, 340); g.bezierCurveTo(320, 230, 560, 410, 1024, 270); g.lineTo(1024, 384); g.lineTo(0, 384); g.fill(); text('TRAGFIX', 70, 150, 128, '#1f3f57', 'italic 900'); text('Umzüge ohne Rückenschmerzen', 76, 205, 38, '#d8582b'); g.fillStyle = '#c99a5b'; for (const [x, y, q] of [[760, 78, 96], [862, 98, 76], [796, -4, 80]]) { g.fillRect(x, y + 20, q, q); g.fillStyle = '#e4c79a'; g.fillRect(x + q * .42, y + 20, q * .16, q); g.fillStyle = '#c99a5b'; } }
      else if (n === 1) { const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#1c5b45'); v.addColorStop(1, '#123c31'); g.fillStyle = v; g.fillRect(0, 0, w, h); const o = [['#e0492f', 780, 210, 78], ['#f0a531', 882, 232, 66], ['#8fc143', 700, 262, 58], ['#7c3f86', 830, 296, 56], ['#f3d14e', 930, 306, 48]]; for (const [f, x, y, r] of o) { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .32, 0, 7); g.fill(); g.strokeStyle = '#3b5a24'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + 10, y - r - 24); g.stroke(); } text('Frischkiste', 60, 190, 124, '#f6efd9'); text('Obst & Gemüse vom Markt, jeden Morgen', 66, 252, 32, '#b9d8a0'); }
      else { g.fillStyle = '#dfe5e9'; g.fillRect(0, 0, w, h); g.fillStyle = '#14406e'; g.fillRect(0, 0, w, 74); g.fillRect(0, 318, w, 66); g.strokeStyle = '#4aa3d8'; g.lineWidth = 10; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(872, 196, 30 + i * 24, -.9, 3.9); g.stroke(); } text('NORDPOL', 60, 226, 134, '#14406e', '900'); text('KÜHLFRACHT', 66, 284, 46, '#4aa3d8'); text('−18 °C bis vor die Tür', 60, 364, 34, '#dfe5e9'); }
    } else {
      const F = [['#5b2a86', '#f7c94b', 'LAUTE NÄCHTE', 'Das Musical am Broadway'], ['#0e6f7a', '#fdf3dc', 'Café Linden', 'Zimtschnecken. Warm. Jetzt.'], ['#c8372d', '#ffffff', 'NEBENAN FM', 'Der Sender für deinen Block']][n % 3]; g.fillStyle = F[0]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(640 + i * 70, 0); g.lineTo(700 + i * 70, 0); g.lineTo(560 + i * 70, h); g.lineTo(500 + i * 70, h); g.fill(); } text(F[2], 46, 122, 104, F[1], '900'); text(F[3], 50, 186, 42, '#ffffff', 'normal'); }
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(30,24,18,.34)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; const m = new T.MeshLambertMaterial({ map: t }); drucke.set(art, m); return m;
  }
  function tafel(T, art, w, h, x, y, z, ry, name) { const m = new T.Mesh(new T.PlaneGeometry(w, h), druck(T, art)); m.name = name || 'Aufdruck'; m.position.set(x, y, z); m.rotation.y = ry; return m; }

  /* ---- Lastwagen: Fahrerhaus mit schraeger Scheibe, Koffer mit Schienen und Aufdruck ---- */
  let lasterZahl = 0; const lasterForm = new Map(); let lasterRad = null;
  function laster(T, W, typ, farbe) {
    const L = typ.laenge, B = typ.breite, vo = L / 2, kz = vo - 1.15, g = new T.Group(), key = farbe + '|' + L + '|' + B;
    // Die Koordinaten gehören zur Kabine, nicht zur Pkw-Bodenwanne.
    const seat = {x:B/2-.59, y:1.324, z:kz-.094, scale:.968};
    const wheel = {x:seat.x, y:seat.y+.305, z:seat.z+.475, r:.198, tilt:.57};
    if (!lasterForm.has(key)) {
      const K = new W.Batch(), Z = new W.Batch(), G = new W.Batch(), A = new W.Batch(); K.fase = .09; Z.fase = .018;
      const neu = window.CITY_GROSS312 && window.CITY_GROSS312.laster(T, typ, farbe);   // Haut der Kabine seit 3.12
      if (neu) Z.box(B - .9, .22, 2.0, 0, .68, kz, 0x15191d);
      else {
      // Boden, Stirnblech und Türen einzeln. Der frühere volle Quader
      // verschloss den Innenraum bis 1,54 m, mitten durch Fahrer und Armaturen.
      K.box(B, .30, 2.28, 0, .63, kz, farbe);
      K.fase=.042;
      K.box(B, .81, .146, 0, 1.133, vo-.086, farbe);
      K.box(B-.06,.82,.10,0,1.128,kz-1.08,farbe);
      for(const s of [-1,1]) K.box(.112,.803,2.1,s*(B/2-.056),1.136,kz-.048,farbe);
      K.fase=.075; K.box(B - .10, .26, 1.86, 0, 2.38, kz - .16, farbe); K.fase = .02; K.box(B - .06, .86, .10, 0, 1.92, kz - 1.08, farbe);
      for (const s of [-1, 1]) { const x = s * (B / 2 - .05); K.beam([x, 1.50, vo - .05], [s * (B / 2 - .11), 2.30, vo - .34], .085, .10, farbe); K.beam([x, 1.50, kz - 1.02], [s * (B / 2 - .09), 2.30, kz - 1.00], .10, .12, farbe); K.box(.10, .14, 1.9, s * (B / 2 - .08), 2.30, kz - .10, farbe);
        const q = [[s * (B / 2 - .045), 1.53, kz - .96], [s * (B / 2 - .045), 1.53, vo - .12], [s * (B / 2 - .10), 2.25, vo - .37], [s * (B / 2 - .10), 2.25, kz - .96]]; if (s > 0) q.reverse(); G.quad(...q, 0xffffff);
        Z.box(.014, .96, .012, s * (B / 2 + .003), 1.02, kz - .86, 0x0c0e10); Z.box(.014, .96, .012, s * (B / 2 + .003), 1.02, vo - .20, 0x0c0e10); Z.box(.05, .035, .20, s * (B / 2 + .018), 1.36, kz - .66, 0x14181c);
        Z.box(.10, .06, .62, s * (B / 2 + .01), .40, kz + .02, 0x3a4046); Z.box(.06, .05, .05, s * (B / 2 + .10), 2.16, vo - .22, 0x14181c); Z.box(.06, .05, .05, s * (B / 2 + .10), 1.62, vo - .22, 0x14181c); Z.box(.13, .50, .20, s * (B / 2 + .16), 1.89, vo - .22, 0x181c21); Z.box(.10, .44, .012, s * (B / 2 + .16), 1.89, vo - .325, 0x8fa3b3);
        Z.box(.46, .20, .05, s * (B / 2 - .33), .76, vo + .010, 0x0d1013); A.box(.30, .075, .03, s * (B / 2 - .37), .79, vo + .035, 0xf1f7fb); A.box(.12, .06, .03, s * (B / 2 - .17), .79, vo + .035, 0xffb347); A.box(.14, .05, .03, s * (B / 2 - .36), .49, vo + .065, 0xd9e4ea);
        Z.beam([s * .12, 1.545, vo - .015], [s * .52, 1.76, vo - .10], .018, .018, 0x0c0e10); }
      G.quad([-(B / 2 - .09), 1.53, vo - .035], [B / 2 - .09, 1.53, vo - .035], [B / 2 - .15, 2.28, vo - .32], [-(B / 2 - .15), 2.28, vo - .32], 0xffffff);
      Z.box(B - .14, .10, .24, 0, 2.31, vo - .24, 0x1a1e23); Z.box(B - .7, .54, .05, 0, 1.12, vo + .008, 0x12161a); for (let i = 0; i < 6; i++) Z.box(B - .78, .028, .03, 0, .92 + i * .078, vo + .036, i === 5 ? 0xc4ccd2 : 0x6b757d); Z.box(B - .02, .26, .20, 0, .47, vo - .01, 0x2a3036); Z.box(.40, .12, .02, 0, .47, vo + .10, 0xc9cfd2);
      }
      // Luftgefederte Sitze mit Seitenwangen und getrennten Kopfstützen.
      const {x,y,z}=seat, anthrazit=0x202c38, stoff=0x53677a, silber=0x97a5ae;
      Z.fase=0;
      Z.box(B-.17,.04,2.04,0,.798,kz-.018,0x151f29);
      Z.box(B-.23,1.41,.03,0,1.526,kz-1.01,anthrazit);
      Z.box(B-.27,.24,.315,0,2.134,kz-.82,0x354654);
      for(const s of [-1,1]){
        const u=s*x, rand=s*(B/2-.13);
        Z.box(.42,.302,.428,u,.965,z,anthrazit);
        Z.softBox(.574,.147,.529,u,y-.173,z+.058,stoff);
        Z.beam([u,y-.137,z-.158],[u,y+.427,z-.241],.542,.137,anthrazit);
        Z.beam([u,y-.08,z-.105],[u,y+.391,z-.172],.344,.079,stoff);
        for(const q of [-1,1]){
          Z.beam([u+q*.219,y-.093,z-.068],[u+q*.19,y+.372,z-.146],.074,.12,0x354455);
          Z.box(.02,.14,.02,u+q*.083,y+.448,z-.214,silber);
        }
        Z.softBox(.32,.213,.147,u,y+.588,z-.23,0x313e4e);
        Z.box(.035,.104,.057,u-s*.30,y-.071,z+.06,0xc34123);
        Z.box(.058,.569,1.5,rand,1.22,kz-.04,anthrazit);
        Z.box(.137,.066,.542,rand-s*.047,1.304,kz,stoff);
        Z.box(.035,.036,.16,rand-s*.035,1.432,kz+.33,silber);
        Z.box(.54,.107,.253,u,2.197,vo-.487,0x242e36);
        Z.box(.116,.018,.13,x+s*.126,.87,z+.69,0x414951);
      }
      Z.box(.43,.451,.9,0,1.04,z+.36,0x2a3640);
      Z.box(.39,.031,.491,0,1.273,z+.19,stoff);
      Z.beam([.097,1.23,z+.494],[.097,1.413,z+.4],.037,.037,silber);
      Z.softBox(.076,.077,.081,.097,1.417,z+.397,0x111921);
      const dz=vo-.382;
      Z.softBox(B-.23,.322,.426,0,1.409,dz,anthrazit);
      Z.box(B-.31,.021,.022,0,1.459,dz-.213,silber);
      Z.softBox(.503,.159,.248,x,1.589,dz-.077,0x192331);
      Z.box(.403,.126,.024,x,1.572,dz-.212,0x0b121a);
      Z.box(.31,.18,.074,0,1.598,dz-.12,0x10181e);
      Z.box(.263,.136,.01,0,1.601,dz-.161,0x235577);
      for(let j=0;j<4;j++) Z.box(.08+j*.023,.009,.006,-.053,1.635-j*.025,dz-.17,j?0xb5deef:0xf9b04a);
      for(const s of [-1,1]){
        Z.box(.135,.076,.012,x+s*.102,1.574,dz-.23,0x174060);
        Z.box(.084,.014,.006,x+s*.102,1.58,dz-.24,0x83deea);
        for(let i=0;i<4;i++)Z.box(.122,.012,.02,s*.235,1.528-i*.025,dz-.222,0x090f16);
      }
      const ring=new T.TorusGeometry(wheel.r,.023,6,24).toNonIndexed();
      Z.geometry(ring,0x12161a,new T.Matrix4().makeRotationX(wheel.tilt).setPosition(x,wheel.y,wheel.z));
      ring.dispose();
      Z.beam([x,1.31,dz-.165],[x,wheel.y,wheel.z],.082,.082,0x242d36);
      Z.softBox(.151,.109,.075,x,wheel.y,wheel.z,0x12191f);
      Z.box(.343,.031,.027,x,wheel.y,wheel.z,silber);
      Z.beam([x,wheel.y-.01,wheel.z],[x,wheel.y-.164,wheel.z-.102],.039,.018,silber);
      /* Koffer: eigener Topf, damit von weitem der Innenraum der Kabine wegfallen kann */
      const KO = new W.Batch();
      const kl = L - 2.62, km = -1.30, kb = B + .10; KO.fase = .045; KO.box(kb, 2.16, kl, 0, 1.67, km, 0xe2e4e3); KO.fase = .012;
      for (const s of [-1, 1]) { for (const y of [.62, 2.71]) KO.box(.05, .075, kl, s * (kb / 2 + .006), y, km, 0x8d979e); for (const z of [-1, 1]) KO.box(.055, 2.10, .075, s * (kb / 2 + .004), 1.67, km + z * (kl / 2 - .03), 0x8d979e); for (let i = 0; i < 12; i++) KO.box(.012, .05, kl / 12 * .92, s * (kb / 2 + .036), .62, km - kl / 2 + (i + .5) * kl / 12, i % 2 ? 0xd9dcdc : 0xb3352b);
        KO.box(.05, .34, 2.5, s * (B / 2 - .02), .40, -.35, 0x4a5259); KO.box(.34, .05, 1.10, s * (B / 2 - .16), .98 - .02, -vo + 1.4, 0x181c20); A.box(.03, .05, .09, s * (kb / 2 + .03), 1.0, km + kl / 2 - .5, 0xffa53a); }
      const hz = km - kl / 2; for (const s of [-1, 1]) { KO.box(kb / 2 - .06, 2.0, .035, s * (kb / 4 - .005), 1.67, hz - .010, 0xd3d6d6); for (const x of [.22, .62]) { KO.box(.030, 1.92, .035, s * x, 1.67, hz - .045, 0x9aa4ab); for (const y of [.95, 1.35, 2.3]) KO.box(.07, .05, .05, s * x, y, hz - .05, 0x6d777e); } KO.box(.20, .035, .05, s * .52, 1.30, hz - .06, 0x59636a); for (const y of [.95, 1.65, 2.35]) KO.box(.10, .06, .04, s * (kb / 2 - .06), y, hz - .035, 0x7d878e); }
      KO.box(.014, 2.0, .04, 0, 1.67, hz - .012, 0x14181c); KO.box(B - .1, .12, .10, 0, .46, hz + .04, 0x2a3036); for (let i = 0; i < 8; i++) KO.box((B - .14) / 8, .055, .015, -B / 2 + .14 + i * (B - .14) / 8 + .02, .46, hz - .018, i % 2 ? 0xd9dcdc : 0xb3352b); KO.box(.34, .13, .015, 0, .60, hz - .03, 0xc9cfd2);
      const koffer = KO.finish(), zier = verbinde(T, [Z.finish(), koffer]), licht = A.finish();
      if (neu) { const mit = (a, b, c, nur) => { const g = verbinde(T, [a, c]); g.userData.fernForm = nur ? b : verbinde(T, [b, c]); return g; }; lasterForm.set(key, { K: neu.haut, Z: mit(neu.zier, verbinde(T, [neu.zier.userData.fernForm, koffer]), zier, true), G: neu.glas, A: mit(neu.licht, neu.licht.userData.fernForm, licht), kl, km, kb }); }
      else lasterForm.set(key, { K: K.finish(), Z: zier, G: G.finish(), A: licht, kl, km, kb });
    }
    const F = lasterForm.get(key), dazu = (geo, mat, name, sch) => { const m = new T.Mesh(geo, mat); m.name = name; m.castShadow = !!sch; g.add(m); return m; };
    dazu(F.K, W.enamel, 'Body', true); dazu(F.Z, W.materials.trim, 'Trim', true); dazu(F.G, W.materials.windows, 'Windows'); dazu(F.A, W.materials.light, 'DaytimeLED');
    const n = lasterZahl++ % 3; for (const s of [-1, 1]) g.add(tafel(T, 'l' + n, F.kl - .22, 1.86, s * (F.kb / 2 + .012), 1.67, F.km, s * Math.PI / 2, 'Aufdruck'));
    if (!lasterRad) { const R = window.CITY_GROSS312 ? window.CITY_KAROSSE.rad : rad, ra = window.CITY_GROSS312 ? 'van' : 'suv'; lasterRad = R(T, ra, 1); lasterRad.scale(1.3, .46 / .35, .46 / .35); const f = R(T, ra, .3); f.scale(1.3, .46 / .35, .46 / .35); lasterRad.userData.fernForm = f; }
    const wheels = []; for (const z of [vo - 1.2, -vo + 1.4]) for (const s of [-1, 1]) { const steer = new T.Group(), roll = new T.Mesh(lasterRad, W.materials.trim); steer.position.set(s * (B / 2 - .16), .46, z); steer.add(roll); roll.userData.sharedFleetWheel = true; g.add(steer); wheels.push({ steer, roll, front: z > 0 }); }
    g.userData.fahrerSitz = seat;
    g.userData.cockpit = {seat, wheel, floor:.818, name:'Fernverkehr', truck:true};
    return { g, wheels, rad: lasterRad };
  }
  window.CITY_KAROSSE = { bauen, rad, verbinde, sammler, laster, tafel };
})();
