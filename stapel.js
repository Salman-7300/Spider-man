/* ====================== Stapel: Haeuser in einem Rutsch zeichnen ======================
   Die Stadt besteht aus rund 1700 festen Einzelteilen, viele davon mit
   demselben Material. Jedes kostet einen eigenen Zeichenaufruf, und jeder
   Aufruf kostet Rechenzeit im Prozessor - mehr, als die Dreiecke die
   Grafikkarte kosten.

   Hier kommen feste Teile mit gleichem Material je Kachel in EIN Netz.
   Die Originale bleiben, wo sie sind: Das Spiel rechnet, klettert und
   schaltet weiter mit ihnen. Sie werden nur waehrend des Zeichnens
   ausgeblendet. Bewegt, versteckt oder faerbt das Spiel eins davon um,
   faellt es sofort aus dem Stapel und zeichnet sich wieder selbst.

   window.CITY_STAPEL({ THREE, scene }) -> { einrichten, vor, nach, stand } */
(function () {
  'use strict';
  /* ---- Gleiche Ecken zusammenlegen ----
     Die meisten Netze hier sind Dreieck fuer Dreieck geschrieben: jede Ecke
     eines Kastens steht drei- bis sechsmal da, und die Grafikkarte rechnet
     sie jedes Mal neu. Hier zeigt die Dreiecksliste auf die erste gleiche
     Ecke. Orte, Farben und Reihenfolge bleiben, wie sie sind. */
  /* Das laeuft nebenbei, wenige Millisekunden je Bild: alles auf einmal
     hielt den Start auf dem Laptop zwei Sekunden auf. */
  const reihe = []; let jetzt = null;
  function anfang(g, liste) {
    const A = g.attributes, p = A.position; if (!p || p.isInterleavedBufferAttribute || g.morphAttributes && g.morphAttributes.position) return null; const n = p.count; if (n < 24) return null;
    const L = []; for (const k in A) { const a = A[k]; if (a.isInstancedBufferAttribute) continue; if (a.isInterleavedBufferAttribute || a.count < n) return null; const F = a.array; L.push([F instanceof Float32Array ? new Int32Array(F.buffer, F.byteOffset, F.length) : F, a.itemSize]); }
    let gr = 1; while (gr < n * 2) gr *= 2; return { g, L, n, gr, tafel: new Int32Array(gr).fill(-1), auf: new Uint32Array(n), i: 0, weg: 0, liste };
  }
  function stueck(J, bis) {
    const { L, gr, tafel, auf } = J, P = L[0][0], ps = L[0][1], Q = L.length > 1 ? L[1][0] : null, s1 = Q ? L[1][1] : 0; let i = J.i, weg = J.weg;
    for (; i < bis; i++) { let h = Math.imul(P[i * ps], 73856093) ^ Math.imul(P[i * ps + 1], 19349663) ^ Math.imul(P[i * ps + 2], 83492791); for (let j = 0; j < s1; j++) h = Math.imul(h ^ Q[i * s1 + j], 2654435); h ^= h >>> 15; h &= gr - 1;
      for (;;) { const q = tafel[h]; if (q < 0) { tafel[h] = i; auf[i] = i; break; } let gleich = true; for (let l = 0; gleich && l < L.length; l++) { const F = L[l][0], s = L[l][1]; for (let j = 0; j < s; j++) if (F[i * s + j] !== F[q * s + j]) { gleich = false; break; } } if (gleich) { auf[i] = q; weg++; break; } h = (h + 1) & (gr - 1); } }
    J.i = i; J.weg = weg;
  }
  function schluss(T, J) {
    if (J.weg < J.n * .12) return 0; const { g, auf, n } = J;
    if (J.liste) { J.liste(auf); return J.weg; }
    if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) I[i] = auf[I[i]]; g.index.needsUpdate = true; } else g.setIndex(new T.BufferAttribute(n > 65535 ? auf : Uint16Array.from(auf), 1));
    return J.weg;
  }
  window.CITY_DICHT = function (T, g) { if (!g || g.userData.dicht) return 0; g.userData.dicht = true; const J = anfang(g); if (!J) return 0; stueck(J, J.n); return schluss(T, J); };
  /* liste: eigene Dreiecksliste (Stapel), sonst die des Netzes selbst */
  window.CITY_DICHT.spaeter = function (g, liste) { if (g.userData.dicht) return; g.userData.dicht = true; reihe.push([g, liste]); };
  /* Laeuft ein Arbeiter (stufen.js), rechnet er; hier wird nur noch eingesetzt. */
  window.CITY_DICHT.an = function (T, ST) { if (!ST || !ST.geht) return; for (const q of reihe.splice(0)) { const J = anfang(q[0], q[1]); if (J) ST.dicht(J.L, J.n, (r) => { J.weg = r.weg; J.auf = r.auf; schluss(T, J); }); } };
  window.CITY_DICHT.weiter = function (T, ms) { if (!jetzt && !reihe.length) return false; const t = performance.now(); while (performance.now() - t < ms) { if (!jetzt) { const q = reihe.shift(); if (!q) return false; jetzt = anfang(q[0], q[1]); if (!jetzt) continue; } stueck(jetzt, Math.min(jetzt.n, jetzt.i + 1500)); if (jetzt.i >= jetzt.n) { schluss(T, jetzt); jetzt = null; } } return true; };
  window.CITY_STAPEL = function (o) {
    const T = o.THREE, scene = o.scene, KANTE = o.kante || 110, MAX = 4200;
    const glieder = [], knoten = [], stapel = [], bekannt = new WeakSet(), vonKnoten = new Map(), versteckt = [];
    const S = { knoten, glieder2: glieder, glieder: 0, stapel, raus: 0, an: true, ms: 0, grund: {} };
    const V = new T.Vector3(), N = new T.Vector3(), M3 = new T.Matrix3();

    /* Lage eines Knotens merken und vergleichen: Ort, Drehung, Groesse, sichtbar. */
    function merke(k) { const p = k.o.position, q = k.o.quaternion, s = k.o.scale, m = k.m; m[0] = p.x; m[1] = p.y; m[2] = p.z; m[3] = q._x; m[4] = q._y; m[5] = q._z; m[6] = q._w; m[7] = s.x; m[8] = s.y; m[9] = s.z; }
    function gleich(k) { const p = k.o.position, q = k.o.quaternion, s = k.o.scale, m = k.m; return (k.lod || k.o.visible === true) && m[0] === p.x && m[2] === p.z && m[1] === p.y && m[4] === q._y && m[6] === q._w && m[3] === q._x && m[5] === q._z && m[8] === s.y && m[7] === s.x && m[9] === s.z; }

    function art(a) { return a.itemSize + (a.array.constructor === Float32Array ? 'f' : a.normalized ? 'n' : 'i'); }
    function taugt(m) {
      const g = m.geometry, a = g && g.attributes, q = m.material;
      if (m.isSkinnedMesh || m.isInstancedMesh || m.userData.sicht || !a || !a.position || !a.normal || Array.isArray(q) || !q || q.transparent && !/^(Glazing|TreeBranches|TreeFoliage)$/.test(m.name) || q.wireframe) return 'art';
      if (m.children.length || m.renderOrder && m.name !== 'Glazing' || m.layers.mask !== 1 || m.customDepthMaterial && !/^Tree/.test(m.name) || Object.prototype.hasOwnProperty.call(m, 'onBeforeRender') || Object.prototype.hasOwnProperty.call(m, 'onAfterRender') || !m.frustumCulled) return 'schalter';
      if (g.morphAttributes && Object.keys(g.morphAttributes).length || g.drawRange.start || g.drawRange.count !== Infinity) return 'form';
      for (const k in a) if (a[k].isInstancedBufferAttribute || a[k].usage && a[k].usage !== T.StaticDrawUsage || a[k].count !== a.position.count) return 'form';
      if (a.csFenster) return 'scheibe';                      // rechnet mit der Lage im Modell
      if ((g.index ? g.index.count : a.position.count) / 3 > MAX) return 'gross';
      return '';
    }

    /* Schlichte Materialien, die gleich aussehen, zaehlen als eins - jede
       Laterne hat zum Beispiel ihr eigenes Leuchtmittel. Aendert das Spiel
       spaeter Farbe oder Bild, faellt das Teil heraus. */
    const proben = [], beob = new Map();
    function schluessel(m) {
      if (m.name || m.userData && Object.keys(m.userData).length || !/^Mesh(Basic|Lambert|Phong)Material$/.test(m.type) || Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || m.envMap || m.lightMap || m.aoMap || m.alphaMap) return m.uuid;
      return [m.type, m.color.getHex(), m.emissive ? m.emissive.getHex() + '/' + m.emissiveIntensity : '', m.specular ? m.specular.getHex() + '/' + m.shininess : '', m.map ? m.map.uuid : '', m.emissiveMap ? m.emissiveMap.uuid : '', m.normalMap ? m.normalMap.uuid : '', m.specularMap ? m.specularMap.uuid : '', m.side, m.vertexColors, m.flatShading, m.opacity, m.alphaTest, m.fog, m.toneMapped, m.depthWrite, m.depthTest, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.combine, m.blending, m.colorWrite].join('~');
    }
    function farben(m) { const c = m.color, e = m.emissive; return c.r + c.g * 7 + c.b * 53 + (e ? (e.r * 3 + e.g * 11 + e.b * 71) * (1 + m.emissiveIntensity) : 0) + m.opacity * 1009 + (m.map ? m.map.id : 0) + (m.visible ? 0 : 5e6); }

    /* Haus-Nummer im Shader kommt aus modelMatrix[3]; im Stapel steht sie je Ecke. */
    const eigen = new Map();
    function material(m, glas) {
      if (eigen.has(m)) return eigen.get(m);
      let r = m;
      if (m.onBeforeCompile && /modelMatrix\s*(\[\s*3\s*\]|\*\s*fuss)/.test(quelle(m))) {
        r = Object.create(m); r.uuid = T.MathUtils.generateUUID();
        r.onBeforeCompile = function (sh, x) { m.onBeforeCompile.call(this, sh, x); sh.vertexShader = 'attribute vec3 stapelOrt;\n' + sh.vertexShader.replace(/modelMatrix\s*\[\s*3\s*\]\s*\.xz/g, 'stapelOrt.xz').replace(/\(\s*modelMatrix\s*\*\s*fuss\s*\)\.xyz/g, 'stapelOrt'); };
        r.customProgramCacheKey = () => 'stapel-' + m.customProgramCacheKey();
      }
      /* Scheiben vieler Tuerme in einem Netz: ohne Tiefe malte ein ferner Turm seine Fenster ueber den nahen. */
      if (m.transparent && glas) { if (r === m) { r = Object.create(m); r.uuid = T.MathUtils.generateUUID(); } r.depthWrite = true; }
      eigen.set(m, r); return r;
    }
    function quelle(m) { const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>\n#include <project_vertex>\n#include <common>', fragmentShader: '#include <tonemapping_fragment>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <clipping_planes_fragment>' }; try { m.onBeforeCompile(sh, null); } catch (e) { return ''; } return sh.vertexShader; }

    function wert(a, i, k) {
      if (a.isInterleavedBufferAttribute) { const v = a.data.array[i * a.data.stride + a.offset + k]; return a.normalized ? v / teiler(a.data.array) : v; }
      const v = a.array[i * a.itemSize + k]; return a.normalized ? v / teiler(a.array) : v;
    }
    function teiler(f) { return f instanceof Int8Array ? 127 : f instanceof Uint8Array ? 255 : f instanceof Int16Array ? 32767 : f instanceof Uint16Array ? 65535 : 1; }

    /* Viele Teile eines Modells teilen sich eine grosse Eckenliste. */
    const nutzen = new Map(), hausVon = new WeakMap();
    function benutzt(g) {
      if (nutzen.has(g)) return nutzen.get(g); const N0 = g.attributes.position.count; let r = { n: N0, alt: null, neu: null };
      if (g.index) { const neu = new Int32Array(N0).fill(-1), alt = [], I = g.index.array; for (let i = 0; i < I.length; i++) if (neu[I[i]] < 0) { neu[I[i]] = alt.length; alt.push(I[i]); } if (alt.length < N0) r = { n: alt.length, alt: Uint32Array.from(alt), neu }; }
      nutzen.set(g, r); return r;
    }
    function baue(liste, wurzel, weit) {
      const G0 = liste[0].geometry.attributes, namen = Object.keys(G0); let nE = 0, nI = 0;
      const U = liste.map((m) => benutzt(m.geometry)); for (let j = 0; j < liste.length; j++) { const g = liste[j].geometry; nE += U[j].n; nI += g.index ? g.index.count : g.attributes.position.count; }
      const g = new T.BufferGeometry(), feld = {}, mat = material(liste[0].material, liste[0].name === 'Glazing'), ort = mat.onBeforeCompile !== liste[0].material.onBeforeCompile ? new Float32Array(nE * 3) : null;
      /* Liest ein eigener Shader die Eckenfarbe selbst, erwartet er drei Werte statt vier. */
      const f3 = !!liste[0].material.isShaderMaterial || Object.prototype.hasOwnProperty.call(liste[0].material, 'onBeforeCompile') && /\bcolor\b/.test(quelle(liste[0].material));
      for (const k of namen) { const s = G0[k].itemSize;
        if (k === 'position') feld[k] = new T.BufferAttribute(new Float32Array(nE * 3), 3);
        else if (k === 'normal') feld[k] = new T.BufferAttribute(new Int8Array(nE * 4), 4, true);
        else if (k === 'color' && !f3) feld[k] = new T.BufferAttribute(new Uint8Array(nE * 4), 4, true);
        else feld[k] = new T.BufferAttribute(new Float32Array(nE * s), s); }
      const I = new (nE > 65535 ? Uint32Array : Uint16Array)(nI); let e = 0, i = 0; const box = new T.Box3(), P = feld.position.array, Q = feld.normal.array, B = [];
      for (let nr = 0; nr < liste.length; nr++) {
        const m = liste[nr], { n, alt, neu } = U[nr];
        const q = m.geometry, a = q.attributes, w = m.matrixWorld; M3.getNormalMatrix(w); const dreh = w.determinant() < 0, i0 = i;
        for (let j = 0; j < n; j++) {
          const J = alt ? alt[j] : j;
          V.set(wert(a.position, J, 0), wert(a.position, J, 1), wert(a.position, J, 2)).applyMatrix4(w); const z = (e + j) * 3; P[z] = V.x; P[z + 1] = V.y; P[z + 2] = V.z; box.expandByPoint(V);
          N.set(wert(a.normal, J, 0), wert(a.normal, J, 1), wert(a.normal, J, 2)).applyMatrix3(M3).normalize(); const y = (e + j) * 4; Q[y] = Math.round(N.x * 127); Q[y + 1] = Math.round(N.y * 127); Q[y + 2] = Math.round(N.z * 127);
          if (ort) { ort[(e + j) * 3] = w.elements[12]; ort[(e + j) * 3 + 1] = w.elements[13]; ort[(e + j) * 3 + 2] = w.elements[14]; }
        }
        for (const k of namen) { if (k === 'position' || k === 'normal') continue; const z = feld[k].array, s = a[k].itemSize;
          if (k === 'color' && !f3) for (let j = 0; j < n; j++) { for (let c = 0; c < 3; c++) z[(e + j) * 4 + c] = Math.max(0, Math.min(255, Math.round(wert(a[k], alt ? alt[j] : j, c) * 255))); z[(e + j) * 4 + 3] = 255; }
          else for (let j = 0; j < n; j++) for (let c = 0; c < s; c++) z[(e + j) * s + c] = wert(a[k], alt ? alt[j] : j, c); }
        const x = q.index, nn = x ? x.count : n, z0 = (j) => { const r = x ? x.array[j] : j; return neu ? neu[r] : r; }; for (let j = 0; j < nn; j += 3) { const u = z0(j), v = z0(j + 1), t = z0(j + 2); I[i++] = e + u; I[i++] = e + (dreh ? t : v); I[i++] = e + (dreh ? v : t); }
        B.push([i0, i]); e += n;
      }
      for (const k of namen) g.setAttribute(k, feld[k]); if (ort) g.setAttribute('stapelOrt', new T.BufferAttribute(ort, 3));
      g.setIndex(new T.BufferAttribute(I, 1)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere());
      const v = new T.Mesh(g, mat); v.name = 'Stapel · ' + (liste[0].material.name || liste[0].name || 'Teile'); v.userData.sicht = true; v.matrixAutoUpdate = false; v.raycast = () => {};
      if (liste[0].customDepthMaterial) v.customDepthMaterial = liste[0].customDepthMaterial; v.renderOrder = liste[0].renderOrder; v.castShadow = liste[0].castShadow; v.receiveShadow = liste[0].receiveShadow; wurzel.add(v); v.updateMatrixWorld(true);
      const s = { v, I: g.index, n: liste.length, mat: liste[0].material, weit, voll: I.slice(), G: [], vnr: -1, um: false }; stapel.push(s); g.index.setUsage(T.DynamicDrawUsage);
      window.CITY_DICHT.spaeter(g, (auf) => { const q = s.voll; for (let k = 0; k < q.length; k++) q[k] = auf[q[k]]; s.um = true; packe(s); });
      const kiste = (j) => { const q = new T.Box3(), a = B[j][0], b = B[j][1]; for (let i = a; i < b; i++) { const z = I[i] * 3; V.set(P[z], P[z + 1], P[z + 2]); q.expandByPoint(V); } return q; };
      const gemischt = liste.some((m) => m.material !== liste[0].material);
      liste.forEach((m, j) => { const L = m.parent.isLOD ? m.parent : null, G = { m, w: wurzel, ziel: L || m, s, von: B[j][0], bis: B[j][1], mat: m.material, raus: false, kiste: kiste(j), zu: false, k: -1 }; glieder.push(G); s.G.push(G); if (gemischt) { let b = beob.get(m.material); if (!b) { b = { m: m.material, w: farben(m.material), g: [] }; beob.set(m.material, b); proben.push(b); } b.g.push(G); } let k = m; while (k && k !== wurzel) { let K = vonKnoten.get(k); if (!K) { K = { o: k, m: new Float64Array(10), g: [], lod: k === m && !!L || hausVon.get(m) === k }; merke(K); vonKnoten.set(k, K); knoten.push(K); } K.g.push(G); k = k.parent; } });
    }
    // Bei Geometrieänderung nur das betroffene Original wieder einzeln zeichnen.
    S.entnehme224=m=>{
      if(!bekannt.has(m))return;
      for(const G of glieder)if(G.m===m&&!G.raus)wirfRaus(G);
      letzte=null;
    };
    function wirfRaus(G) {
      if (G.raus) return; G.raus = true; S.raus++; G.s.um = true; packe(G.s); if (--G.s.n < 1) G.s.v.visible = false;
    }
    /* Die Dreiecksliste eines Stapels enthaelt nur, was gerade zu sehen sein kann. */
    function packe(s) {
      const a = s.I.array, q = s.voll; let n = 0; for (let i = 0; i < s.G.length; i++) { const G = s.G[i]; if (G.raus || G.zu) continue; const L = G.k >= 0 && s.L ? s.L[G.k] : null, von = L ? L.ab[i] : G.von, l = (L ? L.ab[i + 1] : G.bis) - von; if (l) a.set((L ? L.I : q).subarray(von, von + l), n); n += l; }
      s.um = false; s.v.geometry.setDrawRange(0, n); s.I.updateRange.offset = 0; s.I.updateRange.count = Math.max(3, n); s.I.needsUpdate = true; s.leer = n === 0;
    }
    const FR = new T.Frustum(), FM = new T.Matrix4(), kam = new T.Vector3();
    function verdecke(camera) {
      const O = S.verdeckt; if (!O) return; kam.setFromMatrixPosition(camera.matrixWorld); const ST = S.ST && S.ST.an ? S.ST : null; FR.setFromProjectionMatrix(FM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let um = 0;
      for (const s of stapel) {
        if (s.vnr === O.nr || !s.n || !FR.intersectsSphere(s.v.geometry.boundingSphere)) continue; s.vnr = O.nr; let neu = false;
        for (let i = 0; i < s.G.length; i++) { const G = s.G[i]; if (G.raus) continue; const p = G.kiste.min, q = G.kiste.max, dx = Math.max(p.x - kam.x, 0, kam.x - q.x), dy = Math.max(p.y - kam.y, 0, kam.y - q.y), dz = Math.max(p.z - kam.z, 0, kam.z - q.z), d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          /* Moebel hinter Fenstern: jedes Stueck einzeln ab seiner Entfernung weg, nicht erst mit der ganzen Kachel */
          const zu = !!s.weit && d > s.weit + 3 || O.kasten(G.kiste); if (zu !== G.zu) { G.zu = zu; neu = true; }
          const k = s.L && ST && !zu ? ST.stufe(d) : -1; if (k !== G.k) { G.k = k; if (s.L && !zu) neu = true; } }
        if (neu) { s.um = true; packe(s); um++; }
      }
      S.gepackt = um;
    }

    /* Einfachere Dreieckslisten fuer jedes Glied (stufen.js), gewaehlt nach seiner eigenen Entfernung */
    S.stufen = function (ST) {
      S.ST = ST; if (!ST || !ST.geht) return;
      for (const s of stapel) {
        if (!s.n || !ST.taugt(s.v) || /^Tree/.test(s.G[0].m.name) || s.voll.length < 600) continue; const ab = new Uint32Array(s.G.length + 1); for (let i = 0; i < s.G.length; i++) ab[i + 1] = s.G[i].bis;
        ST.bitte({ g: s.v.geometry, mat: s.mat, I: s.voll, ab, fertig: (r) => { ST.vorher += s.voll.length / 3; ST.nachher += r[r.length - 1].I.length / 3; s.L = r; s.vnr = -1; } });
      }
    };
    /* bis(k): Haeuser, die das Spiel ab einer Entfernung selbst ausblendet (Ladenhaeuser, 170 m).
       Im Stapel uebernimmt das die Entfernung je Glied. */
    S.einrichten = function (ausser, bis) {
      const t0 = performance.now(); scene.updateMatrixWorld(); const topf = new Map(), summe = new Map(), alle = [];
      for (const w of scene.children) {
        if (!w.isGroup || !w.visible || w.children.length < 800 || w.position.lengthSq() || Math.abs(w.quaternion.w) < 1 || w.scale.x !== 1) continue;
        /* Einfache Ein-Aus-Stufen (Moebel hinter Buerofenstern) kommen als
           Ganzes mit; der Stapel verschwindet dann ab derselben Entfernung. */
        const geh = (k, lod, haus) => {
          if (!k.visible && !lod && !(haus && haus.k === k) || ausser && ausser(k)) return;
          if (k.isLOD) { const L = k.levels; if (lod || L.length !== 2 || L[1].object.children.length || !L[0].object.isMesh) return; geh(L[0].object, k, haus); return; }
          if (k.isMesh && !bekannt.has(k)) { const nein = taugt(k); S.grund[nein] = (S.grund[nein] || 0) + 1;
            if (!nein) { bekannt.add(k); const g = k.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); V.copy(g.boundingSphere.center).applyMatrix4(k.matrixWorld);
              const weit = lod ? lod.levels[1].distance : haus ? haus.bis : 0, s = [w.id, schluessel(k.material), +k.castShadow, +k.receiveShadow, k.customDepthMaterial ? k.customDepthMaterial.uuid : '', k.renderOrder, weit, Object.keys(g.attributes).sort().map((n) => n + g.attributes[n].itemSize).join()].join('|');
              alle.push({ k, s, w, weit, x: V.x, z: V.z, n: (g.index ? g.index.count : g.attributes.position.count) / 3 }); if (haus) hausVon.set(k, haus.k); } }
          for (const x of k.children) geh(x, null, haus);
        };
        for (const k of w.children) { const b = bis ? bis(k) : 0; geh(k, null, b ? { k, bis: b } : null); }
      }
      /* Wie gross eine Kachel wird, haengt davon ab, wie viel darin liegt: ein eigener
         Zeichenaufruf kostet so viel wie rund 2000 Dreiecke. Von manchen Hauswaenden lagen
         nur 50 Dreiecke in einer Kachel - und davon zwanzig nebeneinander. */
      for (const e of alle) { let q = summe.get(e.s); if (!q) summe.set(e.s, q = { n: 0, l: [] }); q.n += e.n; q.l.push(e); }
      for (const [s, q] of summe) {
        let kante = KANTE; if (!q.l[0].k.material.transparent || q.l[0].k.name === 'Glazing') for (const k of [KANTE, 165, 330, 1e6]) { kante = k; const da = new Set(q.l.map((e) => Math.floor(e.x / k) + ',' + Math.floor(e.z / k))); if (q.n / da.size >= 3200) break; }
        for (const e of q.l) { const t = s + '|' + Math.floor(e.x / kante) + '|' + Math.floor(e.z / kante); let x = topf.get(t); if (!x) topf.set(t, x = { w: e.w, l: [], weit: e.weit }); x.l.push(e.k); }
      }
      for (const e of topf.values()) { if (e.l.length < 2) { S.einzeln = (S.einzeln || 0) + 1; continue; } let l = [], n = 0; const w = e.w; for (const m of e.l) { l.push(m); n += benutzt(m.geometry).n; if (n > 60000) { baue(l, w, e.weit); l = []; n = 0; } } if (l.length > 1) baue(l, w, e.weit); }
      nutzen.clear(); S.glieder = glieder.length; S.einrichtenMs = Math.round(performance.now() - t0); letzte = null;
    };
    /* ---- Was ganz ausserhalb des Bildes steht, gar nicht erst besuchen ----
       Je Bild ging das Zeichnen durch viertausend Knoten der Stadt, um jeden
       einzeln als "nicht zu sehen" abzuhaken. Hier reicht eine Kugel je Haus.
       Nur feste Teile: bewegt sich eins oder wandert seine Kugel, bleibt es
       kuenftig immer drin. */
    const feste = []; let rund = 0; const F = new T.Frustum(), PM = new T.Matrix4(), KU = new T.Sphere(), A = new T.Vector3();
    const teilBox214=new T.Box3();
    function kugel(k) {
      const b = new T.Box3(); let ok = true;
      k.traverse((x) => { if (!ok) return; if (x.isLight || x.isInstancedMesh || x.isSkinnedMesh || x.isBone || x.userData && x.userData.sicht) { ok = false; return; }
        if (x.isSprite) { A.setFromMatrixPosition(x.matrixWorld); KU.set(A, Math.max(x.scale.x, x.scale.y) + 1); b.union(KU.getBoundingBox(teilBox214)); return; }
        const g = x.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere || !(g.boundingSphere.radius >= 0)) { ok = false; return; }
        if (x.frustumCulled === false) { ok = false; return; } KU.copy(g.boundingSphere).applyMatrix4(x.matrixWorld); b.union(KU.getBoundingBox(teilBox214)); });
      return ok && !b.isEmpty() ? b.getBoundingSphere(new T.Sphere()) : null;
    }
    S.festeSuchen = function () {
      feste.length = 0; for (const w of scene.children) { if (!w.isGroup || w.children.length < 800 || w.position.lengthSq()) continue;
        for (const k of w.children) { if (k.isLOD || !k.children.length && !k.isMesh) continue; const q = kugel(k); if (q && q.radius < 160) feste.push({ k, x: q.center.x, y: q.center.y, z: q.center.z, r: q.radius + 2.5, px: k.position.x, py: k.position.y, pz: k.position.z, rw: k.quaternion._w, sy: k.scale.y }); } }
      S.feste = feste.length;
    };
    S.ausserhalb = 0;
    function festeVor(camera, schatten) {
      if (!feste.length) return; PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); F.setFromProjectionMatrix(PM); const e = camera.matrixWorld.elements, cx = e[12], cz = e[14], P = F.planes; let n = 0;
      /* Reihum nachmessen, ob sich im Innern etwas bewegt hat. */
      for (let i = 0; i < 3; i++) { const f = feste[rund = (rund + 1) % feste.length]; if (f.nie || !f.k.visible) continue; const q = kugel(f.k); if (!q || Math.abs(q.center.x - f.x) + Math.abs(q.center.y - f.y) + Math.abs(q.center.z - f.z) > .6 || q.radius > f.r) f.nie = true; }
      for (let i = 0; i < feste.length; i++) {
        const f = feste[i], k = f.k; if (f.nie || !k.visible) continue; const p = k.position;
        if (p.x !== f.px || p.y !== f.py || p.z !== f.pz || k.quaternion._w !== f.rw || k.scale.y !== f.sy) { f.nie = true; continue; }
        const dx = f.x - cx, dz = f.z - cz, weit = Math.sqrt(dx * dx + dz * dz) - f.r;
        /* Hinter der Nebelgrenze ist alles nur noch Nebelfarbe. */
        if (scene.fog && scene.fog.far > 50 && weit > scene.fog.far) { k.visible = false; versteckt.push(k); n++; continue; }
        if (weit < 12) continue;
        if (schatten && weit < 105) { if (f.wirft === undefined) { f.wirft = f.innen = false; k.traverse((m) => { if (!m.isMesh) return; if (m.userData.nurInnen) f.innen = true; else if (m.castShadow) f.wirft = true; }); } if (f.wirft || S.innen && f.innen) continue; }
        for (let j = 0; j < 6; j++) { const q = P[j], m = q.normal; if (m.x * f.x + m.y * f.y + m.z * f.z + q.constant < -f.r) { k.visible = false; versteckt.push(k); n++; break; } }
      }
      S.ausserhalb = n;
    }
    let letzte = null, haeuser = [], einzeln = [], takt = 0, naheK = []; S.hat = (m) => bekannt.has(m);
    /* Direkt vor dem Zeichnen: pruefen, dann die Originale ausblenden. */
    S.vor = function (camera, schatten) {
      versteckt.length = 0; if (!S.an || !glieder.length) return; const t0 = performance.now();
      if (camera) { kam.setFromMatrixPosition(camera.matrixWorld); verdecke(camera); for (const s of stapel) if (s.weit && s.n) { const b = s.v.geometry.boundingSphere, r = s.weit + b.radius; s.v.visible = b.center.distanceToSquared(kam) < r * r; } const nebel = scene.fog && scene.fog.far > 50 ? scene.fog.far : 1e9; for (const s of stapel) if (s.n && !s.weit) { const b = s.v.geometry.boundingSphere; s.v.visible = Math.hypot(b.center.x - kam.x, b.center.z - kam.z) - b.radius < nebel; } }
      /* Hat sich ein Originalteil bewegt? Naeher als 45 m jedes Bild nachsehen, weiter weg reihum. */
      takt = (takt + 1) & 7; const kx = kam.x, kz = kam.z; let neuNah = false; const pruefe = (k) => { if (!k.fort && !gleich(k)) { k.fort = true; for (const G of k.g) wirfRaus(G); letzte = null; } };
      for (let i = takt; i < knoten.length; i += 8) { const k = knoten[i]; if (k.fort) continue; const e = k.o.matrixWorld.elements, dx = e[12] - kx, dz = e[14] - kz, nah = dx * dx + dz * dz < 2025; if (nah !== k.nah) { k.nah = nah; neuNah = true; } if (!nah) pruefe(k); }
      if (neuNah) naheK = knoten.filter((k) => k.nah && !k.fort); for (let i = 0; i < naheK.length; i++) pruefe(naheK[i]);
      for (let i = 0; i < proben.length; i++) { const b = proben[i]; if (!b.fort && farben(b.m) !== b.w) { b.fort = true; for (const G of b.g) wirfRaus(G); letzte = null; } }
      if (!letzte) {
        letzte = glieder.filter((G) => !G.raus);
        /* Steht ein ganzes Haus im Stapel, reicht es, das Haus auszublenden. */
        const zahl = new Map(); for (const G of letzte) { let k = G.m; while (k.parent !== G.w && k.parent) k = k.parent; G.oben = k; zahl.set(k, (zahl.get(k) || 0) + 1); }
        const ganz = new Set(); for (const [k, z] of zahl) { let n = 0; if (!k.isMesh && !k.isLOD) { k.traverse((x) => { if (x.isMesh || x.isLight || x.isSprite || x.isPoints || x.isLine) n++; }); if (n === z) ganz.add(k); } }
        haeuser = [...ganz]; einzeln = letzte.filter((G) => !ganz.has(G.oben)); S.haeuser = haeuser.length;
      }
      for (let i = 0; i < haeuser.length; i++) if (haeuser[i].visible) { haeuser[i].visible = false; versteckt.push(haeuser[i]); }
      for (let i = takt & 3; i < letzte.length; i += 4) { const G = letzte[i], m = G.m; if (m.material !== G.mat) { wirfRaus(G); letzte = null; break; } }
      if (!letzte) { for (const m of versteckt) m.visible = true; return S.vor(camera, schatten); }
      for (let i = 0; i < einzeln.length; i++) { const z = einzeln[i].ziel; if (!z.visible) continue; z.visible = false; versteckt.push(z); }
      if (camera && schatten !== undefined) festeVor(camera, schatten);
      S.ms = S.ms * .95 + (performance.now() - t0) * .05;
    };
    S.nach = function () { for (let i = 0; i < versteckt.length; i++) versteckt[i].visible = true; versteckt.length = 0; };
    S.schalte = function (an) { S.an = an; for (const s of stapel) s.v.visible = an && s.n > 0; };
    return S;
  };
})();
