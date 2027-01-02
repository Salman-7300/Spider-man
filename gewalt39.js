/* ======================= Was ein Treffer am Haus anrichtet 3.9 =======================
   Vorher machte jede Kraft am Haus dasselbe: ein Loch am Boden, eine Stufe mehr.
   Jetzt hat jede ihr eigenes Bild, in jeder Höhe:
     faust    Risse im Putz, dann bröckelt er ab
     wucht    Fels und Bodenstoß: große Brocken brechen heraus
     rakete   Krater, Ruß und Feuer
     kern     der große Strahl: glühender Einschnitt und Brand
     blitz    Scheiben bersten, im Haus fällt der Strom aus
     sturm    Scheiben und lose Teile
     speer    enger, tiefer Einstich mit Rissen
     spreng   Sprengpfeil: kleineres Sprengloch
     pfeil    Einschussloch
     auto     nach Gewicht und Tempo
     birne    Abrissbirne
   Je Wandfeld läuft ein Konto: Kleine Treffer sammeln sich, bis die Wand nachgibt.
   Risse, Putzschäden und Ruß legen sich auf die echte Fassade, ein Zeichenaufruf für alle.

   window.CITY_GEWALT39(THREE, o) -> { schlag, marke, raeume, takt, ARTEN }
   o: szene, spar(), stadt (DYNAMIK), bauart(h), rauch(), klirr(q), brand(q, staerke, h), strom(h), klang(art, k, q) */
