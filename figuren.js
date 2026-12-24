/* ====================== Figuren in der Ferne ======================
   Ein Passant besteht aus bis zu zehn Netzen mit eigenem Bild und eigenem
   Knochensatz. Ab rund 15 m sieht man davon nichts mehr, es kostet aber
   weiter zehn Zeichenaufrufe und sechs Knochenlisten je Bild.

   Hier bekommt jede Figur ein zweites, einfaches Netz: alle Teile in
   einem, mit weniger Dreiecken, die Farben stehen in den Ecken. Es haengt
   an denselben Knochen und bewegt sich deshalb genau gleich.
   Autos bekommen dasselbe ohne Knochen.

   window.CITY_FIGUREN({ THREE }) -> { figur(v, d), auto(mesh, d), neuesBild() } */
(function () {
  'use strict';
  window.CITY_FIGUREN = function (o) {
    const T = o.THREE, S = { figuren: 0, autos: 0, ms: 0, an: true, budget: 0 };
    const V = new T.Vector3(), N = new T.Vector3(), M = new T.Matrix4(), M3 = new T.Matrix3(), C = new T.Color();
    const haut = new T.MeshLambertMaterial({ vertexColors: true, skinning: true }); haut.name = 'Figur fern';
    /* Mittlere Stufe: Streifen, Karos und Punkte rechnet der Shader, die Ecken
       tragen beide Stofffarben und die Lage auf dem Kleidungsstueck. */
    const hautFein = new T.MeshLambertMaterial({ vertexColors: true, skinning: true }); hautFein.name = 'Figur mittel';
    hautFein.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 farbeB; attribute vec4 lageM; varying vec4 vFb; varying vec4 vLm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFb = farbeB; vLm = lageM;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFb; varying vec4 vLm;').replace('#include <color_fragment>', `
        { float mu = floor(vFb.a * 8. + .5), y = vLm.y, q = vLm.x, m = 0.;
          if (mu > .5) { float w = fwidth(y) * 1.2 + .001;
            if (mu < 1.5) m = smoothstep(w, -w, abs(y - .60) - .085); else if (mu < 2.5) m = smoothstep(.43 - w * 8., .43 + w * 8., abs(fract(y * 8.) - .5) * 2.);
            else if (mu < 3.5) m = .5 * smoothstep(.40 - w * 7., .40 + w * 7., abs(fract(y * 6.5) - .5) * 2.) + .5 * smoothstep(.40 - w * 9., .40 + w * 9., abs(fract(q * 9.) - .5) * 2.);
            else if (mu < 4.5) m = smoothstep(.62 - w, .62 + w, y); else m = smoothstep(.31, .27, length(fract(vec2(q * 15. + floor(y * 11.) * .5, y * 11.)) - .5)); }
          diffuseColor.rgb *= mix(vColor.rgb, vFb.rgb, m); }`);
    }; hautFein.customProgramCacheKey = () => 'figur-mittel-1';
    const blech = Object.assign(new T.MeshPhongMaterial({ vertexColors: true, shininess: 74, specular: 0x93a7bd }), { defines: { GLANZ_LACK: '' } }); blech.name = 'Auto fern';

    /* ---- Bilder klein lesen ---- */
    const bilder = new Map(), GR = 128;
    function bild(map) {
      if (!map || !map.image || !(map.image.width > 0)) return null; if (bilder.has(map.image)) return bilder.get(map.image);
      let d = null; try { const c = document.createElement('canvas'); c.width = c.height = GR; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(map.image, 0, 0, GR, GR); d = g.getImageData(0, 0, GR, GR).data; } catch (e) { d = null; }
      bilder.set(map.image, d); return d;
    }
    const f = [0, 0, 0, 1];
    function lies(map, u, v) {
      const d = bild(map); if (!d) { f[0] = f[1] = f[2] = .5; f[3] = 1; return; }
      u = u * map.repeat.x + map.offset.x; v = v * map.repeat.y + map.offset.y; u -= Math.floor(u); v -= Math.floor(v); if (map.flipY) v = 1 - v;
      const k = (Math.min(GR - 1, Math.floor(v * GR)) * GR + Math.min(GR - 1, Math.floor(u * GR))) * 4; f[0] = d[k] / 255; f[1] = d[k + 1] / 255; f[2] = d[k + 2] / 255; f[3] = d[k + 3] / 255;
      if (map.encoding === T.sRGBEncoding) for (let i = 0; i < 3; i++) f[i] = Math.pow(f[i], 2.2);
    }
    const weich = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bruch = (x) => x - Math.floor(x);
    /* Dieselbe Rechnung wie der Stoff-Shader in passanten.js. */
    const f2 = [0, 0, 0, 0], lm = [0, 0, 0];
    function stoff(U, x, y, z, fein) {
      const [r, g, b] = f, l = r * .3 + g * .59 + b * .11, mx = Math.max(r, g, b), mn = Math.min(r, g, b), A = U.uFa.value, B = U.uFb.value, H = U.uHautF.value, K = U.uFc.value, m0 = U.uKMin.value, gr = U.uKGr.value;
      const q = (x - m0.x) / gr.x, Y = (y - m0.y) / gr.y, mu = U.uMuster.value; let m = 0; if (fein) { lm[0] = q; lm[1] = Y; lm[2] = (z - m0.z) / (gr.z || 1); f2[3] = mu; } else
      if (mu === 1) m = weich(.02, 0, Math.abs(Y - .60) - .085); else if (mu === 2) m = weich(.40, .46, Math.abs(bruch(Y * 8) - .5) * 2); else if (mu === 3) m = .5 * weich(.36, .44, Math.abs(bruch(Y * 6.5) - .5) * 2) + .5 * weich(.36, .44, Math.abs(bruch(q * 9) - .5) * 2); else if (mu === 4) m = weich(.615, .625, Y);
      let G0 = A.r + (B.r - A.r) * m, G1 = A.g + (B.g - A.g) * m, G2 = A.b + (B.b - A.b) * m; if (Y < U.uHose.value) { const s = Y < .065 ? .45 : 1; G0 = K.r * s; G1 = K.g * s; G2 = K.b * s; }
      const h = Math.max(.25, Math.min(1.5, l / U.uMittel.value)), ha = U.uMaske.value && mn <= b + .001 && g <= r && b <= g ? weich(.02, .06, mx - mn) : 0;
      if (fein) { const unten = Y < U.uHose.value; f2[0] = (unten ? G0 : B.r) * h * (1 - ha) + r * H.r * ha; f2[1] = (unten ? G1 : B.g) * h * (1 - ha) + g * H.g * ha; f2[2] = (unten ? G2 : B.b) * h * (1 - ha) + b * H.b * ha; }
      f[0] = G0 * h * (1 - ha) + r * H.r * ha; f[1] = G1 * h * (1 - ha) + g * H.g * ha; f[2] = G2 * h * (1 - ha) + b * H.b * ha;
    }
    const teilt = (x) => x instanceof Int8Array ? 127 : x instanceof Uint8Array ? 255 : x instanceof Int16Array ? 32767 : x instanceof Uint16Array ? 65535 : 1;
    const wert = (a, i, k) => { const F = a.isInterleavedBufferAttribute ? a.data.array : a.array, v = a.isInterleavedBufferAttribute ? F[i * a.data.stride + a.offset + k] : F[i * a.itemSize + k]; return a.normalized ? v / teilt(F) : v; };

    /* ---- Vereinfachen: Ecken in Wuerfel, je Wuerfel eine ---- */
    const einfach = new Map();
    function grob(g, mat, kante, lage, durch) {
      const key = g.uuid + '|' + kante.toFixed(4) + (lage ? '|' + mat.elements.map((x) => x.toFixed(3)).join() : ''); if (einfach.has(key)) return einfach.get(key);
      const p = g.attributes.position, n = p.count, nr = new Int32Array(n), w = new Map(), alt = [], neu = [], I = g.index ? g.index.array : null, m = I ? I.length : n, da = new Set(), aus = [];
      const ecke = (i) => { if (nr[i]) return nr[i] - 1; V.set(wert(p, i, 0), wert(p, i, 1), wert(p, i, 2)); if (mat) V.applyMatrix4(mat); const k = (Math.round(V.x / kante) + 512) * 1048576 + (Math.round(V.y / kante) + 512) * 1024 + Math.round(V.z / kante) + 512; let q = w.get(k); if (q === undefined) { q = alt.length; w.set(k, q); alt.push(i); neu.push(V.x, V.y, V.z); } nr[i] = q + 1; return q; };
      /* Haarkarten: was im Bild durchsichtig ist, faellt weg. */
      const uv = durch && g.attributes.uv, alfa = (i) => { lies(durch, wert(uv, i, 0), wert(uv, i, 1)); return f[3]; };
      for (let i = 0; i < m; i += 3) { if (uv) { const x = I ? I[i] : i, y = I ? I[i + 1] : i + 1, z = I ? I[i + 2] : i + 2; if (alfa(x) + alfa(y) + alfa(z) < 1.5) continue; } const a = ecke(I ? I[i] : i), b = ecke(I ? I[i + 1] : i + 1), c = ecke(I ? I[i + 2] : i + 2); if (a === b || b === c || a === c) continue; const k = a < b && a < c ? a * 1e10 + b * 1e5 + c : b < c ? b * 1e10 + c * 1e5 + a : c * 1e10 + a * 1e5 + b; if (da.has(k)) continue; da.add(k); aus.push(a, b, c); }
      const r = { alt, ort: neu, index: aus }; einfach.set(key, r); return r;
    }
    function farbeVon(m, g, i, fein) {
      let bunt = false; f2[3] = 0;
      const c = m.color || C.set(0xffffff), vc = m.vertexColors && g.attributes.color, uv = g.attributes.uv;
      if (m.map && uv) { lies(m.map, wert(uv, i, 0), wert(uv, i, 1)); const U = m.userData && m.userData.passantU; if (U) { const p = g.attributes.position; stoff(U, wert(p, i, 0), wert(p, i, 1), wert(p, i, 2), fein); bunt = !!fein; } } else f[0] = f[1] = f[2] = 1;
      if (!bunt) { f2[0] = f[0]; f2[1] = f[1]; f2[2] = f[2]; } f2[0] *= c.r; f2[1] *= c.g; f2[2] *= c.b;
      f[0] *= c.r; f[1] *= c.g; f[2] *= c.b; if (vc) { f[0] *= wert(vc, i, 0); f[1] *= wert(vc, i, 1); f[2] *= wert(vc, i, 2); }
    }

    /* ---- Figur mit Knochen ---- */
    /* fein: mittlere Stufe fuer 6 bis 15 m - ein Netz statt zehn, 1,5 cm genau, am Kopf 1 cm */
    function baueFigur(v, fein) {
      const teile = [], lose = [], root = v.root; root.updateMatrixWorld(true);
      root.traverse((m) => { if (!m.isMesh || m.userData.figurFern) return; if (m.isSkinnedMesh) teile.push(m); else lose.push(m); });
      if (!teile.length || teile.some((m) => Array.isArray(m.material))) return null;
      const knochen = [], invers = [], platz = new Map(), schluessel = (b, i) => b.uuid + i.elements.map((x) => x.toFixed(3)).join();
      const holeB = (b, i) => { const k = schluessel(b, i); let n = platz.get(k); if (n === undefined) { n = knochen.length; platz.set(k, n); knochen.push(b); invers.push(i.clone()); } return n; };
      /* Massstab: Hoehe der Figur in der Bindelage */
      let y0 = 1e9, y1 = -1e9; for (const m of teile) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(m.bindMatrix), a = b.max.clone().sub(b.min); y0 = Math.min(y0, b.min.y); y1 = Math.max(y1, b.max.y); S.achse = a; }
      const mass = Math.max(y1 - y0, .001), kante = mass * (fein ? .0088 : .024), P = [], Q = [], F = [], FB = [], LM = [], BI = [], BW = [], I = [], ersteB = new Map();
      for (const m of teile) {
        if (/lash/i.test(m.name) || !m.visible) continue; const g = m.geometry, a = g.attributes, r = grob(g, m.bindMatrix, fein && /hair|body$|head/i.test(m.name) ? kante * .72 : kante, false, m.material.transparent || m.material.alphaTest ? m.material.map : null), e = P.length / 3, sk = m.skeleton; M3.getNormalMatrix(m.bindMatrix);
        const nr = sk.bones.map((b, i) => b ? holeB(b, sk.boneInverses[i]) : 0);
        for (let j = 0; j < r.alt.length; j++) { const i = r.alt[j]; P.push(r.ort[j * 3], r.ort[j * 3 + 1], r.ort[j * 3 + 2]); N.set(wert(a.normal, i, 0), wert(a.normal, i, 1), wert(a.normal, i, 2)).applyMatrix3(M3).normalize(); Q.push(N.x, N.y, N.z);
          farbeVon(m.material, g, i, fein); F.push(f[0], f[1], f[2]); if (fein) { FB.push(f2[0], f2[1], f2[2], f2[3] / 8); LM.push(lm[0], lm[1], lm[2]); } for (let k = 0; k < 4; k++) { BI.push(nr[wert(a.skinIndex, i, k)] || 0); BW.push(wert(a.skinWeight, i, k)); } }
        for (const i of r.index) I.push(e + i);
        sk.bones.forEach((b, i) => { if (b && !ersteB.has(b)) ersteB.set(b, sk.boneInverses[i]); });
      }
      for (const m of lose) {
        let b = m.parent, da = m.visible; const kette = [m]; while (b && !b.isBone && b !== root) { if (!b.visible) da = false; kette.push(b); b = b.parent; } if (!da) continue; if (!b || !b.isBone || !ersteB.has(b) || !m.geometry.attributes.normal || Array.isArray(m.material) || m.material.transparent || !m.visible || m.isInstancedMesh) continue;
        /* In der Bindelage: Knochen zurueckgedreht, dann das Teil daran */
        const inv = ersteB.get(b), nb = holeB(b, inv); M.copy(inv).invert(); for (let i = kette.length - 1; i >= 0; i--) M.multiply(kette[i].matrix); const w = M.clone(); M3.getNormalMatrix(w);
        const g = m.geometry, a = g.attributes, e = P.length / 3, r = grob(g, w, fein ? kante * 1.1 : kante * .7, true); for (let j = 0; j < r.alt.length; j++) { const i = r.alt[j]; P.push(r.ort[j * 3], r.ort[j * 3 + 1], r.ort[j * 3 + 2]); N.set(wert(a.normal, i, 0), wert(a.normal, i, 1), wert(a.normal, i, 2)).applyMatrix3(M3).normalize(); Q.push(N.x, N.y, N.z); farbeVon(m.material, g, i); F.push(f[0], f[1], f[2]); if (fein) { FB.push(f[0], f[1], f[2], 0); LM.push(0, 0, 0); } BI.push(nb, 0, 0, 0); BW.push(1, 0, 0, 0); }
        for (const i of r.index) I.push(e + i);
      }
      if (!I.length || knochen.length > 250) return null;
      const g = new T.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
      const q8 = new Int8Array(n * 4), c8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { q8[i * 4 + k] = Math.round(Q[i * 3 + k] * 127); c8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(F[i * 3 + k] * 255))); } for (let i = 0; i < n; i++) c8[i * 4 + 3] = 255;
      g.setAttribute('normal', new T.BufferAttribute(q8, 4, true)); g.setAttribute('color', new T.BufferAttribute(c8, 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(BI), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(BW), 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(I), 1));
      if (fein) { const b8 = new Uint8Array(n * 4), l8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) b8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(FB[i * 4 + k] * 255))); for (let k = 0; k < 3; k++) l8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(LM[i * 3 + k] * 255))); } g.setAttribute('farbeB', new T.BufferAttribute(b8, 4, true)); g.setAttribute('lageM', new T.BufferAttribute(l8, 4, true)); }
      const x = new T.SkinnedMesh(g, fein ? hautFein : haut); x.name = 'Figur · fern'; x.userData.figurFern = true; x.frustumCulled = false; x.receiveShadow = false; x.castShadow = teile[0].castShadow; x.raycast = () => {};
      gruppe.add(x); x.bind(new T.Skeleton(knochen, invers), new T.Matrix4()); x.bindMode = 'eigen'; x.matrixAutoUpdate = false; x.visible = false;
      const sk = x.skeleton, neu = sk.update; let schmutz = true; sk.update = function () { if (schmutz) { neu.call(sk); schmutz = false; } };
      x.receiveShadow = !!fein; const huefte = knochen.find((b) => !b.parent || !b.parent.isBone) || knochen[0], probe = [huefte, ...knochen.filter((b) => /(left|right)(upleg|arm)$|spine1$|head$/i.test(b.name))].slice(0, 7);
      S.figuren++; let stand = NaN;
      /* Knochen nachziehen, wenn sich die Haltung geaendert hat */
      const zieh = () => { let s = 0; for (let i = 0; i < probe.length; i++) s += pruef(probe[i]) * (i + 1); root.updateMatrix(); if (root.parent) root.matrixWorld.multiplyMatrices(root.parent.matrixWorld, root.matrix); else root.matrixWorld.copy(root.matrix); if (s === stand) return; stand = s;
        o.lauf(root, true); x.bindMatrixInverse.copy(root.matrixWorld).invert(); schmutz = true; };
      return { x, zieh, an: false, dreiecke: I.length / 3 };
    }
    /* Die fernen Netze haengen in einer eigenen Gruppe. Waehrend des Zeichnens
       ist die echte Figur ganz ausgeblendet, three.js besucht sie also nicht.
       Ihre Knochen rechnen nur, wenn sie sich bewegt haben; sonst faehrt das
       Netz starr mit der Figur mit. */
    const gruppe = new T.Group(); gruppe.name = 'Ferne'; gruppe.matrixAutoUpdate = false; const jetzt = []; let zahl = 0;
    S.beginn = function () { for (let i = 0; i < jetzt.length; i++) jetzt[i].visible = false; jetzt.length = 0; zahl++; if (!gruppe.parent) o.scene.add(gruppe); };
    S.ende = function () { for (let i = 0; i < S.versteckt.length; i++) S.versteckt[i].visible = true; S.versteckt.length = 0; };
    S.versteckt = [];
    S.weg = function (r) { if (r.visible) { r.visible = false; S.versteckt.push(r); } };
    function zeige(x, r) { x.visible = true; x.matrixWorld.copy(r.matrixWorld); jetzt.push(x); r.visible = false; S.versteckt.push(r); }
    const pruef = (b) => { const q = b.quaternion; return q._x + q._y * 3 + q._z * 7 + q._w * 13 + b.position.y; };
    const figs = new WeakMap(), mitte = new WeakMap();
    /* d: Abstand zur Kamera; ab: ab hier einfach; schatten: bis hier mit Schatten */
    S.figur = function (v, d, ab, schatten, nah) {
      if (nah && S.an && S.zwang === undefined && d <= ab && d > nah - 1.2) {
        let e = mitte.get(v); if (e && e.nie || d <= (e && e.an ? nah - 1.2 : nah)) { if (e) e.an = false; }
        else {
          if (!e && S.budget > 0) { const t = performance.now(); S.budget--; e = baueFigur(v, true) || { nie: true }; mitte.set(v, e); S.ms += performance.now() - t; S.mittel = (S.mittel || 0) + 1; }
          if (e && !e.nie) { const f = figs.get(v); if (f && d > (f.an ? ab - 1.6 : ab)) { /* faellt durch zur Ferne */ } else { if (f) f.an = false; e.an = true; e.zieh(); e.x.castShadow = d < schatten; zeige(e.x, v.root); return true; } }
        }
      }
      let e = figs.get(v); const weit = S.zwang !== undefined ? S.zwang : S.an && d > (e && e.an ? ab - 1.6 : ab);
      if (!e) { if (!weit || S.budget <= 0) return false; const t = performance.now(); S.budget--; e = baueFigur(v) || { nie: true }; figs.set(v, e); S.ms += performance.now() - t; }
      if (e.nie) return false;
      e.an = weit; if (!weit) return false;
      e.zieh(); e.x.castShadow = d < schatten; zeige(e.x, v.root); return true;
    };
    /* Neue Kleider oder neues Zeug: beim naechsten Mal neu bauen. */
    S.vergiss = function (v) { const n = mitte.get(v); mitte.delete(v); if (n && !n.nie) { gruppe.remove(n.x); n.x.geometry.dispose(); n.x.skeleton.dispose(); } const e = figs.get(v); figs.delete(v); if (!e || e.nie) return; gruppe.remove(e.x); e.x.geometry.dispose(); e.x.skeleton.dispose(); S.figuren--; };

    /* ---- Auto ---- */
    const autos = new WeakMap();
    /* Hat das Teil eine eigene einfache Form, wird sie unveraendert uebernommen. */
    function ganz(g, L) { const p = g.attributes.position, n = p.count, alt = [], ort = [], I = g.index ? g.index.array : null, index = []; for (let i = 0; i < n; i++) { alt.push(i); V.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(L); ort.push(V.x, V.y, V.z); } for (let i = 0, m = I ? I.length : n; i < m; i++) index.push(I ? I[i] : i); return { alt, ort, index }; }
    function baueAuto(w) {
      const teile = []; w.updateMatrixWorld(true); const inv = new T.Matrix4().copy(w.matrixWorld).invert();
      const geh = (m) => { if (!m.visible) return; if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !Array.isArray(m.material) && m.geometry.attributes.normal && !m.userData.figurFern) teile.push(m); for (const k of m.children) geh(k); }; for (const k of w.children) geh(k);
      if (teile.length < 3) return null; const P = [], Q = [], F = [], I = [];
      for (const m of teile) { M.multiplyMatrices(inv, m.matrixWorld); const L = M.clone(); M3.getNormalMatrix(L); const fertig = m.geometry.userData.fernForm, g = fertig || m.geometry, a = g.attributes, e = P.length / 3, glas = m.material.transparent, r = fertig ? ganz(g, L) : grob(g, L, /window|glas/i.test(m.name) ? .02 : .085, true);
        for (let j = 0; j < r.alt.length; j++) { const i = r.alt[j]; P.push(r.ort[j * 3], r.ort[j * 3 + 1], r.ort[j * 3 + 2]); N.set(wert(a.normal, i, 0), wert(a.normal, i, 1), wert(a.normal, i, 2)).applyMatrix3(M3).normalize(); Q.push(N.x, N.y, N.z); farbeVon(m.material, g, i); if (glas) { f[0] = .10; f[1] = .13; f[2] = .16; } F.push(f[0], f[1], f[2]); }
        for (const i of r.index) I.push(e + i); }
      const g = new T.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(Q), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(F), 3)); g.setIndex(new T.BufferAttribute(new (n > 65535 ? Uint32Array : Uint16Array)(I), 1)); g.computeBoundingSphere();
      const x = new T.Mesh(g, blech); x.name = 'Auto · fern'; x.userData.figurFern = true; x.castShadow = true; x.receiveShadow = false; x.raycast = () => {}; x.matrixAutoUpdate = false; x.visible = false; gruppe.add(x); S.autos++; return { x, an: false };
    }
    S.auto = function (w, d, ab) {
      let e = autos.get(w); const weit = S.zwang !== undefined ? S.zwang && ab < 1e8 : S.an && d > (e && e.an ? ab - 2 : ab);
      if (!e) { if (!weit || S.budget <= 0) return false; const t = performance.now(); S.budget--; e = baueAuto(w) || { nie: true }; autos.set(w, e); S.ms += performance.now() - t; }
      if (e.nie) return false;
      e.an = weit; if (!weit) return false; w.updateMatrix(); if (w.parent) w.matrixWorld.multiplyMatrices(w.parent.matrixWorld, w.matrix); else w.matrixWorld.copy(w.matrix); zeige(e.x, w); return true;
    };
    S.autoVergiss = function (w) { const e = autos.get(w); if (e && !e.nie) { gruppe.remove(e.x); e.x.geometry.dispose(); S.autos--; } autos.delete(w); };

    /* ---- Knochen beim Zeichnen ueberspringen ----
       three.js geht vor jedem Bild durch alle sichtbaren Knoten, auch durch
       65 Knochen je Figur, an denen nichts zum Zeichnen haengt. */
    const B = T.Bone.prototype, normalAdd = T.Object3D.prototype.add;
    B.add = function () { const r = normalAdd.apply(this, arguments); for (let i = 0; i < arguments.length; i++) if (arguments[i] && !arguments[i].isBone) { let k = this; while (k && k.isBone) { k.visible = true; k = k.parent; } } return r; };
    S.knochen = function (root) { const geh = (b) => { let netz = !!(b.isMesh || b.isLight || b.isSprite); for (const k of b.children) if (geh(k)) netz = true; if (b.isBone) b.visible = netz; return netz; }; geh(root); };
    return S;
  };
})();
