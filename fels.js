/* ======================= Fels =======================
   Der Stein, aus dem BASALTs Kraefte bestehen. Drei Dinge:

   1. Pfeiler: gewachsene Basaltsaeulen in dichten Buendeln. Vorher war jede
      Saeule ein glatter Kasten mit aufgemalten Strichen. Jetzt hat sie
      Kanten, Quer-Absaetze, eine echte Oberflaeche (Farbe und Relief) und
      Glut, die aus den Rissen laeuft und erkaltet.
   2. Brocken: echte Steinstuecke mit Gewicht. Sie platzen weg, wenn ein
      Pfeiler durch den Boden bricht, und eine Saeule zerfaellt am Ende in
      Stuecke, statt wieder im Boden zu verschwinden.
   3. Sammeln: Steine loesen sich aus dem Boden, kreisen und wachsen an einer
      Stelle zusammen - in der Hand, ueber dem Kopf oder am ganzen Koerper.

   window.CITY_FELS(THREE, o) -> { pfeiler, brocken, sammle, risse, stoff, stueck, takt } */
(function () {
  'use strict';
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

  /* ---- Oberflaeche: ein Hoehenfeld, daraus Farbe, Relief und Glutrisse ---- */
  function bilder(T) {
    if (typeof document === 'undefined' || !document.createElement) return {};
    const N = 512, C = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, a = C(), b = C(), e = C(), xa = a.getContext && a.getContext('2d'); if (!xa || !xa.createImageData) return {};
    const xb = b.getContext('2d'), xe = e.getContext('2d'), z = rnd(4711), H = new Float32Array(N * N);
    /* Rauschen, nahtlos kachelnd */
    for (const [r, st] of [[8, .16], [16, .24], [32, .24], [64, .12], [128, .09]]) { const g = new Float32Array(r * r); for (let i = 0; i < r * r; i++) g[i] = z(); const f = r / N; for (let y = 0; y < N; y++) { const v = y * f, j = v | 0, w = v - j, w2 = w * w * (3 - 2 * w), j0 = j % r * r, j1 = (j + 1) % r * r; for (let x = 0; x < N; x++) { const u = x * f, i = u | 0, q = u - i, q2 = q * q * (3 - 2 * q), i0 = i % r, i1 = (i + 1) % r; H[y * N + x] += st * ((g[j0 + i0] * (1 - q2) + g[j0 + i1] * q2) * (1 - w2) + (g[j1 + i0] * (1 - q2) + g[j1 + i1] * q2) * w2); } } }
    /* Querbaender: so kuehlt eine Basaltsaeule Schicht um Schicht aus */
    for (let y = 0; y < N; y++) { const s = .026 * Math.sin(y / N * Math.PI * 2 * 11) + .02 * Math.sin(y / N * Math.PI * 2 * 27 + 1.3); for (let x = 0; x < N; x++) H[y * N + x] += s; }
    /* Blasen und Risse */
    const tupf = (x, y, r, t) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r; if (d < 1) H[((y + j + N) % N) * N + (x + i + N) % N] -= t * (1 - d * d); } };
    for (let i = 0; i < 520; i++) tupf(z() * N | 0, z() * N | 0, 1 + z() * 3 | 0, .10 + .14 * z());
    xe.fillStyle = '#000'; xe.fillRect(0, 0, N, N); xe.lineCap = 'round';
    for (let i = 0; i < 26; i++) { let x = z() * N, y = z() * N, w = z() * 6.28; const n = 14 + z() * 30 | 0, heiss = i % 3 === 0, P = [[x, y]]; for (let k = 0; k < n; k++) { w += (z() - .5) * 1.1; x += Math.cos(w) * 7; y += Math.sin(w) * 7; P.push([x, y]); tupf((x + N * 4 | 0) % N, (y + N * 4 | 0) % N, 2, .42); } if (heiss) for (const [br, f] of [[9, 'rgba(255,70,8,.20)'], [4.5, 'rgba(255,110,24,.55)'], [1.8, 'rgba(255,214,140,1)']]) { xe.strokeStyle = f; xe.lineWidth = br; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { xe.beginPath(); P.forEach(([u, v], k) => k ? xe.lineTo(u + dx, v + dy) : xe.moveTo(u + dx, v + dy)); xe.stroke(); } } }
    const da = xa.createImageData(N, N), db = xb.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, k = i * 4, h = H[i], l = klemm(.46 + (h - .46) * 1.35, .10, 1), fl = klemm((h - .55) * 2.2, 0, 1); da.data[k] = 255 * (l * .80 + fl * .10); da.data[k + 1] = 255 * (l * .81 + fl * .085); da.data[k + 2] = 255 * (l * .85 + fl * .05); da.data[k + 3] = 255;
      const nx = (H[y * N + (x + N - 1) % N] - H[y * N + (x + 1) % N]) * 5.5, ny = (H[((y + N - 1) % N) * N + x] - H[((y + 1) % N) * N + x]) * 5.5, q = 1 / Math.hypot(nx, ny, 1); db.data[k] = 127.5 + 127.5 * nx * q; db.data[k + 1] = 127.5 - 127.5 * ny * q; db.data[k + 2] = 127.5 + 127.5 * q; db.data[k + 3] = 255;
    }
    xa.putImageData(da, 0, 0); xb.putImageData(db, 0, 0); const tx = (c, s) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (s) t.encoding = T.sRGBEncoding; return t; };
    return { map: tx(a, true), normalMap: tx(b), emissiveMap: tx(e, true) };
  }
  /* Risse im Boden, die vor einem Pfeiler aufgluehen */
  function rissBild(T) {
    if (typeof document === 'undefined' || !document.createElement) return null; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext && c.getContext('2d'); if (!x || !x.createRadialGradient) return null; const z = rnd(97); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.lineCap = 'round';
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 120); g.addColorStop(0, 'rgba(255,120,30,.75)'); g.addColorStop(.35, 'rgba(255,80,12,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 13; i++) { let w = i / 13 * 6.28 + z() * .3, u = 128, v = 128; const P = [[u, v]], n = 6 + z() * 7 | 0; for (let k = 0; k < n; k++) { w += (z() - .5) * .9; u += Math.cos(w) * 10; v += Math.sin(w) * 10; P.push([u, v]); } for (const [br, f] of [[8, 'rgba(255,70,10,.25)'], [3.4, 'rgba(255,140,40,.8)'], [1.3, 'rgba(255,236,190,1)']]) for (let k = 1; k < P.length; k++) { x.strokeStyle = f; x.lineWidth = br * (1 - k / P.length * .8); x.beginPath(); x.moveTo(P[k - 1][0], P[k - 1][1]); x.lineTo(P[k][0], P[k][1]); x.stroke(); } }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }

  /* ---- Formen ---- */
  function flach(T, g, farbe) { const P = g.attributes.position, f = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const k = farbe(P.getX(i), P.getY(i), P.getZ(i)); f[i * 3] = f[i * 3 + 1] = f[i * 3 + 2] = k; } g.setAttribute('color', new T.BufferAttribute(f, 3)); const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; }
  /* Saeule: sechs ungleiche Kanten, Quer-Absaetze, gebrochene Oberkante. Fuss bei 0, Kopf bei 1. */
  function saeulenForm(T, saat) {
    const z = rnd(saat), ecke = [], RI = [[0, 1.10], [.16, 1.04], [.17, 1.0], [.37, 1.01], [.38, .965], [.60, .985], [.61, .945], [.82, .965], [.83, .93], [.955, .945], [1, .80]], p = [], ix = [], uv = []; for (let i = 0; i < 6; i++) ecke.push([i / 6 * 6.2832 + (z() - .5) * .26, .5 * (.90 + z() * .2)]);
    const ver = RI.map(() => [(z() - .5) * .035, (z() - .5) * .035]); RI.forEach(([y, r], j) => { for (let i = 0; i <= 6; i++) { const [w, R] = ecke[i % 6]; p.push(Math.cos(w) * R * r + ver[j][0], y + (j === RI.length - 1 ? (z() - .5) * .03 : 0), Math.sin(w) * R * r + ver[j][1]); uv.push(i / 6, y); } });
    for (let j = 0; j < RI.length - 1; j++) for (let i = 0; i < 6; i++) { const a = j * 7 + i; ix.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); }
    const m = p.length / 3, o = (RI.length - 1) * 7; p.push(ver[RI.length - 1][0], 1.012, ver[RI.length - 1][1]); uv.push(.5, 1); for (let i = 0; i < 6; i++) ix.push(o + i, m, o + i + 1);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return flach(T, g, (x, y) => .52 + .55 * glatt(0, .35, y) + (y > .95 ? .30 : 0));
  }
  function brockenForm(T, saat, eckig) { const z = rnd(saat), g = eckig ? new T.CylinderGeometry(.52, .58, 1.05, 6, 1) : new T.IcosahedronGeometry(.6, 1), P = g.attributes.position, m = new Map(); for (let i = 0; i < P.count; i++) { const s = P.getX(i).toFixed(2) + '|' + P.getY(i).toFixed(2) + '|' + P.getZ(i).toFixed(2); let k = m.get(s); if (k === undefined) { k = .76 + z() * .44; m.set(s, k); } P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * (eckig ? 1 : .85), P.getZ(i) * k); } return flach(T, g, (x, y) => .82 + .22 * y); }

  window.CITY_FELS = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), zu = () => Math.random() * 2 - 1, g = o.gruppe, F = { zaehler: { pfeiler: 0, brocken: 0 } };
    const tex = bilder(T), uGlut = { value: 1 };
    /* Ein Stoff fuer alles: Muster nach echter Groesse, damit ein hoher Pfeiler nicht verzerrt.
       aGlut (je Stueck) sagt, wie heiss es noch ist. */
    function stoffBauen(einzeln) {
      const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(1.16, 1.14, 1.14), roughness: .78, metalness: .03, vertexColors: true, emissive: tex.map ? 0xffffff : 0x000000, emissiveIntensity: 1.2 }, tex)); if (tex.map) m.normalScale = new T.Vector2(1.1, 1.1); m.defines = Object.assign(m.defines || {}, { GLANZ_ROH: '' }); m.envMapIntensity = 0; if (!tex.map) return m;
      const glut = { value: .35 }; m.userData.glut = glut;
      m.onBeforeCompile = (sh) => {
        if (einzeln) sh.uniforms.felsGlut = glut;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + (einzeln ? 'uniform float felsGlut;' : 'attribute float aGlut;') + '\nvarying float vHeiss,vFuss;').replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            mat4 fM=instanceMatrix;
          #else
            mat4 fM=modelMatrix;
          #endif
          vec3 fS=vec3(length(fM[0].xyz),length(fM[1].xyz),length(fM[2].xyz)); float fSt=${einzeln ? '1.' : 'step(1.5,aGlut)'}; vHeiss=${einzeln ? 'felsGlut' : 'aGlut-2.*fSt'}; vFuss=position.y*fS.y+fSt*9.;
          vUv=abs(normal.y)>.8?position.xz*fS.xz*.42:vec2(uv.x*fS.x*1.5,position.y*fS.y*.42); vUv+=${einzeln ? 'vec2(0.)' : 'fract(fM[3].xz*.37)'};`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHeiss,vFuss;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=vHeiss*2.6; totalEmissiveRadiance+=vec3(1.,.30,.05)*vHeiss*vHeiss*' + (einzeln ? '.035' : '(.10+1.1*exp(-max(vFuss,0.)*3.2))') + ';');
      }; m.customProgramCacheKey = () => 'fels3' + (einzeln ? 'e' : 'i'); return m;
    }
    const stoff = stoffBauen(false), stoffE = stoffBauen(true); F.stoff = stoffE;
    const reihe = (form, n, schatten) => { const q = form.clone(); q.setAttribute('aGlut', new T.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage)); const m = new T.InstancedMesh(q, stoff, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = schatten; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; g.add(m); return m; };
    const FORM = [saeulenForm(T, 11), saeulenForm(T, 57), saeulenForm(T, 203)], STUECK = [brockenForm(T, 5, false), brockenForm(T, 91, true)], NP = 130, NB = 170, saeulen = FORM.map((f) => reihe(f, NP, true)), stuecke = STUECK.map((f) => reihe(f, NB, true));
    const rissM = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: rissBild(T), color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), 96); rissM.frustumCulled = false; rissM.count = 0; rissM.renderOrder = 5; { const w = new T.Color(1, 1, 1); for (let i = 0; i < 96; i++) rissM.setColorAt(i, w); } g.add(rissM);
    const P_ = [], B_ = [], R_ = [], M4 = new T.Matrix4(), Q0 = new T.Quaternion(), Q1 = new T.Quaternion(), eu = new T.Euler(), hoch = V(0, 1, 0), a = V(), b = V(), farbe = new T.Color();

    /* ---- Pfeiler ---- w: r, warte, dauer, kx/kz (Neigung), fn, einzeln, quer (waechst aus einer Wand: Richtung), leise */
    F.pfeiler = function (x, y, z, h, w) {
      w = w || {}; const r = w.r || .8, warte = w.warte || 0, d = w.dauer || 1.5; { const c = o.kamera.position; if (!w.quer && Math.hypot(c.x - x, c.z - z) < 3.2 && c.y < y + h + 1.5) h = Math.min(h, .45); }
      const neu = (X, Z, H, R, W, haupt) => { if (P_.length >= NP * 2) P_.shift(); const s = { x: X, y, z: Z, h: H, r: R, t: -W, d: d + zu() * .08, kx: (w.kx || 0) + zu() * .05, kz: (w.kz || 0) + zu() * .05, dreh: Math.random() * 6.28, form: Math.random() * 3 | 0, los: false, fn: haupt ? w.fn : null, haupt, quer: w.quer || null, still: !!w.still, leise: !!w.leise }; P_.push(s); F.zaehler.pfeiler++; return s; };
      if (!w.leise && !w.quer) F.risse(x, y, z, r * 3.4, warte + .02, d * .8);
      const s = neu(x, z, h, r, warte, true); if (w.einzeln || r < .5) return s;
      /* Ein Buendel: kleinere Nachbarn dicht daneben, jeder etwas niedriger */
      const n = r > 1.2 ? 6 : r > .75 ? 4 : 3, w0 = Math.random() * 6.28; for (let i = 0; i < n; i++) { const q = w0 + i / n * 6.28 + zu() * .25, R = r * (.46 + Math.random() * .30), D = (r + R) * .47; neu(x + Math.cos(q) * D, z + Math.sin(q) * D, h * (.28 + Math.random() * .50), R, warte + .02 + Math.random() * .09, false); } return s;
    };
    /* ---- Bodenrisse ---- */
    F.risse = function (x, y, z, gr, warte, dauer) { if (R_.length >= 96) R_.shift(); R_.push({ x, y, z, gr, t: -Math.max(0, (warte || 0) - .16), d: dauer || 1, dreh: Math.random() * 6.28 }); };
    /* ---- Brocken ---- */
    function stueck(ort, v, gr, d, w) { if (B_.length >= NB * 2) B_.shift(); const q = Object.assign({ p: ort.clone(), v: v.clone(), gr, t: 0, d, dreh: Math.random() * 6.28, spin: (4 + Math.random() * 9) * (Math.random() < .5 ? -1 : 1), ax: V(zu(), zu(), zu()).normalize(), form: Math.random() < .5 ? 0 : 1, glut: .3 + Math.random() * .7, y0: null }, w); B_.push(q); F.zaehler.brocken++; return q; }
    F.stueck = stueck;
    /* n Stuecke platzen weg; k: Wucht, gr: Groesse */
    F.brocken = function (ort, n, k, gr, richt) { const y = o.boden(ort.x, ort.z, ort.y + .6); for (let i = 0; i < n; i++) { const w = Math.random() * 6.28, s = .4 + Math.random() * .8; b.set(Math.cos(w) * k * .55 * s, k * (.35 + Math.random() * .75), Math.sin(w) * k * .55 * s); if (richt) b.addScaledVector(richt, k * .6); stueck(a.set(ort.x + Math.cos(w) * .2, ort.y + .1, ort.z + Math.sin(w) * .2), b, (gr || .16) * (.5 + Math.random() * .9), .9 + Math.random() * .9, { y0: y }); } };
    /* ---- Sammeln ---- ziel(i) liefert den Ort; weit: Umkreis am Boden */
    F.sammle = function (mitte, ziel, n, dauer, w) { w = w || {}; for (let i = 0; i < n; i++) { const q = Math.random() * 6.28, r = (w.weit || 1.3) * (.45 + Math.random() * .7), x = mitte.x + Math.cos(q) * r, z = mitte.z + Math.sin(q) * r, y = o.boden(x, z, mitte.y + .6); stueck(V(x, y - .1, z), V(), (w.gr || .13) * (.6 + Math.random() * .8), dauer * (.72 + Math.random() * .28), { sammel: ziel, i, von: V(x, y - .1, z), warte: (w.streu === undefined ? dauer * .4 : w.streu) * Math.random(), bogen: .5 + Math.random() * .9, seite: zu() * .9, fertig: w.fertig || null, glut: 1 }); } };
    F.leer = () => { P_.length = B_.length = R_.length = 0; };
    F.laeuft = () => P_.length + B_.length + R_.length > 0;

    /* ---- Je Bild ---- */
    const Z = [0, 0, 0], ZB = [0, 0], q2 = V();
    function zerfaellt(s) { const n = klemm(Math.round(1.5 + s.h * 1.6), 2, 7); for (let i = 0; i < n; i++) { const u = (i + .5) / n; if (s.quer) { q2.set(s.x, s.y, s.z).addScaledVector(s.quer, s.h * u); b.set(s.quer.x * 1.2 + zu(), zu() * .6, s.quer.z * 1.2 + zu()); } else { q2.set(s.x + s.kx * s.h * u, s.y + s.h * u, s.z + s.kz * s.h * u); b.set(zu() * 1.6 + s.kx * 2, Math.random() * 1.2, zu() * 1.6 + s.kz * 2); } stueck(q2, b, s.r * (.42 + Math.random() * .34), .85 + Math.random() * .5, { y0: s.quer ? o.boden(q2.x, q2.z, q2.y) : s.y, glut: .15 }); } if (o.staub && s.haupt && !s.quer) o.staub(q2.set(s.x, s.y, s.z), .6 + s.r); }
    F.takt = function (dt) {
      for (let i = P_.length - 1; i >= 0; i--) { const s = P_[i]; s.t += dt; if (s.t < 0) continue; if (!s.los) { s.los = true; if (s.fn) s.fn(s); if (!s.leise) F.brocken(q2.set(s.x, s.y, s.z), s.haupt ? 4 : 1, s.quer ? 2.2 : 3.4 + s.h * .7, .10 + s.r * .10, s.quer); } if (s.t > s.d) { if (!s.still) zerfaellt(s); P_.splice(i, 1); } }
      Z[0] = Z[1] = Z[2] = 0;
      for (const s of P_) {
        if (s.t < 0) continue; const u = klemm(s.t / (s.haupt ? .17 : .22), 0, 1) - 1, e = Math.max(.02, 1 + 2.4 * u * u * u + 1.4 * u * u), ab = glatt(s.d, s.d - .10, s.t), m = saeulen[s.form], n = Z[s.form]; if (n >= NP) continue; const hb = s.h * e;
        if (s.quer) { Q0.setFromUnitVectors(hoch, s.quer); a.set(s.x, s.y, s.z).addScaledVector(s.quer, -.25); } else { Q0.setFromEuler(eu.set(s.kz, 0, -s.kx)); a.set(s.x, s.y - .18 - (1 - ab) * .3, s.z); } Q0.multiply(Q1.setFromAxisAngle(hoch, s.dreh)); M4.compose(a, Q0, b.set(s.r * (.82 + .18 * e), hb + .2, s.r * (.82 + .18 * e))); m.setMatrixAt(n, M4); { const gl = Math.pow(Math.max(0, 1 - s.t / Math.min(1.5, s.d)), 1.4) * .95 + .05; m.geometry.attributes.aGlut.array[n] = s.quer ? 2 + gl * .5 : gl; } Z[s.form]++;
      }
      saeulen.forEach((m, i) => { m.count = Z[i]; m.visible = Z[i] > 0; if (Z[i]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aGlut.needsUpdate = true; } });
      ZB[0] = ZB[1] = 0;
      for (let i = B_.length - 1; i >= 0; i--) {
        const q = B_[i]; if (q.warte > 0) { q.warte -= dt; continue; } q.t += dt; let gr = q.gr, gl = q.glut * Math.max(0, 1 - q.t / 1.1);
        if (q.sammel) { const u = klemm(q.t / q.d, 0, 1), z = q.sammel(q.i, u); if (!z || u >= 1) { if (z && q.fertig) q.fertig(z, q); B_.splice(i, 1); continue; } const e = u * u * (3 - 2 * u), w = (1 - u) * 4.2 * q.seite, dx = z.x - q.von.x, dz = z.z - q.von.z; q.p.set(q.von.x + dx * e - dz * Math.sin(w) * .35 * (1 - e), q.von.y + (z.y - q.von.y) * (1 - (1 - e) * (1 - e)) + Math.sin(u * 3.1416) * q.bogen, q.von.z + dz * e + dx * Math.sin(w) * .35 * (1 - e)); gr *= glatt(0, .12, u) * (1 - .35 * glatt(.8, 1, u)); gl = .35 + .65 * u; }
        else { if (q.t > q.d) { B_.splice(i, 1); continue; } q.v.y -= 17 * dt; q.p.addScaledVector(q.v, dt); if (q.y0 !== null && q.p.y < q.y0 + q.gr * .4) { q.p.y = q.y0 + q.gr * .4; if (q.v.y < -1.6) { q.v.y *= -.32; q.v.x *= .6; q.v.z *= .6; q.spin *= .5; } else { q.v.set(0, 0, 0); q.spin = 0; } } gr *= glatt(q.d, q.d - .3, q.t); }
        q.dreh += q.spin * dt; const m = stuecke[q.form], n = ZB[q.form]; if (n >= NB) continue; M4.compose(q.p, Q0.setFromAxisAngle(q.ax, q.dreh), b.setScalar(gr)); m.setMatrixAt(n, M4); m.geometry.attributes.aGlut.array[n] = 2 + gl; ZB[q.form]++;
      }
      stuecke.forEach((m, i) => { m.count = ZB[i]; m.visible = ZB[i] > 0; if (ZB[i]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aGlut.needsUpdate = true; } });
      let n = 0; for (let i = R_.length - 1; i >= 0; i--) { const r = R_[i]; r.t += dt; if (r.t > r.d) R_.splice(i, 1); } for (const r of R_) { if (r.t < 0 || n >= 96) continue; const u = r.t / r.d, w = glatt(0, .14, r.t); M4.compose(a.set(r.x, r.y + .045 + n * .0006, r.z), Q0.setFromAxisAngle(hoch, r.dreh), b.setScalar(r.gr * (.35 + .65 * w))); rissM.setMatrixAt(n, M4); rissM.setColorAt(n, farbe.setScalar(Math.pow(1 - u, 1.3) * 1.1)); n++; }
      rissM.count = n; rissM.visible = n > 0; if (n) { rissM.instanceMatrix.needsUpdate = true; if (rissM.instanceColor) rissM.instanceColor.needsUpdate = true; }
      return P_.length + B_.length + R_.length > 0;
    };

    /* ---- Fertige Stuecke zum Tragen und Werfen ---- gross: ein Buendel, sonst ein Klotz */
    F.klotz = function (gross) {
      const m = new T.Group(); if (gross) { for (let i = 0; i < 7; i++) { const w = i * 1.047 + .3, r = i ? .40 : 0, h = i ? .75 + Math.random() * .75 : 1.55, q = new T.Mesh(FORM[i % 3], stoffE); q.scale.set(.52, h, .52); q.position.set(Math.cos(w) * r, -h * .5 + (i ? (Math.random() - .5) * .3 : 0), Math.sin(w) * r); q.rotation.y = Math.random() * 6; q.castShadow = true; m.add(q); } }
      else { for (let i = 0; i < 4; i++) { const q = new T.Mesh(i ? STUECK[i % 2] : STUECK[1], stoffE), w = i * 2.1; q.scale.setScalar(i ? .52 : .82); if (i) q.position.set(Math.cos(w) * .34, (i - 2) * .24, Math.sin(w) * .34); q.rotation.set(i, i * 2, i * 3); q.castShadow = true; m.add(q); } } m.visible = false; return m;
    };
    /* Eine stehende Saeule fuer die Geschichte (nicht im Topf) */
    F.saeule = function (r, h) { const m = new T.Mesh(FORM[Math.random() * 3 | 0], stoffE); m.scale.set(r, h, r); m.castShadow = true; m.receiveShadow = true; return m; };
    return F;
  };
})();