(function (root) {
  'use strict';
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x;
  /* e Wirkung auf das Wandfeld (1 = Wand bricht), loch Radius oben am Haus, reich Suchweite, riss Größe der Risse,
     putz Anteil abgeplatzter Putz, russ Größe des Rußflecks, glas Zahl der Scheiben, glasR ihr Umkreis, brocken/staub Auswurf */
  const ARTEN = {
    stoss: { e: .55, loch: 1.0, reich: 2.0, riss: 2.2, putz: .8, brocken: 9, staub: 1.2, glas: 0 },
    faust: { e: .13, loch: .8, reich: 1.5, riss: 1.1, putz: .7, brocken: 4, staub: .6, glas: 0 },
    wucht: { e: .85, loch: 1.7, reich: 3.0, riss: 4.2, putz: 1, brocken: 20, gross: 1.5, staub: 2.0, glas: 3, glasR: 5 },
    fels: { e: 1.3, loch: 1.9, reich: 2.6, riss: 3.6, putz: 1, brocken: 24, gross: 1.6, staub: 2.2, glas: 3, glasR: 5 },
    rakete: { e: 1.25, loch: 1.65, reich: 3.2, riss: 3.0, putz: .6, russ: 5.2, brocken: 18, staub: 1.8, glas: 4, glasR: 6, feuer: .75, dunkel: .55 },
    kern: { e: 2.1, loch: 2.7, reich: 3.4, riss: 4.0, putz: .4, russ: 7.5, glut: 3.4, brocken: 26, gross: 1.3, staub: 2.6, glas: 5, glasR: 9, feuer: 1, dunkel: .7 },
    blitz: { e: .22, loch: .7, reich: 3.0, riss: 1.8, putz: .3, russ: 2.6, glut: 1.2, brocken: 5, staub: .7, glas: 6, glasR: 8, strom: true },
    donner: { e: .6, loch: 1.3, reich: 3.6, riss: 3.2, putz: .6, russ: 4.4, glut: 1.6, brocken: 14, staub: 1.4, glas: 8, glasR: 12, strom: true, feuer: .25 },
    emp: { e: 0, loch: 0, reich: 13, glas: 0, strom: true },
    sturm: { e: .10, loch: .7, reich: 5.0, riss: 1.4, putz: .5, brocken: 5, staub: .8, glas: 3, glasR: 9 },
    speer: { e: .34, loch: .6, reich: 1.4, riss: 1.7, putz: .4, loechlein: .55, brocken: 6, staub: .6, glas: 1, glasR: 1.5 },
    spreng: { e: .62, loch: 1.15, reich: 2.6, riss: 2.6, putz: .7, russ: 2.8, brocken: 13, staub: 1.4, glas: 3, glasR: 4.5, dunkel: .4 },
    pfeil: { e: .04, loch: 0, reich: .8, riss: 0, putz: 0, loechlein: .34, brocken: 2, staub: .25, glas: 1, glasR: .6 },
    auto: { e: 1, loch: 1.4, reich: 1.6, riss: 3.2, putz: .9, brocken: 16, gross: 1.2, staub: 1.8, glas: 1, glasR: 3 },
    birne: { e: 1, loch: 1.9, reich: 3.0, riss: 4.4, putz: 1, brocken: 24, gross: 1.7, staub: 2.4, glas: 3, glasR: 5 },
    laser: { e: 0, loch: 0, reich: .8, riss: 0, putz: 0, russ: .75, glut: .9, brocken: 0, staub: 0, glas: 0 },
  };

  function gewalt(T, o) {
    const S = o.stadt, V = (x, y, z) => new T.Vector3(x, y, z), konten = new Map(), scheiben = [], zaehler = { schlaege: 0, loecher: 0, scheiben: 0, marken: 0 }; let zeit = 0, nr = 0;

    /* ================= Risse, Putz, Ruß ================= */
    const SLOTS = 44, ECKEN = 210, N = SLOTS * ECKEN, plaetze = Array.from({ length: SLOTS }, () => ({ h: null, q: V(0, -99, 0), r: 0, glut: 0, art: 0, n: 0 })); let netz = null, kopf = 0, A = null;
    function atlas() {
      const G = 1024, H = G / 2, c = document.createElement('canvas'); c.width = G; c.height = G * 1.5; const k = c.getContext('2d'); let s = 4711; const z = () => (s = (s * 16807) % 2147483647) / 2147483647, w = (a, b) => a + (b - a) * z(); k.lineCap = 'round';
      const ast = (x, y, a, l, b, tiefe) => { let px = x, py = y; const n = Math.max(3, Math.round(l / 13)); for (let i = 0; i < n; i++) { a += w(-.42, .42); const q = l / n * w(.6, 1.35), nx = px + Math.cos(a) * q, ny = py + Math.sin(a) * q, d = b * (1 - i / n * .8); k.strokeStyle = 'rgba(255,250,240,.15)'; k.lineWidth = d + 1.6; k.beginPath(); k.moveTo(px + 1.3, py + 1.5); k.lineTo(nx + 1.3, ny + 1.5); k.stroke(); k.strokeStyle = `rgba(18,14,11,${.95 - i / n * .35})`; k.lineWidth = d; k.beginPath(); k.moveTo(px, py); k.lineTo(nx, ny); k.stroke(); px = nx; py = ny; if (tiefe > 0 && z() < .42) ast(px, py, a + (z() < .5 ? -1 : 1) * w(.5, 1.25), l * w(.22, .5) * (1 - i / n), d * .62, tiefe - 1); } };
      const feld = (i, f) => { k.save(); k.beginPath(); k.rect((i % 2) * H + 3, Math.floor(i / 2) * H + 3, H - 6, H - 6); k.clip(); k.translate((i % 2) * H + H / 2, Math.floor(i / 2) * H + H / 2); f(); k.restore(); }, zack = (r, n, un) => { const P = new Path2D(); for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = r * (1 - un + 2 * un * z()); P[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } P.closePath(); return P; };
      feld(0, () => { const g = k.createRadialGradient(0, 0, 4, 0, 0, 90); g.addColorStop(0, 'rgba(20,16,13,.75)'); g.addColorStop(1, 'rgba(20,16,13,0)'); k.fillStyle = g; k.fillRect(-90, -90, 180, 180); const n = 11; for (let i = 0; i < n; i++) ast(0, 0, i / n * 6.283 + w(-.25, .25), w(120, 235), w(3.5, 7.5), 2); for (const r of [38, 74]) for (let i = 0; i < 9; i++) { const a = w(0, 6.283); k.strokeStyle = 'rgba(22,17,13,.7)'; k.lineWidth = w(1.4, 3); k.beginPath(); k.arc(0, 0, r * w(.85, 1.15), a, a + w(.25, .7)); k.stroke(); } for (let i = 0; i < 9; i++) { k.save(); k.translate(w(-46, 46), w(-46, 46)); const Z = zack(w(7, 17), 7, .3); k.fillStyle = 'rgba(26,20,16,.85)'; k.fill(Z); k.restore(); } });
      /* abgeplatzter Putz: weiß bleibt weiß und bekommt die Farbe des Mauerwerks je Haus */
      feld(1, () => { const Z = zack(188, 34, .17); k.save(); k.shadowColor = 'rgba(0,0,0,.9)'; k.shadowBlur = 16; k.fillStyle = 'rgba(238,232,222,1)'; k.fill(Z); k.restore(); k.save(); k.clip(Z); for (let y = -230, r = 0; y < 230; y += 21, r++) for (let x = -250 + (r % 2) * 24; x < 250; x += 48) { const d = w(.60, 1); k.fillStyle = `rgb(${255 * d | 0},${250 * d | 0},${244 * d | 0})`; k.fillRect(x + 2, y + 2, 44, 17); k.fillStyle = 'rgba(40,34,30,.5)'; k.fillRect(x + 2, y + 16, 44, 3); } for (let i = 0; i < 26; i++) { k.fillStyle = `rgba(30,24,20,${w(.15, .5)})`; k.beginPath(); k.arc(w(-180, 180), w(-180, 180), w(5, 26), 0, 7); k.fill(); } k.restore(); k.strokeStyle = 'rgba(24,20,17,.85)'; k.lineWidth = 6; k.stroke(Z); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + w(-.2, .2); ast(Math.cos(a) * 165, Math.sin(a) * 165, a, w(35, 78), w(2.5, 4.5), 1); } });
      feld(2, () => { for (let i = 0; i < 46; i++) { const a = z() * 6.283, r = w(0, 115), q = w(40, 125), x = Math.cos(a) * r, y = Math.sin(a) * r - 26 * z(), g = k.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(12,10,9,${w(.16, .36)})`); g.addColorStop(1, 'rgba(12,10,9,0)'); k.fillStyle = g; k.fillRect(-H / 2, -H / 2, H, H); } for (let i = 0; i < 60; i++) { const a = z() * 6.283, r = w(60, 150); k.strokeStyle = `rgba(14,11,10,${w(.12, .4)})`; k.lineWidth = w(2, 8); k.beginPath(); k.moveTo(Math.cos(a) * r, Math.sin(a) * r); k.lineTo(Math.cos(a) * (r + w(25, 85)), Math.sin(a) * (r + w(25, 85))); k.stroke(); } const g = k.createRadialGradient(0, 0, H * .30, 0, 0, H * .49); k.globalCompositeOperation = 'destination-out'; g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); k.fillStyle = g; k.fillRect(-H / 2, -H / 2, H, H); });
      feld(3, () => { for (let i = 0; i < 8; i++) ast(0, 0, i / 8 * 6.283 + w(-.3, .3), w(90, 205), w(3, 6), 1); let Z = zack(92, 17, .22); k.fillStyle = 'rgba(214,204,190,.95)'; k.fill(Z); k.strokeStyle = 'rgba(30,24,20,.8)'; k.lineWidth = 5; k.stroke(Z); Z = zack(58, 14, .16); k.fillStyle = 'rgba(9,8,8,1)'; k.fill(Z); });
      /* abgeplatzter Beton: raue Fläche, darin freiliegende Bewehrung */
      feld(4, () => { const Z = zack(184, 38, .20); k.save(); k.shadowColor = 'rgba(0,0,0,.9)'; k.shadowBlur = 14; k.fillStyle = 'rgba(206,202,196,1)'; k.fill(Z); k.restore(); k.save(); k.clip(Z); for (let i = 0; i < 420; i++) { const d = w(.42, 1.05), q = w(3, 17); k.fillStyle = `rgba(${205 * d | 0},${200 * d | 0},${193 * d | 0},.8)`; k.beginPath(); k.ellipse(w(-210, 210), w(-210, 210), q, q * w(.5, 1), w(0, 3), 0, 7); k.fill(); } for (let i = -3; i <= 3; i++) { const x = i * 58 + w(-6, 6); for (const [b, f] of [[11, 'rgba(20,14,11,.7)'], [6, 'rgba(112,64,42,1)']]) { k.strokeStyle = f; k.lineWidth = b; k.beginPath(); k.moveTo(x, -230); k.quadraticCurveTo(x + w(-14, 14), 0, x + w(-9, 9), 230); k.stroke(); if (i % 2 === 0) { k.beginPath(); k.moveTo(-230, x); k.lineTo(230, x + 6); k.stroke(); } } } k.restore(); k.strokeStyle = 'rgba(24,20,17,.8)'; k.lineWidth = 6; k.stroke(Z); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + w(-.2, .2); ast(Math.cos(a) * 160, Math.sin(a) * 160, a, w(35, 80), w(2.5, 4.5), 1); } });
      const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
    }
    function bauen() {
      const g = new T.BufferGeometry(), at = (n, s) => { const a = new T.BufferAttribute(new Float32Array(N * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }; A = { p: at('position', 3), n: at('normal', 3), u: at('uv', 2), c: at('color', 3), z: at('zelle', 3) }; g.setDrawRange(0, N);
      const m = new T.MeshLambertMaterial({ map: atlas(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide }); m.defines = { GLANZ_ROH: '' };
      m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 zelle; varying vec3 vZelle;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv = uv; vZelle = zelle;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vZelle;').replace('#include <map_fragment>', 'if ( vUv.x < 0. || vUv.x > 1. || vUv.y < 0. || vUv.y > 1. ) discard; vec4 texelColor = texture2D( map, vUv * vec2( .49, .3267 ) + vec2( .005, .0033 ) + vZelle.xy ); diffuseColor *= texelColor; if ( diffuseColor.a < .02 ) discard;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float w = max( 0., 1. - length( vUv - .5 ) * 2.6 ); totalEmissiveRadiance += vec3( 2.2, .55, .08 ) * vZelle.z * w * w; diffuseColor.a = max( diffuseColor.a, min( 1., vZelle.z * w * 1.4 ) ); }'); };
      netz = new T.Mesh(g, m); netz.name = 'Risse und Ruß'; netz.frustumCulled = false; netz.renderOrder = 2; netz.raycast = () => {}; netz.receiveShadow = true; netz.matrixAutoUpdate = false; o.szene.add(netz);
    }
    const _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0), _n = V(0, 0, 0), _e = V(0, 0, 0), _s = new T.Sphere(), _f = new T.Color();
    /** Legt eine Spur auf die Fassade: Dreiecke unter dem Fleck werden kopiert und flach von vorn bemalt. art: 0 Risse, 1 Putz, 2 Ruß, 3 Einschuss */
    function marke(h, i, seite, q, r, art, farbe = 0xffffff, glut = 0) {
      if (!(r > .05)) return null; if (!netz) bauen(); const a = seite[0], t = a === 'x' ? 'z' : 'x', n = seite[1] === '1' ? 1 : -1, ta = t === 'x' ? 0 : 2, c = h.koll;
      /* Gleiche Spur an derselben Stelle wächst, statt sich zu stapeln */
      let P = plaetze.find((p) => p.h === h && p.seite === seite && p.art === art && p.q.distanceTo(q) < Math.max(p.r, r) * .42); if (P) { r = Math.min(Math.max(P.r, r) * 1.13, Math.max(P.r, r) + .8, 5.5); q = P.q.clone(); glut = Math.max(glut, P.glut); } else { P = plaetze[kopf]; kopf = (kopf + 1) % SLOTS; }
      const slot = plaetze.indexOf(P), von = slot * ECKEN, kr = slot * 2.4, co = Math.cos(kr), si = Math.sin(kr); let e = 0; _f.set(farbe); const treff = [];
      for (const m of S.haut(h, i)) {
        const g = m.geometry, p = g && g.attributes.position; if (!p || m.visible === false && !m.userData.kiste) continue; const M = m.matrixWorld; m.updateWorldMatrix(true, false); if (!g.boundingSphere) g.computeBoundingSphere(); _s.copy(g.boundingSphere).applyMatrix4(M); if (_s.center.distanceTo(q) > _s.radius + r * 1.5) continue;
        const ix = g.index, zahl = Math.min(ix ? ix.count : p.count, g.drawRange.count === Infinity ? 1e9 : g.drawRange.start + g.drawRange.count); for (let k = g.drawRange.start; k + 2 < zahl; k += 3) {
          _a.fromBufferAttribute(p, ix ? ix.getX(k) : k).applyMatrix4(M); _b.fromBufferAttribute(p, ix ? ix.getX(k + 1) : k + 1).applyMatrix4(M); _c.fromBufferAttribute(p, ix ? ix.getX(k + 2) : k + 2).applyMatrix4(M);
          if (Math.min(_a.y, _b.y, _c.y) > q.y + r || Math.max(_a.y, _b.y, _c.y) < q.y - r || Math.min(_a[t], _b[t], _c[t]) > q[t] + r || Math.max(_a[t], _b[t], _c[t]) < q[t] - r) continue; const d = (_a[a] + _b[a] + _c[a]) / 3 - c[seite]; if (d * n < -1.0 || d * n > 1.6) continue;
          _n.subVectors(_b, _a).cross(_e.subVectors(_c, _a)); const l = _n.length(); if (l < 1e-7) continue; if (Math.abs(_n[a]) / l < .35) continue; if ((art === 1 || art === 4) && S.glasDreieck && S.glasDreieck(m, ix ? ix.getX(k) : k, ix ? ix.getX(k + 1) : k + 1, ix ? ix.getX(k + 2) : k + 2)) continue; const w = Math.hypot((_a.y + _b.y + _c.y) / 3 - q.y, (_a[t] + _b[t] + _c[t]) / 3 - q[t]) - Math.sqrt(l) * .5; treff.push([w, _a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z]);
        }
      }
      if (!treff.length) { P.h = null; for (let k = von * 3; k < (von + ECKEN) * 3; k++) A.p.array[k] = 0; A.p.needsUpdate = true; return null; } if (treff.length > ECKEN / 3) treff.sort((x, y) => x[0] - y[0]);
      const zx = (art % 2) * .5, zy = (2 - Math.floor(art / 2)) / 3; for (let k = 0; k < treff.length && e < ECKEN; k++) for (let j = 0; j < 3; j++, e++) {
        const f = treff[k], x = f[1 + j * 3], y = f[2 + j * 3], z = f[3 + j * 3], w = von + e; A.p.setXYZ(w, x + (a === 'x' ? n * .012 : 0), y, z + (a === 'z' ? n * .012 : 0)); A.n.setXYZ(w, a === 'x' ? n : 0, 0, a === 'z' ? n : 0); const u = (f[1 + j * 3 + ta] - q[t]) / r / 2, v = (y - q.y) / r / 2; art === 1 || art === 2 || art === 4 ? A.u.setXY(w, .5 + u * (slot % 2 ? 1 : -1), .5 + v) : A.u.setXY(w, .5 + u * co - v * si, .5 + u * si + v * co); A.c.setXYZ(w, _f.r, _f.g, _f.b); A.z.setXYZ(w, zx, zy, glut); }
      for (; e < ECKEN; e++) A.p.setXYZ(von + e, 0, 0, 0); for (const k of ['p', 'n', 'u', 'c', 'z']) A[k].needsUpdate = true; Object.assign(P, { h, seite, q: q.clone(), r, art, glut, farbe, n: Math.min(treff.length * 3, ECKEN) }); zaehler.marken++; return P;
    }
    /** Ein Stück Fassade ist weg: Spuren darin verschwinden mit, größere werden am Rand neu aufgelegt. Ohne Kiste das ganze Haus. */
    const neu = [];
    function raeume(h, b) {
      if (!netz) return; let da = false; plaetze.forEach((P, k) => {
        if (P.h !== h) return; if (b) {
          const q = P.q, t = P.seite[0] === 'x' ? 'z' : 'x'; if (q[P.seite[0]] < b[P.seite[0] + '0'] - .6 || q[P.seite[0]] > b[P.seite[0] + '1'] + .6 || q[t] + P.r < b[t + '0'] || q[t] - P.r > b[t + '1'] || q.y + P.r < b.y0 || q.y - P.r > b.y1) return;
          if (P.r > (b[t + '1'] - b[t + '0']) * .5 && neu.length < 12) neu.push({ h, seite: P.seite, q: P.q, r: P.r / 1.13, art: P.art, farbe: P.farbe, glut: P.glut });
        }
        P.h = null; A.p.array.fill(0, k * ECKEN * 3, (k + 1) * ECKEN * 3); da = true;
      }); if (da) A.p.needsUpdate = true;
    }

    /* ================= Treffer ================= */
    /** Trifft eine Kraft ein Haus? q Stelle, art aus ARTEN, staerke 1 = üblich. Liefert null oder { h, loch, konto } */
    function schlag(q, art = 'stoss', staerke = 1, w = {}) {
      const p = ARTEN[art] || ARTEN.stoss; if (!Number.isFinite(q.x + q.y + q.z) || !(staerke > 0)) return null;
      if (art === 'emp') { let n = 0; for (const h of o.haeuser()) if (h.koll && Math.abs(h.x - q.x) < h.w / 2 + p.reich * staerke && Math.abs(h.z - q.z) < h.d / 2 + p.reich * staerke && n++ < 6) o.strom && o.strom(h); return n ? { strom: n } : null; }
      const z = S.suche(q, Math.max(w.reich || 0, p.reich * Math.min(1.3, Math.sqrt(staerke)))); if (!z || z.v || !z.h) return z && z.v ? { h: z.h, stuetze: S.treffer(q, p.e * staerke >= .5 ? 1 : 0) } : null; const h = z.h, seite = z.seite, i = o.haeuser().indexOf(h), c = h.koll; if (!c || q.y > c.h + .5 || (S.liste.get(i) || {}).stufe === 5) return null; zaehler.schlaege++;
      const a = seite[0], t = a === 'x' ? 'z' : 'x', n = seite[1] === '1' ? 1 : -1, ort = V(q.x, klemm(q.y, .4, c.h - .3), q.z); ort[a] = c[seite]; ort[t] = klemm(q[t], c[t + '0'] + .3, c[t + '1'] - .3); const B = o.bauart(h), R = o.rauch && o.rauch(), kraft = klemm(Math.sqrt(staerke), .35, 1.8), weg = { x: a === 'x' ? n : 0, z: a === 'z' ? n : 0 }, vorn = { x: ort.x + weg.x * .25, y: ort.y, z: ort.z + weg.z * .25 };
      /* Konto je Wandfeld */
      const key = i + seite + Math.floor(ort[t] / 3.4) + ',' + Math.floor(ort.y / 3.55); let k = konten.get(key); if (!k) { k = { e: 0, z: zeit }; konten.set(key, k); if (konten.size > 400) konten.delete(konten.keys().next().value); } k.e += p.e * staerke / (B.zaeh || 1); k.z = zeit;
      if (w.ohneLoch) k.e = Math.min(k.e, .94);      // reisst und splittert, bricht aber noch nicht durch
      let loch = 0; const stufen = Math.floor(k.e + 1e-6);
      if (stufen >= 1 && p.loch) { k.e -= stufen; if (ort.y < 7 && !c.boden) { const r = S.treffer(V(ort.x, Math.min(ort.y, 6), ort.z), Math.min(3, stufen)); loch = r ? 2 : 0; } else if (ort.y >= 5) { const r = S.strahl(ort, 1, 0, p.loch * Math.min(1.5, Math.sqrt(stufen) * (.86 + .14 * kraft))); loch = r ? 1 : 0; } if (loch) zaehler.loecher++; }
      /* Spuren rund um den Einschlag. Nach einem Loch größer, damit sie über den Rand hinausgehen. */
      const g = loch ? 1.35 : .55 + .6 * Math.min(1, k.e + .25);
      const marke_ = loch ? (h, i, seite, q, r, art, farbe, glut) => { if (neu.length < 14) neu.push({ h, seite, q, r, art, farbe, glut }); } : marke;
      if (!w.ohneSpur) {
        if (p.riss) marke_(h, i, seite, ort, p.riss * g * kraft, 0); if (p.putz && (loch || k.e > .30 || p.e >= .5)) marke_(h, i, seite, V(ort.x, ort.y, ort.z), p.riss * (.30 + .28 * p.putz) * g * kraft, B.ziegel > .2 ? 1 : 4, B.farben[0]);
        if (p.russ) marke_(h, i, seite, V(ort.x, ort.y + p.russ * .10, ort.z), p.russ * (.55 + .4 * kraft) * .6, 2, 0xffffff, p.glut || 0); if (p.loechlein && !loch) marke_(h, i, seite, ort, p.loechlein * kraft, 3);
      }
      /* Auswurf: Brocken in Hausfarben fliegen von der Wand weg */
      if (R && p.brocken) { const v = (3 + 5 * kraft) * (loch ? 1.25 : .7); R.brocken(vorn, { x: weg.x * v, y: 1.6 + 1.4 * kraft, z: weg.z * v }, { n: p.brocken * (loch ? 1 : .45) * kraft, groesse: (p.gross || .8) * (loch ? .46 : .24) * kraft, farben: B.farben, platten: .22, ziegel: B.ziegel, dauer: 42 });
        R.staub(vorn, { n: 3 + 5 * p.staub * (loch ? 1 : .5), groesse: p.staub * (loch ? 1.15 : .6) * kraft, dauer: loch ? 3.6 : 1.7, dichte: .5, v: { x: weg.x * 3 * kraft, y: .5, z: weg.z * 3 * kraft }, hoch: .7, ziegel: B.ziegel, russ: p.dunkel || 0, feuer: p.dunkel ? .5 : 0 }); if (ort.y > 4) R.rieseln({ x: vorn.x, y: ort.y - .6, z: vorn.z }, loch ? 7 : 3, { ziegel: B.ziegel, breit: 1.1, quer: { x: a === 'z' ? 1 : .15, z: a === 'x' ? 1 : .15 } }); if (loch && /buero|amt/.test(o.nutzung ? o.nutzung(h, i) : '')) R.papier(vorn, 16, { streu: 1.2, tempo: 5 }); }
      if (p.glas) bersten(h, seite, ort, p.glas * (o.spar() ? .5 : 1) * kraft, (p.glasR || 3) * kraft); if (p.strom && o.strom) o.strom(h); if (p.feuer && loch && o.brand && ((nr++ * .618) % 1) < p.feuer) o.brand(V(ort.x - weg.x * 1.1, ort.y - (loch === 1 ? p.loch * .55 : .4), ort.z - weg.z * 1.1), art === 'kern' ? 1 : .8, h);
      if (o.klang) o.klang(loch ? 'bruch' : 'riss', klemm(p.e * staerke, .1, 1.5), ort); return { h, i, seite, loch, konto: k.e, ort };
    }
    /** Scheiben im Umkreis bersten nacheinander, eine je Bild. */
    function bersten(h, seite, q, n, r) {
      for (const e of S.scheiben39(h, seite, q, r, Math.ceil(n))) if (scheiben.length < 40) scheiben.push({ q: e.q, h, seite, t: .04 + e.weg * .035 });
    }
    let kuehl = 0;
    function takt(dt) {
      zeit += dt; for (let j = scheiben.length - 1; j >= 0; j--) scheiben[j].t -= dt; const j = scheiben.findIndex((s) => s.t <= 0); if (j >= 0) { const s = scheiben.splice(j, 1)[0], i = o.haeuser().indexOf(s.h); if ((S.liste.get(i) || {}).stufe !== 5) { const f = S.strahl(s.q, 1, 0, 0, true); if (f && f.stufe) { zaehler.scheiben++; const R = o.rauch && o.rauch(), a = s.seite[0], n = s.seite[1] === '1' ? 1 : -1; if (R) R.brocken({ x: s.q.x, y: s.q.y, z: s.q.z }, { x: a === 'x' ? n * 4 : 0, y: .5, z: a === 'z' ? n * 4 : 0 }, { n: 5, groesse: .16, farben: [0xbfe3ee, 0x9cc9d8, 0xe4f4f8], platten: 1, dauer: 16 }); } } }
      if ((kuehl -= dt) <= 0) { kuehl = .05; let da = false; plaetze.forEach((P, k) => { if (!(P.glut > 0) || !P.h) return; P.glut = Math.max(0, P.glut - .05 * (.35 + P.glut * .35)); for (let e = k * ECKEN; e < k * ECKEN + P.n; e++) A.z.setZ(e, P.glut); da = true; }); if (da) A.z.needsUpdate = true; if (neu.length) { const P = neu.shift(), i = o.haeuser().indexOf(P.h); if ((S.liste.get(i) || {}).stufe !== 5) marke(P.h, i, P.seite, P.q, P.r, P.art, P.farbe === undefined ? 0xffffff : P.farbe, P.glut || 0); } }
    }
    /** Beim Laden anlegen: Rissbild malen, Netz erzeugen. */
    function bereit() { if (!netz) bauen(); return netz.material.map; }
    return { bereit, schlag, marke, raeume, bersten, takt, ARTEN, zaehler, plaetze, konten, scheiben, laeuft: () => scheiben.length > 0 || neu.length > 0 || plaetze.some((p) => p.glut > 0) };
  }
  gewalt.ARTEN = ARTEN; root.CITY_GEWALT39 = gewalt; if (typeof module !== 'undefined' && module.exports) module.exports = gewalt;
})(typeof window === 'undefined' ? globalThis : window);
