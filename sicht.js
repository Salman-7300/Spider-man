/* ====================== Sicht: nur zeichnen, was man sieht ======================
   Laternen, Baeume, Muelleimer, Gesimse: jede Sorte liegt als EIN Netz mit
   vielen Kopien ueber der ganzen Stadt. Die Grafikkarte kann ein solches
   Netz nur ganz oder gar nicht zeichnen - also zeichnete sie alle 831
   Gesimsteile, auch die hinter der Kamera, und fuer den Schatten gleich
   noch einmal. Gemessen: 3 Millionen Dreiecke je Bild.

   Hier bekommt jedes dieser Netze einen Stellvertreter, der nur die
   Kopien enthaelt, die im Bild liegen (und einen zweiten Satz fuer die,
   die Schatten ins Bild werfen koennen). Das Original bleibt, wie es ist:
   Wer eine Laterne umwirft oder nachlaedt, schreibt weiter dorthin.

   Grosse zusammengefasste Netze (Dachaufbauten, Bezirksdetails) werden in
   Kacheln zerlegt. Die Eckpunkte bleiben dieselben, nur die Reihenfolge
   der Dreiecke wird je Kachel neu aufgeschrieben.                       */
(function () {
  'use strict';
  window.CITY_SICHT = function (o) {
    const T = o.THREE, scene = o.scene, renderer = o.renderer; let sonne = null;
    const paare = [], kacheln = [];
    let schatten = false, fertig = false;
    const F = new T.Frustum(), S = new T.Frustum(), M = new T.Matrix4(), K = new T.Sphere(), V = new T.Vector3(), W = new T.Vector3(), G = new T.Vector2();
    const licht = new T.OrthographicCamera(-90, 90, 90, -90, 10, 400);
    const letzt = { cam: null, p: new T.Vector3(1e9, 0, 0), q: new T.Quaternion(), fov: 0, hoch: 0, s: new T.Vector3(1e9, 0, 0), z: new T.Vector3() };
    const aus = { laeufe: 0, ms: 0, kopien: 0, gezeichnet: 0, schatten: 0, paare, kacheln, an: true, pixel: 2, kleinPx: 2.2, kachel: 84 };

    /* ---- Kopien ---- */
    function lage(P) {                       // Mitte und Halbmesser jeder Kopie
      const m = P.m, g = P.g || m.geometry;
      if (P.Q) {                             // Sammlung: sichtbare Quellen hintereinander
        let k = 0; for (const q of P.Q) if (q.visible) { P.q.set(q.instanceMatrix.array, k * 16); if (P.fq) P.fq.set(q.instanceColor.array, k * 3); k += q.count; }
        P.zahl = k; P.stand = stand(P);
      }
      const n = P.Q ? P.zahl : m.count, a = P.Q ? P.q : m.instanceMatrix.array;
      /* Eigene Kugel um die einzelne Form: an manchen Netzen haengt die Kugel des ganzen Feldes
         (alle Parkbaeume), dann galt jeder einzelne Baum als 127 m gross und immer sichtbar. */
      if (!P.kugel) { const A = g.attributes.position, e = Math.min(A.count, g.index ? A.count : g.drawRange.count), k = new T.Box3(); for (let i = 0; i < e; i++) k.expandByPoint(V.set(A.getX(i), A.getY(i), A.getZ(i))); P.kugel = k.isEmpty() ? new T.Sphere(new T.Vector3(), 0) : k.getBoundingSphere(new T.Sphere()); if (g.boundingSphere && g.boundingSphere.radius < P.kugel.radius) P.kugel = g.boundingSphere; }
      const b = P.kugel, L = P.lage || (P.lage = new Float32Array(P.cap * 4));
      const wm = m.matrixWorld, we = wm.elements, ws = wm.getMaxScaleOnAxis();
      for (let i = 0, k = 0, q = 0; i < n; i++, k += 16, q += 4) {
        const x = b.center.x, y = b.center.y, z = b.center.z;
        const px = a[k] * x + a[k + 4] * y + a[k + 8] * z + a[k + 12], py = a[k + 1] * x + a[k + 5] * y + a[k + 9] * z + a[k + 13], pz = a[k + 2] * x + a[k + 6] * y + a[k + 10] * z + a[k + 14];
        const s = Math.max(a[k] * a[k] + a[k + 1] * a[k + 1] + a[k + 2] * a[k + 2], a[k + 4] * a[k + 4] + a[k + 5] * a[k + 5] + a[k + 6] * a[k + 6], a[k + 8] * a[k + 8] + a[k + 9] * a[k + 9] + a[k + 10] * a[k + 10]);
        L[q] = we[0] * px + we[4] * py + we[8] * pz + we[12]; L[q + 1] = we[1] * px + we[5] * py + we[9] * pz + we[13]; L[q + 2] = we[2] * px + we[6] * py + we[10] * pz + we[14];
        L[q + 3] = b.radius * Math.sqrt(s) * ws;
      }
      P.n = n; P.version = m.instanceMatrix.version; P.farbe = m.instanceColor ? m.instanceColor.version : 0; P.tx = we[12]; P.tz = we[14];
    }
    /* Vereinfachte Dreiecksliste (fern.js) zu denselben Ecken. */
    const fernVon = new Map();
    function fernGeo(g) {
      if (fernVon.has(g)) return fernVon.get(g);
      if (g.userData.fernForm) { const f = g.userData.fernForm; if (!f.boundingSphere) f.computeBoundingSphere(); f.userData.wagen = true; fernVon.set(g, f); return f; }
      const b = g.index && (window.CITY_FERN || {})[g.attributes.position.count + '/' + g.index.count / 3]; let h = null;
      if (b) {
        const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
        h.setIndex(new T.BufferAttribute(new Uint16Array(u.buffer), 1)); h.boundingSphere = g.boundingSphere;
      }
      else if ((g.index ? g.index.count : g.attributes.position.count) / 3 >= 300 && g.boundingSphere.radius < 5) h = grob(g);
      fernVon.set(g, h); return h;
    }
    /* Ohne fertige Liste: Ecken in Wuerfel einsortieren, jeder Wuerfel
       behaelt eine Ecke, zusammengefallene Dreiecke entfallen. Fuer Raeder
       in der Ferne und fuer den Schatten von Autos genau genug. */
    function grob(g) {
      const A = g.attributes.position.array, n = g.attributes.position.count, I = g.index ? g.index.array : null, m = I ? I.length : n, r = g.boundingSphere.radius, kante = r < .7 ? r / 4.2 : .13;
      if (g.attributes.position.isInterleavedBufferAttribute) return null;
      const w = new Map(), nr = new Uint32Array(n), aus = [], da = new Set();
      for (let i = 0; i < n; i++) { const k = (Math.round(A[i * 3] / kante) + 512) * 1048576 + (Math.round(A[i * 3 + 1] / kante) + 512) * 1024 + Math.round(A[i * 3 + 2] / kante) + 512; let q = w.get(k); if (q === undefined) w.set(k, q = i); nr[i] = q; }
      for (let i = 0; i < m; i += 3) { const a = nr[I ? I[i] : i], b = nr[I ? I[i + 1] : i + 1], c = nr[I ? I[i + 2] : i + 2]; if (a === b || b === c || a === c) continue;
        const k = [a, b, c].sort((x, y) => x - y).join(); if (da.has(k)) continue; da.add(k); aus.push(a, b, c); }
      if (aus.length > m * .6) return null;
      const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(aus) : new Uint16Array(aus), 1)); h.boundingSphere = g.boundingSphere; h.userData.nurSchatten = r >= .7; return h;
    }
    function stand(P) { let s = 0; for (let i = 0; i < P.Q.length; i++) { const q = P.Q[i]; if (q.visible) s += (i + 1) * 7 + q.instanceMatrix.version * 100003 + (q.instanceColor ? q.instanceColor.version * 1009 : 0); } return s; }
    function anlegen(m, Q) {
      const cap = Q ? Q.reduce((s, q) => s + q.count, 0) : m.instanceMatrix.count, P = { m, cap, Q: Q || null, nB: 0, nS: 0, unruhe: 0, sch: !!m.castShadow };
      const mk = (n, w) => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(T.DynamicDrawUsage); a.updateRange = { offset: 0, count: 0 }; return a; };
      P.mB = mk(16); P.mS = P.sch ? mk(16) : null; P.fB = m.instanceColor ? mk(3) : null;
      let geo = m.geometry; const wohin = Q ? scene : m;
      if (Q) { geo = P.g = new T.BufferGeometry(); geo.userData.fernForm = m.geometry.userData.fernForm; for (const k in m.geometry.attributes) geo.setAttribute(k, m.geometry.attributes[k]); if (m.geometry.index) geo.setIndex(m.geometry.index); geo.computeBoundingSphere(); P.q = new Float32Array(cap * 16); if (m.instanceColor) P.fq = new Float32Array(cap * 3); }
      const v = new T.InstancedMesh(geo, m.material, 1);
      v.name = (m.name || 'Netz') + ' · Sicht'; v.frustumCulled = false; v.matrixAutoUpdate = false; v.receiveShadow = m.receiveShadow; v.castShadow = P.sch; v.renderOrder = m.renderOrder;
      if (m.customDepthMaterial) v.customDepthMaterial = m.customDepthMaterial;
      Object.defineProperties(v, {
        geometry: { get: () => P.g || m.geometry }, material: { get: () => m.material },
        instanceMatrix: { get: () => schatten && P.mS ? P.mS : P.mB }, instanceColor: { get: () => P.fB },
        count: { get: () => schatten ? P.nS : P.nB },
      });
      v.userData.sicht = true; v.raycast = () => {};
      P.maske = m.layers.mask; for (const q of Q || [m]) q.layers.mask = 0; wohin.add(v); P.v = v; paare.push(P);
      P.st = []; P.geo = geo; P.wohin = wohin; const h = fernGeo(geo);
      if (h) neueStufe(P, h, h.userData.nurSchatten ? Infinity : h.userData.wagen ? 19 : Q ? 26 : 40);
      lage(P);
    }
    /* Weiterer Stellvertreter: einfacheres Modell ab hier. Den Schatten wirft immer das einfachste. */
    function neueStufe(P, h, weit) {
      const m = P.m, cap = P.cap, mk = (n) => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(T.DynamicDrawUsage); a.updateRange = { offset: 0, count: 0 }; return a; };
      const st = { weit, n: 0, m: mk(16), c: m.instanceColor ? mk(3) : null, f: null }, letzte = () => P.st[P.st.length - 1] === st;
      const f = st.f = new T.InstancedMesh(h, m.material, 1); f.name = P.v.name + ' fern'; f.frustumCulled = false; f.matrixAutoUpdate = false; f.receiveShadow = P.v.receiveShadow; f.renderOrder = P.v.renderOrder;
      if (m.customDepthMaterial) f.customDepthMaterial = m.customDepthMaterial;
      Object.defineProperties(f, { material: { get: () => m.material }, castShadow: { get: () => P.sch && !P.schAus && letzte(), set(x) { P.schAus = !x; } }, instanceMatrix: { get: () => schatten && P.mS ? P.mS : st.m }, instanceColor: { get: () => st.c }, count: { get: () => schatten ? P.nS : st.n } });
      if (!P.st.length) { P.schAus = P.sch && !P.v.castShadow; Object.defineProperty(P.v, 'castShadow', { get: () => false, set(x) { P.schAus = !x; } }); }
      f.userData.sicht = true; f.raycast = () => {}; P.wohin.add(f); P.st.push(st); f.visible = false; return st;
    }
    /* Baumkronen aus Blattkarten: jede n-te Karte, dafuer groesser. Aus der Ferne dieselbe Krone. */
    function lichter(g, n, f) {
      const A = g.attributes, I = g.index && g.index.array, z = I ? I.length / 6 : 0; if (!z || A.position.count !== z * 4 || I[1] !== I[0] + 1 || I[5] !== I[0] + 3) return null;
      const k = Math.ceil(z / n), h = new T.BufferGeometry(), P = new Float32Array(k * 12), J = new Uint16Array(k * 6);
      for (const name in A) { if (name === 'position') continue; const a = A[name], s = a.itemSize, F = new a.array.constructor(k * 4 * s); for (let i = 0; i < k; i++) for (let j = 0; j < 4 * s; j++) F[i * 4 * s + j] = a.array[i * n * 4 * s + j]; h.setAttribute(name, new T.BufferAttribute(F, s, a.normalized)); }
      for (let i = 0; i < k; i++) { const o = i * n * 12, m = [0, 0, 0], a = A.position.array; for (let j = 0; j < 12; j++) m[j % 3] += a[o + j] / 4; for (let j = 0; j < 12; j++) P[i * 12 + j] = m[j % 3] + (a[o + j] - m[j % 3]) * f; const v = i * 4; J.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6); }
      h.setAttribute('position', new T.BufferAttribute(P, 3)); h.setIndex(new T.BufferAttribute(J, 1)); h.computeBoundingSphere(); return h;
    }
    /* Fertige Fassungen aus stufen.js: eine fuer mittlere Entfernung, eine fuer weit weg und den Schatten */
    const NAH_E = .0225, WEIT_E = .07;
    aus.stufen = function (ST) {
      aus.ST = ST; if (!ST || !ST.geht) return;
      for (const P of paare) {
        if (!P.los && /Laub$/.test(P.m.name)) { const a = lichter(P.geo, 2, 1.38), b = a && lichter(P.geo, 5, 2.05); if (a) { neueStufe(P, a, 62).e = .049; neueStufe(P, b, 170).e = .135; letzt.cam = null; } continue; }
        if (P.los || !ST.taugt(P.m)) continue; const alt = P.st[0] && P.st[0].weit < 1e6 ? P.st[0] : null, g = alt ? alt.f.geometry : P.geo, n = ST.anzahl(P.geo) / 3; if (n < 120) continue;
        const masse = P.lage && P.n && P.kugel.radius > 0 ? Math.max(.05, P.lage[3] / P.kugel.radius) : 1;
        ST.bitte({ g, mat: P.m.material, fehler: [NAH_E / masse, WEIT_E / masse], fertig: (s) => {
          const vor = ST.anzahl(g), a = s[0].I, b = s[1].I;
          if (a.length < vor * .8) { const h = ST.geo(g, a); if (P.st.length) { P.st[0].f.geometry = h; P.st[0].e = NAH_E; } else neueStufe(P, h, 28).e = NAH_E; }
          if (b.length < (a.length < vor * .8 ? a.length : vor) * .7 && P.n > 5) { const h = ST.geo(g, b); (P.st.length ? neueStufe(P, h, 90) : neueStufe(P, h, 90)).e = WEIT_E; }
          letzt.cam = null;
        } });
      }
      aus.kachelStufen();
    };
    /* Je Stufe fallen auch hier die Kleinteile weg, die dort kleiner als kleinPx waeren. */
    aus.kachelStufen = function () {
      const ST = aus.ST, px = aus.pxFuer = aus.kleinPx;
      for (const v of kacheln) {
        const u = v.userData; if (!ST.taugt(v)) continue; const g = u.voll || v.geometry; if (!u.marken || g.index.count < 900) continue; u.L = null; v.geometry = g;
        const bis = ST.FEHLER.map((e) => { const gr = e * px / ST.PX; for (let q = 0; q < ZS; q++) if (STUFEN_G[q] < gr) return u.marken[q]; return g.index.count; });
        g.drawRange.count = Infinity; ST.bitte({ g, mat: v.material, bis, fertig: (s) => { if (u.bruch224 || px !== aus.kleinPx) return; u.voll = g; u.L = ST.netzeVon(g, s); letzt.cam = null; } });
      }
      letzt.cam = null;
    };
    const schreib = (a, n, s) => { a.updateRange.count = n * s; a.needsUpdate = true; };
    function auswahl(P) {
      const m = P.m, L = P.lage, q = P.Q ? P.q : m.instanceMatrix.array, B = P.mB.array, C = P.mS && P.mS.array, FB = P.fB && P.fB.array, fq = FB && (P.fq || m.instanceColor.array), ST = P.st, nst = ST.length;
      const px = letzt.p.x, py = letzt.p.y, pz = letzt.p.z, klein = letzt.hoch<345, gross = letzt.hoch / (aus.pixel*(klein?1.32:1));
      for (let j = 0; j < nst; j++) { const t = ST[j]; t.n = 0; if (t.e) t.weit = Math.max(j ? 40 : 12, t.e * letzt.hoch / (klein?1.27:.84)); } const ab = nst ? ST[0].weit : 1e9;
      let b = 0, s = 0; const vd = aus.verdeckt && aus.verdeckt.gilt ? aus.verdeckt : null;
      for (let i = 0, k = 0; i < P.n; i++, k += 4) {
        const x = L[k], y = L[k + 1], z = L[k + 2], r = L[k + 3];
        if (!(r > 0)) continue;
        const d = Math.sqrt((x - px) * (x - px) + (y - py) * (y - py) + (z - pz) * (z - pz));
        K.center.set(x, y, z);
        // Do the cheap tests first. The occlusion walk can touch a whole street.
        const kandidat = d < r + 8 || r * gross > d && (K.radius = r + 2.15 + d * .068, F.intersectsSphere(K));
        const zu = kandidat && vd && r < 30 && vd.kugel(x, y, z, r);
        if (kandidat && !zu) {
          const u = i * 16;
          if (d > ab) { let t = ST[0]; for (let j = 1; j < nst; j++) if (d > ST[j].weit) t = ST[j]; const D = t.m.array, f = t.n++, w = f * 16; for (let j = 0; j < 16; j++) D[w + j] = q[u + j]; if (t.c) { const FD = t.c.array; FD[f * 3] = fq[i * 3]; FD[f * 3 + 1] = fq[i * 3 + 1]; FD[f * 3 + 2] = fq[i * 3 + 2]; } }
          else {
          const w = b * 16; for (let j = 0; j < 16; j++) B[w + j] = q[u + j];
          if (FB) { FB[b * 3] = fq[i * 3]; FB[b * 3 + 1] = fq[i * 3 + 1]; FB[b * 3 + 2] = fq[i * 3 + 2]; }
          b++;
          }
        }
        if (C && letzt.schatten && (K.radius = r + 6, S.intersectsSphere(K))) { const u = i * 16, w = s * 16; for (let j = 0; j < 16; j++) C[w + j] = q[u + j]; s++; }
      }
      P.nB = b; P.nS = s; P.v.visible = b + (nst ? 0 : s) > 0;
      for (let j = 0; j < nst; j++) { const t = ST[j]; t.f.visible = t.n + (j === nst - 1 ? s : 0) > 0; if (t.n) { schreib(t.m, t.n, 16); if (t.c) schreib(t.c, t.n, 3); } }
      if (b) { schreib(P.mB, b, 16); if (FB) schreib(P.fB, b, 3); }
      if (s) schreib(P.mS, s, 16);
    }
    function takt(cam) {
      if (!fertig || !aus.an) return;
      const t0 = performance.now(); let neu = false;
      cam.getWorldPosition(V); cam.getWorldQuaternion(letzt.t || (letzt.t = new T.Quaternion()));
      renderer.getDrawingBufferSize(G);
      const hoch = (cam.isPerspectiveCamera ? cam.projectionMatrix.elements[5] : 1) * G.y / 2, e0 = cam.projectionMatrix.elements[0];
      // Puffer in auswahl deckt den Weg bis zur nächsten Sichtprüfung ab.
      // Zwei Meter, 2,4 Grad Drehung und drei Prozent Änderung der Projektion.
      const mitSchatten=!!(renderer.shadowMap.enabled && sonne && sonne.castShadow);
      if(letzt.schatten!==mitSchatten){letzt.schatten=mitSchatten;neu=true;}
      if (cam !== letzt.cam || V.distanceToSquared(letzt.p) > 4 || Math.abs(letzt.t.dot(letzt.q)) < .99978 || Math.abs(e0 - letzt.fov) > .03 * e0 || Math.abs(hoch - letzt.hoch) > .2 * hoch) neu = true;
      if (aus.verdeckt && aus.verdeckt.nr !== letzt.vnr) { letzt.vnr = aus.verdeckt.nr; neu = true; }
      if (mitSchatten) { sonne.getWorldPosition(V); sonne.target.getWorldPosition(W); if (V.distanceToSquared(letzt.s) > 9 || W.distanceToSquared(letzt.z) > 9) neu = true; }
      if (neu) {
        letzt.cam = cam; cam.getWorldPosition(letzt.p); letzt.q.copy(letzt.t); letzt.fov = e0; letzt.hoch = hoch;
        F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        if (mitSchatten) {
          letzt.s.copy(V); letzt.z.copy(W); const c = sonne.shadow.camera;
          licht.left = c.left; licht.right = c.right; licht.top = c.top; licht.bottom = c.bottom; licht.near = c.near; licht.far = c.far; licht.updateProjectionMatrix();
          licht.position.copy(V); licht.lookAt(W); licht.updateMatrixWorld(true);
          S.setFromProjectionMatrix(M.multiplyMatrices(licht.projectionMatrix, licht.matrixWorldInverse));
        }
      }
      if (aus.ST && aus.pxFuer !== undefined && aus.pxFuer !== aus.kleinPx) aus.kachelStufen();
      if (neu) for (let i = 0; i < kacheln.length; i++) {              // Kleinteile ferner Kacheln weglassen
        const v = kacheln[i], u = v.userData, b = u.kiste; if (!u.marken) continue; W.copy(letzt.p); if (v.parent.matrixWorld.elements[12] || v.parent.matrixWorld.elements[14]) W.sub(V.setFromMatrixPosition(v.parent.matrixWorld));
        const dx = Math.max(b[0] - W.x, 0, W.x - b[3]), dy = Math.max(b[1] - W.y, 0, W.y - b[4]), dz = Math.max(b[2] - W.z, 0, W.z - b[5]), d = Math.sqrt(dx * dx + dy * dy + dz * dz), nebel = scene.fog && scene.fog.far > 50 && dx * dx + dz * dz > scene.fog.far * scene.fog.far;
        if (u.L) { const k = d>22 && aus.ST.an ? aus.ST.stufe(d) : -1, h = k >= 0 && u.L[k] || u.voll; if (v.geometry !== h) v.geometry = h; if (h !== u.voll) { h.drawRange.count = nebel ? 0 : Infinity; continue; } }
        const grenze = d<22 ? 0 : d * aus.kleinPx / Math.max(1, hoch); let e = -1; for (let q = 0; q < ZS; q++) if (STUFEN_G[q] < grenze) { e = u.marken[q]; break; }
        v.geometry.drawRange.count = nebel ? 0 : e < 0 ? Infinity : e;      // hinter der Nebelgrenze gar nicht
      }
      let k = 0, g = 0, s = 0;
      for (const P of paare) {
        if (P.los) continue;
        const m = P.m, e = m.matrixWorld.elements;
        const anders = P.Q ? P.stand !== stand(P) : P.n !== m.count || P.version !== m.instanceMatrix.version || P.tx !== e[12] || P.tz !== e[14] || P.fB && P.farbe !== m.instanceColor.version;
        /* Was sich dauernd bewegt, gehoert nicht hierher: Original zurueck. */
        if (anders) { if (++P.unruhe > 120 && !P.Q) { P.los = true; m.layers.mask = P.maske; P.v.visible = false; for (const t of P.st) t.f.visible = false; continue; } lage(P); } else if (P.unruhe > 0) P.unruhe -= .2;
        if (neu || anders) auswahl(P);
        k += P.n; g += P.nB; for (let j = 0; j < P.st.length; j++) g += P.st[j].n; s += P.nS;
      }
      aus.kopien = k; aus.gezeichnet = g; aus.schatten = s; aus.laeufe++; aus.ms += performance.now() - t0;
    }

    /* ---- Kacheln ---- */
    /* ---- Inseln ----
       Ein grosses Netz besteht aus tausenden losen Teilen: Gesimse, Rohre,
       Schilder, Nieten. Je Dreieck die Groesse seiner Insel; in jeder Kachel
       stehen grosse Teile vorn, winzige hinten. Aus der Ferne wird nur der
       vordere Abschnitt gezeichnet: was kleiner als zwei Bildpunkte waere,
       kostet dann nichts mehr. */
    function inseln(A, I, n, ecken) {
      const W = new Int32Array(ecken), find = (a) => { while (W[a] !== a) { W[a] = W[W[a]]; a = W[a]; } return a; }; for (let i = 0; i < ecken; i++) W[i] = i;
      const gr = 1 << Math.ceil(Math.log2(ecken * 2)), tafel = new Int32Array(gr).fill(-1), q = (v) => Math.round(v * 200);
      for (let i = 0; i < ecken; i++) { const x = q(A[i * 3]), y = q(A[i * 3 + 1]), z = q(A[i * 3 + 2]); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)); h = (h ^ h >>> 15) & gr - 1; for (;;) { const j = tafel[h]; if (j < 0) { tafel[h] = i; break; } if (q(A[j * 3]) === x && q(A[j * 3 + 1]) === y && q(A[j * 3 + 2]) === z) { W[i] = find(j); break; } h = h + 1 & gr - 1; } }
      for (let t = 0; t < n; t++) { const a = find(I ? I[t * 3] : t * 3), b = find(I ? I[t * 3 + 1] : t * 3 + 1), c = find(I ? I[t * 3 + 2] : t * 3 + 2); W[b] = a; W[find(c)] = a; }
      const box = new Map(), G = new Float32Array(n);
      for (let t = 0; t < n; t++) for (let j = 0; j < 3; j++) { const a = I ? I[t * 3 + j] : t * 3 + j, k = find(a), x = A[a * 3], y = A[a * 3 + 1], z = A[a * 3 + 2]; let b = box.get(k); if (!b) box.set(k, b = [x, y, z, x, y, z]); else { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z; } }
      /* Groesse = zweitlaengste Kante: ein langes duennes Rohr verschwindet mit seiner Dicke */
      for (const b of box.values()) { const d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].sort((x, y) => y - x); b.g = Math.min(d[1] + d[2] * .5, d[0]) + d[0] * .06; }
      for (let t = 0; t < n; t++) G[t] = box.get(find(I ? I[t * 3] : t * 3)).g; return G;
    }
    const STUFEN_G = [3.2, 2.2, 1.55, 1.1, .78, .55, .39, .28], ZS = STUFEN_G.length;
    const stufe = (g) => { let k = 0; while (k < ZS && g < STUFEN_G[k]) k++; return k; };
    /* Dreiecke nach Inselgroesse ordnen: Reihenfolge und je Stufe das Ende des Abschnitts */
    function ordne(A, I, n, ecken) { const G = inseln(A, I, n, ecken), folge = new Uint32Array(n), ab = new Uint32Array(ZS + 2); for (let t = 0; t < n; t++) ab[stufe(G[t]) + 1]++; for (let k = 1; k < ZS + 2; k++) ab[k] += ab[k - 1]; const ende = Array.from(ab.slice(1, ZS + 1)); for (let t = 0; t < n; t++) folge[ab[stufe(G[t])]++] = t; return { G, folge, ende }; }
    function zerlege(m, kante) {
      const g = m.geometry, p = g.attributes.position, idx = g.index, n = (idx ? idx.count : p.count) / 3 | 0, I = idx ? idx.array : null, A = p.array;
      if (p.isInterleavedBufferAttribute || g.groups.length || m.children.length) return false;
      /* Kacheln mit wenig Inhalt groesser schneiden: ein Zeichenaufruf kostet so viel wie rund 2000 Dreiecke */
      { const da = new Set(); for (let t = 0; t < n; t += 3) { const a = I ? I[t * 3] : t * 3; da.add(Math.floor(A[a * 3] / kante) * 1000 + Math.floor(A[a * 3 + 2] / kante)); } kante *= Math.max(1, Math.min(2, Math.sqrt(3600 / (n / da.size)))); }
      const fach = new Map(), nr = new Uint16Array(n), zahl = [];
      for (let t = 0; t < n; t++) {
        const a = I ? I[t * 3] : t * 3, k = (Math.floor(A[a * 3] / kante) + 500) * 1000 + Math.floor(A[a * 3 + 2] / kante) + 500;
        let f = fach.get(k); if (f === undefined) { f = zahl.length; fach.set(k, f); zahl.push(0); } nr[t] = f; zahl[f]++;
      }
      if (zahl.length < 3) return false;
      const { G: G1, folge } = ordne(A, I, n, p.count);
      const teile = zahl.map((z) => ({ marken: new Array(ZS).fill(0), i: new (p.count > 65535 ? Uint32Array : Uint16Array)(z * 3), n: 0, x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 }));
      for (let o1 = 0; o1 < n; o1++) { const t = folge[o1], f = teile[nr[t]], st = stufe(G1[t]); for (let k = st; k < ZS; k++) f.marken[k] = f.n + 3;
        for (let j = 0; j < 3; j++) { const a = I ? I[t * 3 + j] : t * 3 + j; f.i[f.n++] = a; const x = A[a * 3], y = A[a * 3 + 1], z = A[a * 3 + 2];
          if (x < f.x0) f.x0 = x; if (x > f.x1) f.x1 = x; if (y < f.y0) f.y0 = y; if (y > f.y1) f.y1 = y; if (z < f.z0) f.z0 = z; if (z > f.z1) f.z1 = z; } }
      for (const f of teile) {
        const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
        h.setIndex(new T.BufferAttribute(f.i, 1));
        h.boundingSphere = new T.Sphere(new T.Vector3((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, (f.z0 + f.z1) / 2), Math.hypot(f.x1 - f.x0, f.y1 - f.y0, f.z1 - f.z0) / 2 + .5);
        const v = new T.Mesh(h, m.material); Object.defineProperty(v, 'material', { get: () => m.material, set() {} });
        v.userData.sicht = true; v.name = (m.name || 'Netz') + ' · Kachel'; v.matrixAutoUpdate = false; v.castShadow = m.castShadow; v.receiveShadow = m.receiveShadow; v.renderOrder = m.renderOrder;
        if (m.customDepthMaterial) v.customDepthMaterial = m.customDepthMaterial;
        v.userData.marken = f.marken; v.userData.kiste = [f.x0, f.y0, f.z0, f.x1, f.y1, f.z1]; m.add(v); kacheln.push(v);
      }
      m.layers.mask = 0; return true;
    }

    /* ---- Einrichten: wenn die Stadt steht; ein zweiter Aufruf nimmt
       Nachgekommenes dazu ---- */
    const gesehen = new WeakSet();
    aus.einrichten = function (ausser) {
      sonne = o.sonne; const inst = [], gross = [], park = [];
      scene.updateMatrixWorld();
      scene.traverse((m) => {
        if (!m.isMesh || m.isSkinnedMesh || gesehen.has(m) || m.userData.sicht || !m.geometry || !m.geometry.attributes.position || ausser && ausser(m)) return;
        const g = m.geometry, tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
        if (m.isInstancedMesh) {
          if (m.name === 'ParkAutos') { park.push(m); return; }
          if (m.frustumCulled || m.count < 4 && m.instanceMatrix.count < 8 || tri * m.instanceMatrix.count < 1500) return;
          for (const k in g.attributes) if (g.attributes[k].isInstancedBufferAttribute) return;
          if (/^(Fernverkehr|Passanten|Verkehr|Symbiont|TrainWheels)/.test(m.name)) return;
          inst.push(m);
        } else if (tri > 6000 && !Array.isArray(m.material)) {
          if (!g.boundingSphere) g.computeBoundingSphere();
          if (g.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis() > 130) gross.push(m);
        }
      });
      for (const m of inst) { gesehen.add(m); anlegen(m); }
      /* Parkende Wagen liegen je Kachel und Bauteil in eigenen Netzen;
         gleiche Teile aller Kacheln kommen in einen Topf. */
      const topf = new Map();
      for (const m of park) { gesehen.add(m); const p = m.geometry.attributes.position; let j = topf.get(p); if (!j) topf.set(p, j = new Map()); const k = m.material.uuid + m.castShadow; if (!j.has(k)) j.set(k, []); j.get(k).push(m); }
      for (const j of topf.values()) for (const Q of j.values()) anlegen(Q[0], Q);
      /* Die 900 Originale werden nie gezeichnet, wurden aber je Bild zweimal besucht: in eine ausgeblendete Gruppe. */
      if (park.length) { const lager = new T.Group(); lager.name = 'ParkAutos · Lager'; lager.visible = false; lager.matrixAutoUpdate = false; scene.add(lager); aus.lager = lager; for (const m of park) lager.add(m); }
      aus.zerlegt = (aus.zerlegt || 0) + gross.filter((m) => { gesehen.add(m); return zerlege(m, aus.kachel); }).length;
      aus.instanzen = paare.length; letzt.cam = null;
      if (fertig) return;
      const alt = renderer.shadowMap.render;
      renderer.shadowMap.render = function () { schatten = true; try { return alt.apply(this, arguments); } finally { schatten = false; } };
      const vorher = scene.onBeforeRender;
      scene.onBeforeRender = function (r, s, c) { vorher.apply(this, arguments); takt(c); };
      fertig = true;
    };
    /* Zum Vergleichen: Originale zeigen. */
    aus.schalte = function (an) {
      aus.an = an; letzt.cam = null;
      for (const P of paare) if (!P.los) { for (const q of P.Q || [P.m]) q.layers.mask = an ? 0 : P.maske; P.v.visible = an; for (const t of P.st) t.f.visible = an; }
      if (aus.lager) aus.lager.visible = !an;
      const eltern = new Set(kacheln.map((v) => v.parent)); for (const v of kacheln) v.visible = an; for (const m of eltern) m.layers.mask = an ? 0 : 1;
    };
    return aus;
  };
})();
