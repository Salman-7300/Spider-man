/* ======================= Ladenfronten 3.12 =======================
   Bis 3.11 war ein Laden ein flaches Bild an der Hauswand (oder nur ein
   Schild). Jetzt steht dort eine gebaute Front: Sockel mit Kassetten,
   Pfeiler, Sprossen, Tuer mit Griff, Schildkasten mit Gesims, Markise oder
   Schildleuchten, ein Leuchtschild im Fenster. Hinter dem Glas liegt der
   passende Raum (raeume1.ktx2, siehe innenraumPatch in city-visuals.js):
   Pizzeria, Plattenladen, Werkstatt ...
   window.CITY_LADEN312(THREE, { look, still }) -> { setze(o), baue(gruppe), liste }, .masse(o), .liste (alle Fronten)
   o: { x, y, z, nx, nz, ww, hh, laden, v }   Mitte der Front am Gehweg, v = 1: zweiter Name und zweite Farbe */
(function () {
  'use strict';
  /* Reihenfolge wie im Raum-Atlas. f Holz/Metall, s Saum, m Markise [Farbe, Farbe], n Leuchtschild, t Tuer (-1 links, 0 Mitte, 1 rechts) */
  const ART = [
    { f: 0x143f31, s: 0xb5954f, m: [0x1a5a44, 0xefe7d0], n: 0, t: 1, ton: 0xffc98a },
    { f: 0x6e1c15, s: 0xd9a24a, m: [0xa8271c, 0xf1e6cf], n: 2, t: -1, ton: 0xff9a58 },
    { f: 0x1b1730, s: 0x7a5acc, m: null, n: 3, t: 0, ton: 0xc89aff },
    { f: 0x1d4a38, s: 0x8fb36a, m: [0x2c7350, 0xf3f0e2], n: 0, t: 1, ton: 0xe8ffdc },
    { f: 0x2e1b13, s: 0xb07a42, m: [0x4a2a1c, 0x4a2a1c], n: 4, t: -1, ton: 0xffc890 },
    { f: 0x8f9aa0, s: 0xd8dee0, m: null, n: 5, t: 0, ton: 0xbff0ff },
    { f: 0x17151f, s: 0xd98a2e, m: null, n: 6, t: -1, ton: 0xffb070 },
    { f: 0x44161c, s: 0xc79a4a, m: [0x5c1d25, 0x5c1d25], n: 0, t: 0, ton: 0xffcf96 },
    { f: 0xe2ddd0, s: 0xcf8796, m: [0xe7a6b2, 0xf7f1e6], n: 0, t: 1, ton: 0xffe2d8 },
    { f: 0x1d2225, s: 0xb0382e, m: null, n: 0, t: -1, ton: 0xffdcb0 },
    { f: 0x23272a, s: 0xcfc7b6, m: null, n: 7, t: 0, ton: 0xfff0e0 },
    { f: 0x16222a, s: 0x49b6cc, m: null, n: 1, t: 0, ton: 0x9fe8ff },
  ];
  /* Zweite Haelfte der Laeden (3.14): andere Namen, andere Farben, derselbe Raum dahinter. Bis 3.13 hiess jede Pizzeria der Stadt gleich. */
  const ART2 = [
    { f: 0x1c3350, s: 0xc9a35a, m: [0x24507c, 0xf1ead8] }, { f: 0x31402a, s: 0xd9b26a, m: [0x4a6a38, 0xf1e6cf] }, { f: 0x0f2436, s: 0x4aa0c9, m: null },
    { f: 0x7a3f18, s: 0xf0c070, m: [0xc8702a, 0xf6eeda] }, { f: 0x23453f, s: 0xd8b98a, m: [0x2c5a52, 0xe9dfc8] }, { f: 0x8a2f2a, s: 0xe8dcc0, m: null },
    { f: 0x2a1b2e, s: 0xe85a8a, m: null }, { f: 0x23382c, s: 0xc79a4a, m: [0x2b4a38, 0x2b4a38] }, { f: 0x5a6a58, s: 0xf1e6d0, m: [0x8aa386, 0xf7f1e6] },
    { f: 0x5a1e1c, s: 0xe8d9b8, m: null }, { f: 0xb9ab95, s: 0x3a3530, m: null }, { f: 0x2b2f36, s: 0xffb03a, m: null },
  ];
  const art = (q) => (q.v ? { ...ART[q.laden], ...ART2[q.laden] } : ART[q.laden]);
  /* Wechselt je Sorte ab: Filialen derselben Sorte heissen verschieden */
  const zaehler = new Array(ART.length).fill(0);
  /* Masse einer Front, auch fuer den echten Laden dahinter (laden313.js). Laengen von der Mitte aus, Hoehen ueber dem Gehweg.
     felder: Schaufenster zwischen den Sprossen, tuer: die Scheibe der Tuer, ober: Oberlichter */
  function masse(q) {
    const W = q.ww, H = q.hh, A = ART[q.laden], a = -W / 2, b = W / 2, P = .24, ys = .46, schild = Math.min(.66, H * .19), yG = H - schild - .10, g0 = a + P, g1 = b - P;
    const tb = 1.02, tm = A.t === 0 ? 0 : A.t * ((g1 - g0) / 2 - tb / 2 - .10) + (g0 + g1) / 2, t0 = tm - tb / 2, t1 = tm + tb / 2, th = Math.min(2.32, yG - .28), k = th + .02, felder = [], ober = [];
    for (const [l0, l1] of [[g0, t0 - .05], [t1 + .05, g1]]) {
      const w = l1 - l0; if (w < .12) continue; const n = Math.max(1, Math.round(w / 1.65));
      for (let i = 0; i < n; i++) { const c0 = l0 + i * w / n, c1 = l0 + (i + 1) * w / n; felder.push([c0, c1, ys + .045, k]); ober.push([c0, c1, k + .055, yG]); }
    }
    ober.push([t0, t1, k + .07, yG]);
    return { W, H, a, b, P, ys, schild, yG, g0, g1, t0, t1, th, k, felder, tuer: [t0 + .09, t1 - .09, .40, th - .10], ober, seed: (Math.abs(Math.round(q.x * 7 + q.z * 13)) + q.laden * 31) % 997 };
  }
  window.CITY_LADEN312 = function (T, o) {
    const felder = new Map(); let zahl = 0;
    const weiss = [1040 / 2048, 1 - 960 / 2048];
    /* Ein Stapel je Hundert-Meter-Feld: was nicht im Bild ist, kostet nichts */
    const stapel = (x, z) => { const k = Math.floor(x / 100) + ',' + Math.floor(z / 100); if (!felder.has(k)) felder.set(k, { p: [], n: [], c: [], u: [], lo: [], ma: [], ra: [], li: [] }); return felder.get(k); };
    const fa = new T.Color();
    const liste = [];
    function setze(q) {
      if (q.v === undefined) q.v = zaehler[q.laden]++ % 2; liste.push(q); const S = stapel(q.x, q.z), A = art(q), W = q.ww, H = q.hh, rx = q.nz, rz = -q.nx; zahl++;
      /* l nach rechts (von aussen gesehen), y ueber dem Gehweg, d vor der Wand */
      const ort = (l, y, d) => [q.x + rx * l + q.nx * d, q.y + y, q.z + rz * l + q.nz * d];
      function viereck(E, n, farbe, uv, glut, raum) {
        fa.setHex(farbe); const N = [rx * n[0] + q.nx * n[2], n[1], rz * n[0] + q.nz * n[2]], g = glut || [0, 0, 0];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          const e = E[i]; S.p.push(...ort(e[0], e[1], e[2])); S.n.push(...N); S.c.push(fa.r, fa.g, fa.b); if (uv) S.u.push(uv[i][0], uv[i][1]); else S.u.push(...weiss);
          if (raum) { S.lo.push(e[0] - raum.l0, e[1] - raum.y0); S.ma.push(...raum.ma); S.ra.push(...raum.ra); S.li.push(1, .95, .88); } else { S.lo.push(0, 0); S.ma.push(0, 0, 0, 0); S.ra.push(0, 0, 0, 0); S.li.push(...g); }
        }
      }
      /* Kasten an der Wand; seiten: v vorn, l links, r rechts, o oben, u unten */
      function kasten(l0, l1, y0, y1, d0, d1, farbe, seiten = 'vlrou') {
        if (seiten.includes('v')) viereck([[l0, y0, d1], [l1, y0, d1], [l1, y1, d1], [l0, y1, d1]], [0, 0, 1], farbe);
        if (seiten.includes('l')) viereck([[l0, y0, d0], [l0, y0, d1], [l0, y1, d1], [l0, y1, d0]], [-1, 0, 0], farbe);
        if (seiten.includes('r')) viereck([[l1, y0, d1], [l1, y0, d0], [l1, y1, d0], [l1, y1, d1]], [1, 0, 0], farbe);
        if (seiten.includes('o')) viereck([[l0, y1, d1], [l1, y1, d1], [l1, y1, d0], [l0, y1, d0]], [0, 1, 0], farbe);
        if (seiten.includes('u')) viereck([[l0, y0, d0], [l1, y0, d0], [l1, y0, d1], [l0, y0, d1]], [0, -1, 0], farbe);
      }
      const heller = (h, k) => { fa.setHex(h); fa.r = Math.min(1, fa.r * k + .012); fa.g = Math.min(1, fa.g * k + .012); fa.b = Math.min(1, fa.b * k + .012); return fa.getHex(); };
      const { a, b, P, ys, schild, yG, g0, g1, seed, t0, t1, th, k } = masse(q), f = A.f, f2 = heller(f, 1.35), f0 = heller(f, .62);
      /* Glas mit Raum: eine Flaeche ueber die ganze Breite */
      viereck([[g0, .10, .035], [g1, .10, .035], [g1, yG, .035], [g0, yG, .035]], [0, 0, 1], 0xffffff, null, null, { l0: g0, y0: .10, ma: [g1 - g0, yG - .10, 6, seed], ra: [-.10, 3.1, 10 + q.laden, 1] });
      /* Schwelle, Pfeiler mit Kassette, Kaempfer */
      kasten(a, b, 0, .12, .0, .13, 0x4a4844, 'vlro');
      for (const [l0, l1] of [[a, g0], [g1, b]]) { kasten(l0, l1, .12, H - .08, .0, .15, f, 'vlr'); kasten(l0 + .045, l1 - .045, .62, yG - .22, .15, .162, f2, 'vlrou'); kasten(l0 - .015, l1 + .015, .12, .34, .0, .175, f0, 'vlro'); kasten(l0 - .02, l1 + .02, yG - .12, yG - .03, .0, .185, A.s, 'vlrou'); }
      /* Tuer */
      /* Schaufenster: Sockel, Sprossen, Oberlicht */
      for (const [l0, l1] of [[g0, t0 - .05], [t1 + .05, g1]]) {
        const w = l1 - l0; if (w < .12) continue; const n = Math.max(1, Math.round(w / 1.65));
        kasten(l0, l1, .12, ys, .0, .11, f, 'vo'); kasten(l0, l1, ys, ys + .045, .0, .15, f2, 'vou');
        for (let i = 0; i < n; i++) { const c0 = l0 + i * w / n, c1 = l0 + (i + 1) * w / n; if (c1 - c0 > .4) { kasten(c0 + .09, c1 - .09, .18, ys - .06, .11, .122, f2, 'vlrou'); } if (i) kasten(c0 - .03, c0 + .03, ys + .045, yG, .035, .095, f, 'vlr'); }
        kasten(l0, l1, k, k + .055, .035, .09, f, 'vou');
      }
      for (const [l0, l1] of [[t0 - .05, t0], [t1, t1 + .05]]) kasten(l0, l1, .12, yG, .03, .115, f, 'vlr');
      kasten(t0, t1, k, k + .07, .035, .115, f, 'vou');
      kasten(t0, t0 + .09, .14, th, .035, .075, f0, 'vlr'); kasten(t1 - .09, t1, .14, th, .035, .075, f0, 'vlr'); kasten(t0 + .09, t1 - .09, .14, .40, .035, .072, f0, 'vo'); kasten(t0 + .09, t1 - .09, th - .10, th, .035, .075, f0, 'vu');
      const gl = A.t > 0 ? t0 + .15 : t1 - .19; kasten(gl, gl + .035, .92, 1.42, .10, .135, 0xc9a25a, 'vlrou'); kasten(gl, gl + .035, .96, 1.0, .07, .10, 0xc9a25a, 'lrou'); kasten(gl, gl + .035, 1.34, 1.38, .07, .10, 0xc9a25a, 'lrou');
      /* Schildkasten mit Gesims */
      const s0 = yG, s1 = yG + schild; kasten(a, b, s0, s1, .0, .19, f, 'lru'); kasten(a - .04, b + .04, s1, s1 + .10, .0, .26, f2, 'vlrou'); kasten(a - .02, b + .02, s0 - .035, s0 + .02, .0, .205, A.s, 'vlrou');
      const r = Math.floor(q.laden / 2) + (q.v ? 8 : 0), c = q.laden % 2, lang = Math.min(W, schild * 8 * 1.06), sh = Math.min(s1 - s0 - .02, lang / 8.1), sm = (s0 + .02 + s1) / 2, u0 = (c * 1024 + 3) / 2048, u1 = (c * 1024 + 1021) / 2048, v1 = 1 - (r * 128 + 3) / 2048, v0 = 1 - (r * 128 + 125) / 2048, gr = [(c * 1024 + 20) / 2048, 1 - (r * 128 + 64) / 2048];
      if (s1 - s0 - .02 - sh > .01) for (const [y0, y1] of [[s0 + .02, sm - sh / 2], [sm + sh / 2, s1]]) viereck([[-lang / 2, y0, .19], [lang / 2, y0, .19], [lang / 2, y1, .19], [-lang / 2, y1, .19]], [0, 0, 1], 0xffffff, [gr, gr, gr, gr], [.25, .24, .22]);
      viereck([[-lang / 2, sm - sh / 2, .19], [lang / 2, sm - sh / 2, .19], [lang / 2, sm + sh / 2, .19], [-lang / 2, sm + sh / 2, .19]], [0, 0, 1], 0xffffff, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], A.m ? [.34, .32, .29] : [.56, .52, .46]);
      if (W - lang > .02) for (const s of [-1, 1]) viereck([[s < 0 ? a : lang / 2, s0 + .02, .19], [s < 0 ? -lang / 2 : b, s0 + .02, .19], [s < 0 ? -lang / 2 : b, s1, .19], [s < 0 ? a : lang / 2, s1, .19]], [0, 0, 1], 0xffffff, [gr, gr, gr, gr], [.25, .24, .22]);
      if (A.m) {
        /* Markise: schraeger Stoff in Bahnen, vorn ein Volant, zwei Arme */
        const y1 = s0 - .05, d1 = .80, y0 = y1 - .46, n = Math.max(7, Math.round(W / .46)) | 1, w = (W - .10) / n, lg = Math.hypot(d1 - .2, y1 - y0), ny = (d1 - .2) / lg, nd = (y1 - y0) / lg;
        for (let i = 0; i < n; i++) {
          const l0 = a + .05 + i * w, l1 = l0 + w, m = A.m[i % 2];
          viereck([[l0, y0, d1], [l1, y0, d1], [l1, y1, .2], [l0, y1, .2]], [0, ny, nd], m); viereck([[l1, y0, d1], [l0, y0, d1], [l0, y1, .2], [l1, y1, .2]], [0, -ny, -nd], heller(m, .55));
          viereck([[l0, y0 - .17, d1], [l1, y0 - .17, d1], [l1, y0, d1], [l0, y0, d1]], [0, 0, 1], m); viereck([[l1, y0 - .17, d1 - .004], [l0, y0 - .17, d1 - .004], [l0, y0, d1 - .004], [l1, y0, d1 - .004]], [0, 0, -1], heller(m, .55));
        }
        for (const s of [-1, 1]) { const l = s * (W / 2 - .05), m = A.m[0]; const E = [[l, y0, d1], [l, y1, .2], [l, y0, .2]]; for (const t of s > 0 ? [[E[0], E[2], E[1]]] : [[E[2], E[0], E[1]]]) viereck([t[0], t[1], t[2], t[2]], [s, 0, 0], m); kasten(l - s * .06 - .014, l - s * .06 + .014, y0 - .03, y0, .15, d1, 0x24282b, 'lrou'); }
      } else {
        /* Schildleuchten: Schwanenhals ueber dem Schild */
        const n = Math.max(2, Math.round(W / 2.3)), y = s1 + .10;
        for (let i = 0; i < n; i++) { const l = a + (i + .5) * W / n; kasten(l - .014, l + .014, y, y + .20, .06, .088, 0x1d2022, 'vlr'); kasten(l - .014, l + .014, y + .18, y + .208, .06, .46, 0x1d2022, 'vlrou'); kasten(l - .10, l + .10, y + .05, y + .17, .36, .54, heller(f, 1.1), 'vlro'); viereck([[l - .085, y + .05, .375], [l + .085, y + .05, .375], [l + .085, y + .05, .525], [l - .085, y + .05, .525]], [0, -1, 0], 0xfff1d0, null, [3.0, 2.5, 1.8]); }
      }
      /* Leuchtschild im groesseren Fenster */
      const li = t0 - g0, re = g1 - t1, m = li > re ? (g0 + t0) / 2 : (t1 + g1) / 2, nb = Math.min(.92, Math.max(li, re) * .5), nh = nb / 2, ny0 = Math.min(1.72, th - nh - .05), nu = (A.n * 256 + 4) / 2048, nu1 = (A.n * 256 + 252) / 2048;
      if (nb > .4) viereck([[m - nb / 2, ny0, .05], [m + nb / 2, ny0, .05], [m + nb / 2, ny0 + nh, .05], [m - nb / 2, ny0 + nh, .05]], [0, 0, 1], 0xffffff, [[nu, 1 - 892 / 2048], [nu1, 1 - 892 / 2048], [nu1, 1 - 772 / 2048], [nu, 1 - 772 / 2048]], [1.15, 1.15, 1.15]);
    }
    function baue(gruppe) {
      let mat = window.CITY_LADEN312.stoff;
      if (!mat) {
        const karte = new T.TextureLoader().load('assets/laeden314.webp?v=31400'); karte.anisotropy = 4; karte.minFilter = T.LinearMipmapLinearFilter;
        mat = window.CITY_LADEN312.stoff = new T.MeshPhongMaterial({ map: karte, vertexColors: true, shininess: 34, specular: 0x2a2a2a }); mat.name = 'Ladenfront';
        o.look.innenraumPatch(mat, 'laden312', { flaeche: '    irEmit = diffuseColor.rgb * vIrLicht * ( 0.10 + 0.78 * uIrNacht );' });
      }
      const wurzel = new T.Group(); wurzel.name = 'Laeden312';
      for (const S of felder.values()) {
        const g = new T.BufferGeometry(); for (const [n, a, z] of [['position', S.p, 3], ['normal', S.n, 3], ['color', S.c, 3], ['uv', S.u, 2], ['aIrLokal', S.lo, 2], ['aIrMass', S.ma, 4], ['aIrRaum', S.ra, 4], ['aIrLicht', S.li, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, z));
        g.computeBoundingBox(); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.name = 'Ladenfront'; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; wurzel.add(m);
      }
      gruppe.add(wurzel); return { wurzel, zahl };
    }
    return { setze, baue, ART, liste };
  };
  window.CITY_LADEN312.masse = masse; window.CITY_LADEN312.ART = ART; window.CITY_LADEN312.art = art; window.CITY_LADEN312.treppen = [];
})();
