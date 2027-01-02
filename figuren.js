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
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 farbeB; attribute vec4 farbeC; attribute vec4 lageM; varying vec4 vFb; varying vec4 vLm; varying vec4 vFc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFb = farbeB; vLm = lageM; vFc = farbeC;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFb; varying vec4 vLm; varying vec4 vFc;').replace('#include <color_fragment>', `
        { float mu = floor(vFb.a * 8. + .5), y = vLm.y, q = vLm.x * 2., m = 0.;
          if (mu > .5) { float w = fwidth(y) * 1.2 + .001;
            if (mu < 1.5) m = smoothstep(w, -w, abs(y - .60) - .085); else if (mu < 2.5) m = smoothstep(.43 - w * 8., .43 + w * 8., abs(fract(y * 8.) - .5) * 2.);
            else if (mu < 3.5) m = .5 * smoothstep(.40 - w * 7., .40 + w * 7., abs(fract(y * 6.5) - .5) * 2.) + .5 * smoothstep(.40 - w * 9., .40 + w * 9., abs(fract(q * 9.) - .5) * 2.);
            else if (mu < 4.5) m = smoothstep(.62 - w, .62 + w, y); else if(mu < 5.5) m = smoothstep(.31, .27, length(fract(vec2(q * 15. + floor(y * 11.) * .5, y * 11.)) - .5));
            else if(mu>5.5) m = mu<6.5 ? 1.-smoothstep(.032,.046,abs(abs(y-.46)-.092)) : smoothstep(.47,.49,y-abs(q-.5)*.8); }
          /* Hosenbund: die Ecken sagen nur, ob dort Hose ist. Die Grenze liegt
             scharf in der Mitte dazwischen, sonst verlief das Hemd in die Hose. */
          float bw = fwidth(vFc.a) * .7 + .001, bund = smoothstep(.5 - bw, .5 + bw, vFc.a);
          diffuseColor.rgb *= mix(mix(vColor.rgb, vFb.rgb, m), vFc.rgb / max(vFc.a, .5), vFc.a > .001 ? bund : 0.); }`);
    }; hautFein.customProgramCacheKey = () => 'figur-mittel-3';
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
    const f2 = [0, 0, 0, 0], f3 = [0, 0, 0, 0], lm = [0, 0, 0];
    function stoff(U, x, y, z, fein) {
      const [r, g, b] = f, l = r * .3 + g * .59 + b * .11, mx = Math.max(r, g, b), mn = Math.min(r, g, b), A = U.uFa.value, B = U.uFb.value, H = U.uHautF.value, K = U.uFc.value, m0 = U.uKMin.value, gr = U.uKGr.value, ganz = U.uMaske.value > .5;
      const W = U.uArm && U.uArm.value; if (W && W.x > 0 && Math.abs(x) > W.x) { const mr = (Math.abs(x) - W.x) * W.z + (y - W.y) * W.w; if (mr > 0) y = W.y - mr; } if (U.uEigen && U.uEigen.value && !fein && (mx - mn) / Math.max(mx, .08) > .105) return;      // eigene Farbe (Sohle, Krawatte) bleibt
      let q = (x - m0.x) / gr.x, Y = (y - m0.y) / gr.y, m = 0; const y0 = Y, mu = U.uMuster.value; if (ganz) { Y = (Y - .56) * 3.4; q *= 1.9; }
      if (fein) { lm[0] = q * .5; lm[1] = Math.max(0, Math.min(1, Y)); lm[2] = (z - m0.z) / (gr.z || 1); f2[3] = mu; } else
      if (mu === 1) m = weich(.02, 0, Math.abs(Y - .60) - .085); else if (mu === 2) m = weich(.40, .46, Math.abs(bruch(Y * 8) - .5) * 2); else if (mu === 3) m = .5 * weich(.36, .44, Math.abs(bruch(Y * 6.5) - .5) * 2) + .5 * weich(.36, .44, Math.abs(bruch(q * 9) - .5) * 2); else if (mu === 4) m = weich(.615, .625, Y);
      else if(mu===6)m=1-weich(.032,.046,Math.abs(Math.abs(Y-.46)-.092));
      else if(mu===7)m=weich(.47,.49,Y-Math.abs(q-.5)*.8);
      const unten = ganz && b < r + .035, s = y0 < .065 ? .45 : 1, ha = ganz && mn <= b + .001 && g <= r && b <= g ? weich(.02, .06, mx - mn) : 0;
      /* getragener Stoff: etwas grauer als der Farbton, Falten aus der Helligkeit des Bildes */
      const ton = (R, G, L, mit, aus) => { const d = R * .3 + G * .59 + L * .11, h = Math.max(.25, Math.min(1.5, l / mit)) * .94 * (1 - ha); aus[0] = (d + (R - d) * .74) * h + r * H.r * ha; aus[1] = (d + (G - d) * .74) * h + g * H.g * ha; aus[2] = (d + (L - d) * .74) * h + b * H.b * ha; };
      const mo = ganz ? .55 : U.uMittel.value;
      if (fein) { ton(B.r, B.g, B.b, mo, f2); ton(K.r * s, K.g * s, K.b * s, .20, f3); f3[3] = unten ? 1 : 0; ton(A.r, A.g, A.b, mo, f); }
      else if (unten) ton(K.r * s, K.g * s, K.b * s, .20, f);
      else ton(A.r + (B.r - A.r) * m, A.g + (B.g - A.g) * m, A.b + (B.b - A.b) * m, mo, f);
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
      let bunt = false; f2[3] = 0; f3[3] = 0;
      const c = m.color || C.set(0xffffff), vc = m.vertexColors && g.attributes.color, uv = g.attributes.uv;
      if (m.map && uv) { lies(m.map, wert(uv, i, 0), wert(uv, i, 1)); const U = m.userData && m.userData.passantU; if (U) { const p = g.attributes.position; stoff(U, wert(p, i, 0), wert(p, i, 1), wert(p, i, 2), fein); bunt = !!fein; } } else f[0] = f[1] = f[2] = 1;
      if (!bunt) { f2[0] = f3[0] = f[0]; f2[1] = f3[1] = f[1]; f2[2] = f3[2] = f[2]; } f2[0] *= c.r; f2[1] *= c.g; f2[2] *= c.b; f3[0] *= c.r; f3[1] *= c.g; f3[2] *= c.b;
      f[0] *= c.r; f[1] *= c.g; f[2] *= c.b; if (vc) { f[0] *= wert(vc, i, 0); f[1] *= wert(vc, i, 1); f[2] *= wert(vc, i, 2); }
    }

    /* ---- Figur mit Knochen ---- */
    /* fein: mittlere Stufe fuer 6 bis 15 m - ein Netz statt zehn, 1,5 cm genau, am Kopf 1 cm */
    function baueFigur(v, fein) {
      const teile = [], lose = [], root = v.root; root.updateMatrixWorld(true);
      /* Was jemand in der Hand haelt (Schirm, Handy, Becher, Tuete), bleibt
         draussen: es bewegt sich gegen die Hand und kommt und geht. Mit
         eingebacken stand der Schirm waagerecht ab und blieb nach dem Regen. */
      const geh = (m) => { if (m.userData.lose) return; if (m.isMesh && !m.userData.figurFern) { if (m.isSkinnedMesh) teile.push(m); else lose.push(m); } for (const k of m.children) geh(k); }; geh(root);
      if (!teile.length || teile.some((m) => Array.isArray(m.material))) return null;
      /* Bild noch nicht geladen: spaeter noch einmal, sonst bliebe es grau. */
      for (const m of teile) if (m.visible && m.material.map && !(m.material.map.image && m.material.map.image.width > 0)) return undefined;
      const schalt = []; for (const m of teile.concat(lose)) for (let k = m; k && k !== root; k = k.parent) if (!k.isBone && !schalt.includes(k)) schalt.push(k);
      const knochen = [], invers = [], platz = new Map(), schluessel = (b, i) => b.uuid + i.elements.map((x) => x.toFixed(3)).join();
      const holeB = (b, i) => { const k = schluessel(b, i); let n = platz.get(k); if (n === undefined) { n = knochen.length; platz.set(k, n); knochen.push(b); invers.push(i.clone()); } return n; };
      /* Massstab: Hoehe der Figur in der Bindelage */
      let y0 = 1e9, y1 = -1e9; for (const m of teile) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(m.bindMatrix), a = b.max.clone().sub(b.min); y0 = Math.min(y0, b.min.y); y1 = Math.max(y1, b.max.y); S.achse = a; }
      /* Zweiseitige Stoffe (Rock, Schal, Tasche) zeichnet das Original von innen
         und aussen, dieses Netz nur von aussen. Ihre Flaechen lagen zum Teil
         verkehrt herum, und vom Rock fehlte die Vorderseite: nach der Richtung
         der Ecken ausrichten, beim Rock die Innenseite dazu. */
      const flaechen = (r, m, e) => {
        const L = r.index, zwei = m.material.side !== T.FrontSide, rock = /Rock/.test(m.name);
        for (let t = 0; t < L.length; t += 3) {
          let a = L[t] + e, b = L[t + 1] + e, c = L[t + 2] + e;
          if (zwei) { const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, k = a * 3, l = b * 3, q = c * 3;
            if (nx * (Q[k] + Q[l] + Q[q]) + ny * (Q[k + 1] + Q[l + 1] + Q[q + 1]) + nz * (Q[k + 2] + Q[l + 2] + Q[q + 2]) < 0) { const x = b; b = c; c = x; } }
          I.push(a, b, c); if (rock) I.push(a, c, b);
        }
      };
      const mass = Math.max(y1 - y0, .001), kante = mass * (fein ? .0088 : .024), P = [], Q = [], F = [], FB = [], FC = [], LM = [], BI = [], BW = [], I = [], ersteB = new Map();
      for (const m of teile) {
        if (/lash/i.test(m.name) || !m.visible) continue; const g = m.geometry, a = g.attributes, r = grob(g, m.bindMatrix, fein && /hair|body$|head/i.test(m.name) ? kante * .72 : kante, false, m.material.transparent || m.material.alphaTest ? m.material.map : null), e = P.length / 3, sk = m.skeleton; M3.getNormalMatrix(m.bindMatrix);
        const nr = sk.bones.map((b, i) => b ? holeB(b, sk.boneInverses[i]) : 0);
        for (let j = 0; j < r.alt.length; j++) { const i = r.alt[j]; P.push(r.ort[j * 3], r.ort[j * 3 + 1], r.ort[j * 3 + 2]); N.set(wert(a.normal, i, 0), wert(a.normal, i, 1), wert(a.normal, i, 2)).applyMatrix3(M3).normalize(); Q.push(N.x, N.y, N.z);
          farbeVon(m.material, g, i, fein); F.push(f[0], f[1], f[2]); if (fein) { FB.push(f2[0], f2[1], f2[2], f2[3] / 8); LM.push(lm[0], lm[1], lm[2]); FC.push(f3[0], f3[1], f3[2], f3[3]); } for (let k = 0; k < 4; k++) { BI.push(nr[wert(a.skinIndex, i, k)] || 0); BW.push(wert(a.skinWeight, i, k)); } }
        flaechen(r, m, e);
        sk.bones.forEach((b, i) => { if (b && !ersteB.has(b)) ersteB.set(b, sk.boneInverses[i]); });
      }
      for (const m of lose) {
        let b = m.parent, da = m.visible; const kette = [m]; while (b && !b.isBone && b !== root) { if (!b.visible) da = false; kette.push(b); b = b.parent; } if (!da) continue; if (!b || !b.isBone || !ersteB.has(b) || !m.geometry.attributes.normal || Array.isArray(m.material) || m.material.transparent || !m.visible || m.isInstancedMesh) continue;
        /* In der Bindelage: Knochen zurueckgedreht, dann das Teil daran */
        const inv = ersteB.get(b), nb = holeB(b, inv); M.copy(inv).invert(); for (let i = kette.length - 1; i >= 0; i--) M.multiply(kette[i].matrix); const w = M.clone(); M3.getNormalMatrix(w);
        const g = m.geometry, a = g.attributes, e = P.length / 3, r = grob(g, w, fein ? kante * 1.1 : kante * .7, true); for (let j = 0; j < r.alt.length; j++) { const i = r.alt[j]; P.push(r.ort[j * 3], r.ort[j * 3 + 1], r.ort[j * 3 + 2]); N.set(wert(a.normal, i, 0), wert(a.normal, i, 1), wert(a.normal, i, 2)).applyMatrix3(M3).normalize(); Q.push(N.x, N.y, N.z); farbeVon(m.material, g, i); F.push(f[0], f[1], f[2]); if (fein) { FB.push(f[0], f[1], f[2], 0); LM.push(0, 0, 0); FC.push(0, 0, 0, 0); } BI.push(nb, 0, 0, 0); BW.push(1, 0, 0, 0); }
        flaechen(r, m, e);
      }
      if (!I.length || knochen.length > 250) return null;
      const g = new T.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
      const q8 = new Int8Array(n * 4), c8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { q8[i * 4 + k] = Math.round(Q[i * 3 + k] * 127); c8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(F[i * 3 + k] * 255))); } for (let i = 0; i < n; i++) c8[i * 4 + 3] = 255;
      g.setAttribute('normal', new T.BufferAttribute(q8, 4, true)); g.setAttribute('color', new T.BufferAttribute(c8, 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(BI), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(BW), 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(I), 1));
      if (fein) { const b8 = new Uint8Array(n * 4), l8 = new Uint8Array(n * 4), h8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) b8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(FB[i * 4 + k] * 255))); for (let k = 0; k < 3; k++) l8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(LM[i * 3 + k] * 255))); for (let k = 0; k < 4; k++) h8[i * 4 + k] = Math.max(0, Math.min(255, Math.round(FC[i * 4 + k] * 255))); } g.setAttribute('farbeC', new T.BufferAttribute(h8, 4, true)); g.setAttribute('farbeB', new T.BufferAttribute(b8, 4, true)); g.setAttribute('lageM', new T.BufferAttribute(l8, 4, true)); }
      return fertig(v, g, fein ? hautFein : haut, knochen, invers, I.length / 3, schalt, teile[0].castShadow);
    }
    /* Netz an die Knochen haengen; die Knochen rechnen nur, wenn sich die Haltung aendert */
    function fertig(v, g, stoff, knochen, invers, dreiecke, schalt, wirft) {
      const root = v.root, x = new T.SkinnedMesh(g, stoff); x.name = 'Figur · fern'; x.userData.figurFern = true; x.frustumCulled = false; x.castShadow = wirft; x.raycast = () => {}; x.receiveShadow = stoff !== haut;
      gruppe.add(x); x.bind(new T.Skeleton(knochen, invers), new T.Matrix4()); x.bindMode = 'eigen'; x.matrixAutoUpdate = false; x.visible = false;
      const sk = x.skeleton, neu = sk.update; let schmutz = true; sk.update = function () { if (schmutz) { neu.call(sk); schmutz = false; } };
      const huefte = knochen.find((b) => !b.parent || !b.parent.isBone) || knochen[0], probe = [huefte, ...knochen.filter((b) => /(left|right)(upleg|arm)$|spine1$|head$/i.test(b.name))].slice(0, 7);
      S.figuren++; let stand = NaN;
      /* Knochen nachziehen, wenn sich die Haltung geaendert hat */
      /* Nur die Knochen, die dieses Netz wirklich braucht, Eltern zuerst. Finger sind ab 15 m keine
         dabei: sie sind dort einen Bildpunkt gross, machten aber zwei Drittel der Rechnung aus. */
      const kette = []; if (o.eigen && o.eigen()) { const da = new Set(); for (const b of knochen) { const weg = []; for (let k = b; k && k !== root && !da.has(k); k = k.parent) { weg.push(k); da.add(k); } while (weg.length) kette.push(weg.pop()); } } const eigen = o.eigen && o.eigen();
      const zieh = () => { let s = 0; for (let i = 0; i < probe.length; i++) s += pruef(probe[i]) * (i + 1); root.updateMatrix(); if (root.parent) root.matrixWorld.multiplyMatrices(root.parent.matrixWorld, root.matrix); else root.matrixWorld.copy(root.matrix); if (s === stand) return; stand = s;
        if (kette.length) { for (let i = 0; i < kette.length; i++) { const k = kette[i]; if (k.matrixAutoUpdate) eigen(k); k.matrixWorld.multiplyMatrices(k.parent.matrixWorld, k.matrix); } root._tmZwang = true; } else o.lauf(root, true); x.bindMatrixInverse.copy(root.matrixWorld).invert(); schmutz = true; };
      return { x, zieh, an: false, dreiecke, schalt, bild: bildVon(schalt) };
    }
    /* ================= Mittlere Stufe: alle Teile in einem Netz, echte Bilder =================
       Frueher standen hier vergroeberte Netze mit Farben in den Ecken. Dabei
       gingen Hutkrempen, Haarknoten, Krawatten und Locken verloren, und die
       Haut wurde fleckig. Teuer sind aber nicht die Dreiecke (13 000 je
       Person), sondern sieben bis zehn Zeichenaufrufe mit eigenem Knochensatz.
       Jetzt: ein Netz, unvereinfacht. Die Bilder aller Leute liegen in EINEM
       Stapel (512 x 512 je Lage), jede Ecke kennt ihre Lage und ihre
       Kleiderfarben. Umgefaerbt wird mit derselben Rechnung wie aus der Naehe
       (passanten.js), beleuchtet mit demselben Material. */
    const LAGE = 512, FREI = 22, stapel = { bilder: [], nr: new Map(), tex: null, fertig: 0, geht: !!(o.renderer && o.renderer.capabilities.isWebGL2 && T.DataTexture2DArray) && !/[?&]mittel=alt/.test(typeof location !== 'undefined' ? location.search : '') };
    S.bilderVon = function (wurzel) { if (!stapel.geht || stapel.tex) return; wurzel.traverse((m) => { if (!m.isMesh || Array.isArray(m.material) || !m.material.map) return; const b = m.material.map.image; if (b && b.width > 0 && !stapel.nr.has(b) && stapel.bilder.length < 72) { stapel.nr.set(b, stapel.bilder.length); stapel.bilder.push({ b, dreh: m.material.map.flipY }); } }); };
    /* je Aufruf eine Lage, damit nichts ruckelt; true, wenn alles liegt */
    let malflaeche = null, daten = null;
    function lageMalen(e) {
      if (!malflaeche) { const c = document.createElement('canvas'); c.width = c.height = LAGE; malflaeche = c.getContext('2d', { willReadFrequently: true }); malflaeche.imageSmoothingQuality = 'high'; }
      try {
        malflaeche.setTransform(1, 0, 0, 1, 0, 0); malflaeche.clearRect(0, 0, LAGE, LAGE); if (e.dreh) malflaeche.setTransform(1, 0, 0, -1, 0, LAGE); malflaeche.drawImage(e.b, 0, 0, LAGE, LAGE); const px = malflaeche.getImageData(0, 0, LAGE, LAGE).data;
        /* Durchsichtige Punkte sind im Bild schwarz und machten Locken in der Ferne dunkel: Mittelwert des Haars einsetzen */
        let r = 0, g = 0, b = 0, z = 0, leer = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 128) { r += px[i]; g += px[i + 1]; b += px[i + 2]; z++; } else if (px[i + 3] < 40) leer++; if (leer && z) { r /= z; g /= z; b /= z; for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 40) { px[i] = r; px[i + 1] = g; px[i + 2] = b; } }
        return px;
      } catch (x) { return null; }
    }
    /* Bilder, die erst im Spiel entstehen (Gegner bekommen ihre Farben je Rolle):
       auf eine der freien Lagen, nur diese wird uebertragen. */
    function nachlegen(b, dreh) {
      const nr = stapel.bilder.length; if (!stapel.tex || nr >= stapel.lagen) return undefined; const R = o.renderer, gl = R.getContext(), p = R.properties.get(stapel.tex).__webglTexture; if (!p) return undefined;
      const px = lageMalen({ b, dreh }); if (!px) return undefined; stapel.nr.set(b, nr); stapel.bilder.push({ b, dreh });
      R.state.bindTexture(gl.TEXTURE_2D_ARRAY, p); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, nr, LAGE, LAGE, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); return nr;
    }
    S.stapeln = function (viel) {
      if (!stapel.geht || stapel.tex) return !!stapel.tex; if (!stapel.bilder.length) return false;
      if (!daten) daten = new Uint8Array(LAGE * LAGE * 4 * (stapel.bilder.length + FREI));
      do {
        const e = stapel.bilder[stapel.fertig], px = lageMalen(e); if (!px) { stapel.geht = false; daten = null; return false; }
        daten.set(px, stapel.fertig * LAGE * LAGE * 4);
        stapel.fertig++;
      } while (viel && stapel.fertig < stapel.bilder.length);
      if (stapel.fertig < stapel.bilder.length) return false;
      const t = new T.DataTexture2DArray(daten, LAGE, LAGE, stapel.lagen = stapel.bilder.length + FREI); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; stapel.tex = t; stoffe.karten.value = t;
      /* Die Kopie im Hauptspeicher wird nach dem Hochladen nicht mehr gebraucht. */
      t.onUpdate = () => { t.image.data = null; daten = null; t.onUpdate = null; }; return true;
    };
    S.stand = () => ({ lagen: stapel.lagen, belegt: stapel.bilder.length, fertig: !!stapel.tex });
    if (stapel.geht && o.renderer.domElement && o.renderer.domElement.addEventListener) o.renderer.domElement.addEventListener('webglcontextrestored', () => { stapel.tex = null; stapel.fertig = 0; daten = null; stoffe.karten.value = null; if (stapel.lagen) stapel.bilder.length = Math.min(stapel.bilder.length, 72); });
    const stoffe = { karten: { value: null } };
    const hautMittel = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x14141a, roughness: .9, metalness: 0, skinning: true, side: T.DoubleSide }); hautMittel.name = 'Figur mittel · Bilder'; hautMittel.defines = Object.assign(hautMittel.defines || {}, { FIGUR_NAH: '', GLANZ_AO: '', GLANZ_FEIN: 5, GLANZ_MASS: '1.00' });
    hautMittel.onBeforeCompile = (s) => {
      s.uniforms.karten = stoffe.karten;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aUv; attribute vec4 aFa; attribute vec4 aFb; attribute vec4 aFc; attribute vec4 aHaut; attribute vec3 aLage; varying vec2 vKu; varying vec4 vFa; varying vec4 vFb; varying vec4 vFc; varying vec4 vHaut; varying vec3 vLage;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKu = aUv; vFa = aFa; vFb = aFb; vFc = aFc; vHaut = aHaut; vLage = aLage;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray karten; varying vec2 vKu; varying vec4 vFa; varying vec4 vFb; varying vec4 vFc; varying vec4 vHaut; varying vec3 vLage;').replace('#include <map_fragment>', `
        float figHaut = 0.;
        { float art = floor(vFa.a * 4. + .5); vec4 tk = texture(karten, vec3(vKu, max(0., floor(vLage.z + .5)))); vec3 t = tk.rgb;
          if (vHaut.a > .6 && tk.a < .38) discard; if (vHaut.a > .25 && vHaut.a < .4) totalEmissiveRadiance = vec3(0.);
          if (art < .5) { diffuseColor.rgb = vFa.rgb; totalEmissiveRadiance = vec3(0.); } else if (art > 3.5) diffuseColor.rgb = vFa.rgb; else if (art < 1.5) diffuseColor.rgb = vFa.rgb * t;
          else {
            bool ganz = art > 2.5; float mu = floor(vFb.a * 8. + .5), l = dot(t, vec3(.3, .59, .11)), mx = max(t.r, max(t.g, t.b)), mn = min(t.r, min(t.g, t.b)), m = 0., y0 = vLage.y, y = ganz ? (y0 - .56) * 3.4 : y0, q = ganz ? vLage.x * 1.9 : vLage.x, w = fwidth(y) + .0005;
            if (mu > .5 && mu < 1.5) m = smoothstep(max(.02, w), 0., abs(y - .60) - .085);
            else if (mu < 2.5 && mu > 1.5) m = smoothstep(.43 - w * 8., .43 + w * 8., abs(fract(y * 8.) - .5) * 2.);
            else if (mu < 3.5 && mu > 2.5) m = .5 * smoothstep(.40 - w * 7., .40 + w * 7., abs(fract(y * 6.5) - .5) * 2.) + .5 * smoothstep(.40 - w * 9., .40 + w * 9., abs(fract(q * 9.) - .5) * 2.);
            else if (mu < 4.5 && mu > 3.5) m = smoothstep(.62 - w, .62 + w, y);
            else if (mu > 4.5 && mu < 5.5) m = smoothstep(.31 + w * 5., .27 - w * 5., length(fract(vec2(q * 15. + floor(y * 11.) * .5, y * 11.)) - .5));
            else if(mu>5.5) m = mu<6.5 ? 1.-smoothstep(.032,.046,abs(abs(y-.46)-.092)) : smoothstep(.47,.49,y-abs(q-.5)*.8);
            vec3 grund = mix(vFa.rgb, vFb.rgb, m); float mit = vFc.a; if (ganz) { if (t.b < t.r + .035) { grund = y0 < .065 ? vFc.rgb * .45 : vFc.rgb; mit = .20; } else mit = .55; }
            grund = mix(vec3(dot(grund, vec3(.3, .59, .11))), grund, .74) * .94; vec3 ziel = grund * mix(1., clamp(l / max(mit, .02), .25, 1.5), ganz ? 1. : vHaut.r); if (!ganz) ziel = mix(ziel, t, vHaut.g * smoothstep(.085, .125, (mx - mn) / max(mx, .08)));
            float ha = ganz ? step(mn, t.b + .001) * smoothstep(.02, .06, mx - mn) * step(t.g, t.r) * step(t.b, t.g) : 0.;
            diffuseColor.rgb = mix(ziel, t * vHaut.rgb, ha); figHaut = ha; }
          if (art > .5 && art < 1.5) figHaut = 1.; }`);
    }; hautMittel.customProgramCacheKey = () => 'figur-bilder-6';
    /* Ein Teil in der Bindelage, einmal je Netz gerechnet */
    const teilLager = new Map();
    function teilDaten(g, mat, key) {
      if (key && teilLager.has(key)) return teilLager.get(key); const a = g.attributes, n = a.position.count, P = new Float32Array(n * 3), Q = new Int8Array(n * 4), U = new Float32Array(n * 2), R = new Float32Array(n * 3); M3.getNormalMatrix(mat);
      for (let i = 0; i < n; i++) { const x = wert(a.position, i, 0), y = wert(a.position, i, 1), z = wert(a.position, i, 2); R[i * 3] = x; R[i * 3 + 1] = y; R[i * 3 + 2] = z; V.set(x, y, z).applyMatrix4(mat); P[i * 3] = V.x; P[i * 3 + 1] = V.y; P[i * 3 + 2] = V.z; N.set(wert(a.normal, i, 0), wert(a.normal, i, 1), wert(a.normal, i, 2)).applyMatrix3(M3).normalize(); Q[i * 4] = Math.round(N.x * 127); Q[i * 4 + 1] = Math.round(N.y * 127); Q[i * 4 + 2] = Math.round(N.z * 127); if (a.uv) { U[i * 2] = wert(a.uv, i, 0); U[i * 2 + 1] = wert(a.uv, i, 1); } }
      const r = { n, P, Q, U, R, I: g.index ? g.index.array : null }; if (key) teilLager.set(key, r); return r;
    }
    /* Weiter weg: Ecken in Wuerfel der Kante k zusammenlegen. Ecken mit anderer
       Stelle im Bild oder anderer Blickrichtung bleiben getrennt, sonst
       verschmierte das Bild ueber die Naht; der Ort ist je Wuerfel derselbe,
       damit keine Ritzen entstehen. */
    function verdichte(d, k) {
      const ort = new Map(), eck = new Map(), alt = [], P = [], n = d.n, nr = new Int32Array(n), I = [];
      for (let i = 0; i < n; i++) {
        const c = (Math.round(d.P[i * 3] / k) + 1024) * 4194304 + (Math.round(d.P[i * 3 + 1] / k) + 1024) * 2048 + Math.round(d.P[i * 3 + 2] / k) + 1024; let o = ort.get(c); if (o === undefined) { o = i; ort.set(c, i); }
        const u = d.U[i * 2], v = d.U[i * 2 + 1], s = Math.floor((u - Math.floor(u)) * 7) * 8 + Math.floor((v - Math.floor(v)) * 7), r = (d.Q[i * 4] > 20 ? 2 : d.Q[i * 4] < -20 ? 1 : 0) * 9 + (d.Q[i * 4 + 1] > 40 ? 2 : d.Q[i * 4 + 1] < -40 ? 1 : 0) * 3 + (d.Q[i * 4 + 2] > 20 ? 2 : d.Q[i * 4 + 2] < -20 ? 1 : 0), key = c + '|' + (s * 27 + r);
        let e = eck.get(key); if (e === undefined) { e = alt.length; eck.set(key, e); alt.push(i); P.push(d.P[o * 3], d.P[o * 3 + 1], d.P[o * 3 + 2]); } nr[i] = e;
      }
      const m = d.I ? d.I.length : n, gl = (a, b) => P[a * 3] === P[b * 3] && P[a * 3 + 1] === P[b * 3 + 1] && P[a * 3 + 2] === P[b * 3 + 2];
      for (let i = 0; i < m; i += 3) { const a = nr[d.I ? d.I[i] : i], b = nr[d.I ? d.I[i + 1] : i + 1], c = nr[d.I ? d.I[i + 2] : i + 2]; if (!gl(a, b) && !gl(b, c) && !gl(a, c)) I.push(a, b, c); }
      const z = alt.length, Q = new Int8Array(z * 4), U = new Float32Array(z * 2), R = new Float32Array(z * 3); for (let j = 0; j < z; j++) { const i = alt[j]; for (let q = 0; q < 3; q++) { Q[j * 4 + q] = d.Q[i * 4 + q]; R[j * 3 + q] = d.R[i * 3 + q]; } U[j * 2] = d.U[i * 2]; U[j * 2 + 1] = d.U[i * 2 + 1]; }
      return { n: z, P: new Float32Array(P), Q, U, R, I, alt };
    }
    /* ---- Genaue Fassungen aus stufen.js ----
       Abweichung in Metern je Stufe: volle Form ab 4,4 m, ab 15 m, ab 27 m -
       jeweils unter einem Bildpunkt. Gebeugte Gelenke bleiben rund, weil
       neben Ort, Normale und Bildlage auch zaehlt, an welchen Knochen eine
       Ecke haengt. Solange der Arbeiter rechnet, gilt die alte Fassung. */
    const STUFE_E = [.0036, .0115, .022]; let ST = null;
    S.stufen = function (st) { if (st && st.geht) ST = st; };
    function nehme(d, I) { const neu = new Int32Array(d.n).fill(-1), alt = [], J = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { const a = I[i]; if (neu[a] < 0) { neu[a] = alt.length; alt.push(a); } J[i] = neu[a]; }
      const n = alt.length, r = { n, P: new Float32Array(n * 3), Q: new Int8Array(n * 4), U: new Float32Array(n * 2), R: new Float32Array(n * 3), I: J, alt }; for (let j = 0; j < n; j++) { const i = alt[j]; for (let k = 0; k < 3; k++) { r.P[j * 3 + k] = d.P[i * 3 + k]; r.Q[j * 4 + k] = d.Q[i * 4 + k]; r.R[j * 3 + k] = d.R[i * 3 + k]; } r.U[j * 2] = d.U[i * 2]; r.U[j * 2 + 1] = d.U[i * 2 + 1]; } return r; }
    const bestellt = new Set();
    /* Liefert die fertige Fassung, false (lohnt nicht) oder undefined (wird noch gerechnet) */
    function feiner(key, weit, d, masse, m) {
      const k = 'st' + weit + key; if (teilLager.has(k)) return teilLager.get(k); if (!ST || bestellt.has(key)) return undefined; bestellt.add(key);
      const n = d.n, sk = m.isSkinnedMesh ? m.skeleton : null, a = m.geometry.attributes, s = sk ? 8 : 5, A = new Float32Array(n * s), I = d.I ? Uint32Array.from(d.I) : Uint32Array.from({ length: n - n % 3 }, (x, i) => i), J = sk ? sk.boneInverses.map((b) => new T.Vector3().setFromMatrixPosition(M.copy(b).invert())) : null;
      let lp = 0, lu = 0, z = 0; for (let i = 0; i + 1 < I.length; i += 9) { const x = I[i], y = I[i + 1], q = Math.hypot(d.P[x * 3] - d.P[y * 3], d.P[x * 3 + 1] - d.P[y * 3 + 1], d.P[x * 3 + 2] - d.P[y * 3 + 2]); if (q < 1e-9) continue; lp += q; lu += Math.hypot(d.U[x * 2] - d.U[y * 2], d.U[x * 2 + 1] - d.U[y * 2 + 1]); z++; }
      const wu = z && lu > 1e-6 ? Math.min(400, .8 / (lu / lp * (lp / z))) : .1;
      for (let i = 0; i < n; i++) { const o1 = i * s; for (let k = 0; k < 3; k++) A[o1 + k] = d.Q[i * 4 + k] / 127; A[o1 + 3] = d.U[i * 2]; A[o1 + 4] = d.U[i * 2 + 1]; if (sk) for (let k = 0; k < 4; k++) { const w = wert(a.skinWeight, i, k), b = J[wert(a.skinIndex, i, k)]; if (w && b) { A[o1 + 5] += w * b.x; A[o1 + 6] += w * b.y; A[o1 + 7] += w * b.z; } } }
      ST.bitte({ g: m.geometry, I, haut: true, faktor: [.6, .3, .12], satz: { P: d.P, A, s, w: sk ? [.25, .25, .25, wu, wu, .5 / masse * .1, .5 / masse * .1, .5 / masse * .1] : [.25, .25, .25, wu, wu] }, fehler: STUFE_E.map((e) => e * masse), fertig: (r) => { for (let q = 0; q < 3; q++) teilLager.set('st' + q + key, r[q].I.length < I.length * .85 ? nehme(d, r[q].I) : false); } });
      return undefined;
    }
    const HAND = /hand$/i;
    const b8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
    function baueMittel(v, weit) {      // weit: 0 volle Form, 1 ab etwa 15 m, 2 ab 27 m (noch rund 45 Bildpunkte hoch)
      const root = v.root, teile = []; root.updateMatrixWorld(true); const rInv = new T.Matrix4().copy(root.matrixWorld).invert(), schalt = [];
      const geh = (m) => { if (m.userData.lose) return; if (m.isMesh && !m.isSkinnedMesh && m.material.transparent && m.material.opacity < .6) { m.userData.lose = true; (v.loses || (v.loses = [])).push(m); return; } if (m.isMesh && !m.userData.figurFern) { for (let k = m; k && k !== root; k = k.parent) if (!k.isBone && !schalt.includes(k)) schalt.push(k); let da = true; for (let k = m; k && k !== root; k = k.parent) if (!k.isBone && !k.visible) da = false; if (da && !m.isInstancedMesh && !Array.isArray(m.material) && m.geometry.attributes.normal) teile.push(m); } for (const k of m.children) geh(k); }; geh(root);
      if (!teile.some((m) => m.isSkinnedMesh)) return null; for (const m of teile) if (m.material.map && !(m.material.map.image && m.material.map.image.width > 0)) return undefined;
      const knochen = [], invers = [], platz = new Map(), holeB = (b, i) => { const k = b.uuid + i.elements.map((x) => x.toFixed(3)).join(); let n = platz.get(k); if (n === undefined) { n = knochen.length; platz.set(k, n); knochen.push(b); invers.push(i.clone()); } return n; };
      const L = [], offen = []; let n = 0, ni = 0, kante = 0, masse = 1;
      { let y0 = 1e9, y1 = -1e9; for (const m of teile) if (m.isSkinnedMesh) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(m.bindMatrix); y0 = Math.min(y0, b.min.y); y1 = Math.max(y1, b.max.y); } masse = (y1 - y0) / 1.75; if (weit) kante = (y1 - y0) * (weit > 1 ? .037 : .0185); }
      for (const m of teile) {
        const g = m.geometry; let d, nr = null, fest = 0;
        if (m.isSkinnedMesh) { if (weit && /lash|zipper|sock/i.test(m.name)) continue; const key = g.uuid + m.bindMatrix.elements.join(); d = teilDaten(g, m.bindMatrix, key); const f1 = ST && d.n > 120 ? feiner(key, weit || 0, d, masse, m) : false; if (f1) d = f1; else if (f1 === undefined) offen.push('st' + (weit || 0) + key); if (weit && !f1) { const kw = 'weit' + weit + key; let w = teilLager.get(kw); if (!w) teilLager.set(kw, w = verdichte(d, kante * (/hair/i.test(m.name) ? .75 : 1))); d = w; } nr = m.skeleton.bones.map((b, i) => { if (!b) return 0; if (weit) { let h = b; while (h && h.isBone && !HAND.test(h.name)) h = h.parent; if (h && h.isBone && h !== b) { const j = m.skeleton.bones.indexOf(h); if (j >= 0) return holeB(h, m.skeleton.boneInverses[j]); } } return holeB(b, m.skeleton.boneInverses[i]); }); }
        else { let b = m.parent; while (b && !b.isBone && b !== root) b = b.parent; if (!b || !b.isBone) continue; fest = holeB(b, new T.Matrix4().multiplyMatrices(rInv, b.matrixWorld).invert()); const lm = new T.Matrix4().multiplyMatrices(rInv, m.matrixWorld); d = teilDaten(g, lm, null); let f1 = false; if (ST && d.n > 120) { const key = 'zeug' + g.uuid; f1 = feiner(key, weit || 0, d, 1 / Math.max(1e-6, root.matrixWorld.getMaxScaleOnAxis()), m); if (f1) d = nehme(d, f1.alt.length ? Uint32Array.from(f1.I, (x) => f1.alt[x]) : []); else if (f1 === undefined) offen.push('st' + (weit || 0) + key); } if (weit && !f1 && d.n > 60) d = verdichte(d, weit > 1 ? .055 : .026); }
        L.push({ m, g, d, nr, fest, e: n }); n += d.n; ni += d.I ? d.I.length : d.n;
      }
      if (knochen.length > 250) return null;
      const P = new Float32Array(n * 3), Q = new Int8Array(n * 4), U = new Float32Array(n * 2), FA = new Uint8Array(n * 4), FB = new Uint8Array(n * 4), FC = new Uint8Array(n * 4), HA = new Uint8Array(n * 4), LA = new Float32Array(n * 3), AO = new Uint8Array(n), BI = new Uint8Array(n * 4), BW = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let z = 0;
      for (const { m, g, d, nr, fest, e } of L) {
        P.set(d.P, e * 3); Q.set(d.Q, e * 4); U.set(d.U, e * 2); if (d.I) for (let i = 0; i < d.I.length; i++) I[z++] = d.I[i] + e; else for (let i = 0; i < d.n; i++) I[z++] = e + i;
        const a = g.attributes, mat = m.material, c = mat.color || C.set(0xffffff), vc = mat.vertexColors && a.color, S0 = mat.userData && mat.userData.passantU, map = mat.map, lage = map && a.uv ? stapel.nr.has(map.image) ? stapel.nr.get(map.image) : m.isSkinnedMesh ? nachlegen(map.image, map.flipY) : undefined : undefined, hau = map && (mat.alphaTest > 0 || mat.transparent);
        let art = lage === undefined ? map && m.isSkinnedMesh ? 4 : 0 : S0 ? (S0.uMaske.value > .5 ? 3 : 2) : 1;
        const A = S0 && (art === 2 || art === 3) ? S0.uFa.value : c, B = S0 ? S0.uFb.value : c, K = S0 ? S0.uFc.value : c, H = S0 ? art === 2 ? { r: S0.uWeich.value, g: S0.uEigen ? S0.uEigen.value : 0, b: 0 } : S0.uHautF.value : c, mu = S0 ? S0.uMuster.value : 0, mit = S0 ? S0.uMittel.value : 0, q0 = S0 ? S0.uKMin.value : null, gr = S0 ? S0.uKGr.value : null, AR = S0 && S0.uArm ? S0.uArm.value : null, k4 = [b8(A.r), b8(A.g), b8(A.b), b8(art / 4), b8(B.r), b8(B.g), b8(B.b), b8(mu / 8), b8(K.r), b8(K.g), b8(K.b), b8(mit), b8(H.r), b8(H.g), b8(H.b), hau ? 255 : mat.emissiveMap ? 85 : 0];
        const wdh = map && (map.repeat.x !== 1 || map.repeat.y !== 1 || map.offset.x || map.offset.y);
        for (let i = 0; i < d.n; i++) {
          const j = (e + i) * 4, o1 = d.alt ? d.alt[i] : i; for (let k = 0; k < 4; k++) { FA[j + k] = k4[k]; FB[j + k] = k4[4 + k]; FC[j + k] = k4[8 + k]; HA[j + k] = k4[12 + k]; }
          if (vc) { FA[j] = b8(c.r * wert(vc, o1, 0)); FA[j + 1] = b8(c.g * wert(vc, o1, 1)); FA[j + 2] = b8(c.b * wert(vc, o1, 2)); }
          else if (map && lage === undefined && a.uv) { farbeVon(mat, g, o1); FA[j] = b8(f[0]); FA[j + 1] = b8(f[1]); FA[j + 2] = b8(f[2]); }
          if (wdh) { U[(e + i) * 2] = U[(e + i) * 2] * map.repeat.x + map.offset.x; U[(e + i) * 2 + 1] = U[(e + i) * 2 + 1] * map.repeat.y + map.offset.y; }
          if (S0) { let my = d.R[i * 3 + 1]; const ax = Math.abs(d.R[i * 3]); if (AR && AR.x > 0 && ax > AR.x) { const mr = (ax - AR.x) * AR.z + (my - AR.y) * AR.w; if (mr > 0) my = AR.y - mr; } LA[(e + i) * 3] = (d.R[i * 3] - q0.x) / gr.x; LA[(e + i) * 3 + 1] = (my - q0.y) / gr.y; } LA[(e + i) * 3 + 2] = lage === undefined ? 0 : lage;
          if (nr) { let s = 0; for (let k = 0; k < 4; k++) { BI[j + k] = nr[wert(a.skinIndex, o1, k)] || 0; const w = Math.round(wert(a.skinWeight, o1, k) * 255); BW[j + k] = w; s += w; } BW[j] = Math.max(0, Math.min(255, BW[j] + 255 - s)); } else { BI[j] = fest; BW[j] = 255; }
        }
        if (a.figLicht) for (let i = 0; i < d.n; i++) AO[e + i] = a.figLicht.array[d.alt ? d.alt[i] : i];
      }
      const G = new T.BufferGeometry(), at = (name, arr, k, norm) => G.setAttribute(name, new T.BufferAttribute(arr, k, !!norm));
      at('position', P, 3); at('normal', Q, 4, true); at('aUv', U, 2); at('aFa', FA, 4, true); at('aFb', FB, 4, true); at('aFc', FC, 4, true); at('aHaut', HA, 4, true); at('aLage', LA, 3); at('figLicht', AO, 1, true); at('skinIndex', BI, 4); at('skinWeight', BW, 4, true); G.setIndex(new T.BufferAttribute(I, 1));
      const E = fertig(v, G, hautMittel, knochen, invers, ni / 3, schalt, teile.some((m) => m.castShadow)); E.offen = offen.length ? offen : null; return E;
    }
    /* Die fernen Netze haengen in einer eigenen Gruppe. Waehrend des Zeichnens
       ist die echte Figur ganz ausgeblendet, three.js besucht sie also nicht.
       Ihre Knochen rechnen nur, wenn sie sich bewegt haben; sonst faehrt das
       Netz starr mit der Figur mit. */
    const gruppe = new T.Group(); gruppe.name = 'Ferne'; gruppe.matrixAutoUpdate = false; const jetzt = []; let zahl = 0;
    S.beginn = function () { for (let i = 0; i < jetzt.length; i++) jetzt[i].visible = false; jetzt.length = 0; zahl++; for (const q of satzR.values()) q.x.count = 0; if (!gruppe.parent) o.scene.add(gruppe);
      if (zahl % 240 === 0) for (const [m, x] of doppel) { let k = m; while (k.parent) k = k.parent; if (k !== o.scene) { gruppe.remove(x); doppel.delete(m); } } };
    // Die Nahgeometrie ist auch beim Fotomodus und für Kollisionstests verfügbar.
    const zier=[];
    S.ende = function () {
      for(let j=0;j<zier.length;j+=2)zier[j].geometry=zier[j+1];
      zier.length=0; for (let i = 0; i < S.versteckt.length; i++) S.versteckt[i].visible = true; S.versteckt.length = 0; };
    S.versteckt = [];
    S.weg = function (r) { if (r.visible) { r.visible = false; S.versteckt.push(r); } };
    function zeige(x, r) { x.visible = true; x.matrixWorld.copy(r.matrixWorld); jetzt.push(x); r.visible = false; S.versteckt.push(r); }
    const pruef = (b) => { const q = b.quaternion; return q._x + q._y * 3 + q._z * 7 + q._w * 13 + b.position.y; };
    const figs = new WeakMap(), mitte = new WeakMap(), kleine = new WeakMap();
    /* Welche Teile gerade zu sehen sind. Aendert sich das (Tasche abgelegt,
       Schirm aufgespannt), passt das zusammengelegte Netz nicht mehr. */
    function bildVon(l) { let s = 1; for (let i = 0; i < l.length; i++) s = (s * 2 + (l[i].visible ? 1 : 0)) % 9007199254740881; return s; }
    function hol(karte, v, fein, winzig) {
      let e = karte.get(v);
      if (e && !e.nie && e.offen && S.budget > 0 && e.offen.every((k) => teilLager.has(k))) { e.offen = null; e.bild = NaN; }
      if (e && !e.nie && bildVon(e.schalt) !== e.bild) { if (S.budget <= 0) return null; gruppe.remove(e.x); e.x.geometry.dispose(); e.x.skeleton.dispose(); if (!fein) S.figuren--; karte.delete(v); e = undefined; }
      if (!e && S.budget > 0) { const t = performance.now(); S.budget--; e = stapel.tex ? baueMittel(v, fein ? 0 : winzig ? 2 : 1) : baueFigur(v, fein); if (e === undefined) return null; e = e || { nie: true }; karte.set(v, e); S.ms += performance.now() - t; if (fein) S.mittel = (S.mittel || 0) + 1; }
      return e || null;
    }
    /* Was nicht zum Koerper gehoert, wird weiter einzeln gezeichnet: Dinge in
       der Hand, Glas, Lebensbalken, Warnzeichen, Netzhuelle. Das Original ist
       waehrend des Zeichnens ausgeblendet, also zeigt je ein Doppel hier. */
    const doppel = new Map(), rumpf = new WeakMap(), hatKnochen = (k) => { let r = rumpf.get(k); if (r === undefined) { r = false; k.traverse((m) => { if (m.isBone || m.isSkinnedMesh) r = true; }); rumpf.set(k, r); } return r; };
    function spiegel(m, d, schatten) {
      if (!m.visible) return;
      if (m.isMesh || m.isSprite) {
        let x = doppel.get(m); if (!x) { x = m.isSprite ? new T.Sprite(m.material) : new T.Mesh(m.geometry, m.material); x.name = 'Figur · einzeln'; x.userData.figurFern = true; x.matrixAutoUpdate = false; x.frustumCulled = false; x.visible = false; x.raycast = () => {}; if (m.isSprite) x.center.copy(m.center); gruppe.add(x); doppel.set(m, x); }
        x.material = m.material; x.geometry = m.geometry; x.renderOrder = m.renderOrder; x.receiveShadow = m.receiveShadow; x.castShadow = m.castShadow && d < schatten; x.matrixWorld.copy(m.matrixWorld); x.visible = true; jetzt.push(x);
      }
      for (let i = 0; i < m.children.length; i++) spiegel(m.children[i], d, schatten);
    }
    function zeigeHand(v, d, schatten) {
      const l = v.loses, k = v.root.children;
      if (l) for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; if (!b.parent) { l.splice(i, 1); continue; } if (!b.visible) continue; b.updateWorldMatrix(true, true); spiegel(b, d, schatten); }
      for (let i = 0; i < k.length; i++) { const b = k[i]; if (!b.visible || b.userData.lose || b.userData.figurFern || hatKnochen(b)) continue; b.updateWorldMatrix(true, true); spiegel(b, d, schatten); }
    }
    /* d: Abstand zur Kamera; ab: ab hier einfach; schatten: bis hier mit Schatten */
    S.figur = function (v, d, ab, schatten, nah) {
      if (nah && S.an && S.zwang === undefined && d <= ab && d > nah - 1.2 && (stapel.tex || !stapel.geht)) {
        let e = mitte.get(v); if (e && e.nie || d <= (e && e.an ? nah - 1.2 : nah)) { if (e) e.an = false; }
        else {
          e = hol(mitte, v, true);
          if (e && !e.nie) { const f = figs.get(v); if (f && d > (f.an ? ab - 1.6 : ab)) { /* faellt durch zur Ferne */ } else { if (f) f.an = false; e.an = true; e.zieh(); e.x.castShadow = d < schatten; zeigeHand(v, d, schatten); zeige(e.x, v.root); return true; } }
        }
      }
      if (stapel.geht && !stapel.tex) return false;
      /* Ganz weit weg: noch einmal gut halbiert. Fehlt das Netz noch, tut es solange das mittlere. */
      if (S.an && S.zwang === undefined && stapel.tex) { const w0 = kleine.get(v); if (d > Math.max(ab + 4, (w0 && w0.an ? 25 : 27) * Math.min(1, ab / 14))) { const w = hol(kleine, v, false, true); if (w && !w.nie) { const f = figs.get(v), n = mitte.get(v); if (f) f.an = true; if (n) n.an = false; w.an = true; w.zieh(); w.x.castShadow = d < schatten; zeigeHand(v, d, schatten); zeige(w.x, v.root); return true; } } else if (w0) w0.an = false; }
      let e = figs.get(v); const weit = S.zwang !== undefined ? S.zwang : S.an && d > (e && e.an ? ab - 1.6 : ab);
      if (weit) { e = hol(figs, v, false); if (!e) return false; if (e.nie) return false; }
      if (!e || e.nie) return false;
      e.an = weit; if (!weit) return false;
      e.zieh(); e.x.castShadow = d < schatten; zeigeHand(v, d, schatten); zeige(e.x, v.root); return true;
    };
    S.wartet = (v) => !figs.has(v) && !kleine.has(v);
    /* Neue Kleider oder neues Zeug: beim naechsten Mal neu bauen. */
    S.vergiss = function (v) { const w = kleine.get(v); kleine.delete(v); if (w && !w.nie) { gruppe.remove(w.x); w.x.geometry.dispose(); w.x.skeleton.dispose(); S.figuren--; } const n = mitte.get(v); mitte.delete(v); if (n && !n.nie) { gruppe.remove(n.x); n.x.geometry.dispose(); n.x.skeleton.dispose(); } const e = figs.get(v); figs.delete(v); if (!e || e.nie) return; gruppe.remove(e.x); e.x.geometry.dispose(); e.x.skeleton.dispose(); S.figuren--; };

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

    /* ---- Raeder ----
       Jeder nahe Wagen hat vier einzelne Raeder aus demselben Modell. Alle
       gleichen Raeder aller Wagen kommen in EINEN Zeichenaufruf. */
    const satzR = new Map();
    S.raeder = function (w,abstand=0) {
      const L = w.userData.cityMotion && w.userData.cityMotion.wheels; if (!L || !L.length || !S.an) return; let dran = false;
      // Mittlere Stufe. Die bestehenden vereinfachten Räder und Zierleisten
      // verwenden, während Türen, Lack, Fahrer und Beleuchtung voll erhalten bleiben.
      const m=w.userData;
      m.fern200=abstand>(m.fern200?8.7:10.3);
      if(m.fern200){
        const trim=w.children?.[1];
        if(trim?.name==='Trim'&&trim.geometry?.userData?.fernForm){
          zier.push(trim,trim.geometry);
          trim.geometry=trim.geometry.userData.fernForm;
        }
      }
      for (let i = 0; i < L.length; i++) {
        const r = L[i].roll; if (!r || !r.visible || !r.parent || !r.parent.visible || Array.isArray(r.material)) continue; const g = m.fern200 && r.geometry.userData?.fernForm || r.geometry; let q = satzR.get(g);
        if (!q) { const x = new T.InstancedMesh(g, r.material, 96); x.name = 'Raeder'; x.userData.figurFern = true; x.frustumCulled = false; x.matrixAutoUpdate = false; x.raycast = () => {}; x.castShadow = r.castShadow; x.receiveShadow = r.receiveShadow; x.instanceMatrix.setUsage(T.DynamicDrawUsage); x.count = 0; x.visible = false; gruppe.add(x); satzR.set(g, q = { x, mat: r.material }); }
        if (q.mat !== r.material || q.x.count >= 96) continue; if (!dran) { dran = true; o.lauf(w, false); }
        r.matrixWorld.toArray(q.x.instanceMatrix.array, q.x.count++ * 16); r.visible = false; S.versteckt.push(r);
      }
    };
    S.raederFertig = function () { for (const q of satzR.values()) { const x = q.x; x.visible = x.count > 0; if (x.count) { x.instanceMatrix.updateRange.offset = 0; x.instanceMatrix.updateRange.count = x.count * 16; x.instanceMatrix.needsUpdate = true; } } };

    /* ---- Knochen beim Zeichnen ueberspringen ----
       three.js geht vor jedem Bild durch alle sichtbaren Knoten, auch durch
       65 Knochen je Figur, an denen nichts zum Zeichnen haengt. */
    const B = T.Bone.prototype, normalAdd = T.Object3D.prototype.add;
    B.add = function () { const r = normalAdd.apply(this, arguments); for (let i = 0; i < arguments.length; i++) if (arguments[i] && !arguments[i].isBone) { let k = this; while (k && k.isBone) { k.visible = true; k = k.parent; } } return r; };
    S.knochen = function (root) { const geh = (b) => { let netz = !!(b.isMesh || b.isLight || b.isSprite); for (const k of b.children) if (geh(k)) netz = true; if (b.isBone) b.visible = netz; return netz; }; geh(root); };
    return S;
  };
})();
