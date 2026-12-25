/* ======================= Passanten: jeder anders =======================
   Fuenf Koerper, aber jeder bekommt eigene Kleiderfarben, Muster, Haut- und
   Haarfarbe, Statur und Zubehoer. Umgefaerbt wird im Shader anhand der
   Helligkeit der vorhandenen Textur, Falten und Naehte bleiben also.
   window.CITY_PASSANTEN(THREE) -> { kleide(visual, nr) } */
(function () {
  'use strict';
  window.CITY_PASSANTEN = function (T) {
    const hash = (n, k) => { const x = Math.sin(n * 127.1 + k * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
    const wahl = (l, u) => l[Math.min(l.length - 1, Math.floor(u * l.length))];
    const OBEN = [0xa8362f, 0x2c568f, 0x2d6b4c, 0xc08d2e, 0xd6d2c8, 0x23262d, 0x67478a, 0xb8607f, 0x468a99, 0x7a4f30, 0x5d6a35, 0x868e97, 0xc56336, 0x1f3354, 0x9db4c6, 0x6d2030, 0xb8a988, 0x39776f];
    const HOSE = [0x2c3e5e, 0x3f5f8c, 0x1e2024, 0x6d7278, 0xb79f77, 0x4d5535, 0x5b3a2c, 0x7f97b5, 0xd8d2c4, 0x6a2a33];
    const SCHUH = [0xf2f2ee, 0x1d1d20, 0x7a4a2a, 0xc43b35, 0x2f6fb5, 0x8f9398, 0xe2b437, 0x3e6b4a];
    const HAAR = [0x15120f, 0x2b1c13, 0x4d2f1c, 0x7a4a24, 0xa67c42, 0xbd9c62, 0x86868a, 0xb4b4b8, 0x8a2f1b, 0xb04a76];
    const HAUT = [0xffffff, 0xf3dccb, 0xe2bfa4, 0xc4967a, 0x9f7257, 0x7c5642, 0xffe9dc];

    /* ---- Umfaerben ---- */
    const VS = '#include <common>\nvarying vec3 vMus;\nuniform vec3 uKMin;\nuniform vec3 uKGr;';
    const FS = '#include <common>\nvarying vec3 vMus;\nuniform vec3 uFa;\nuniform vec3 uFb;\nuniform vec3 uHautF;\nuniform float uMittel;\nuniform float uMuster;\nuniform float uMaske;\nuniform vec3 uFc;\nuniform float uHose;\nuniform float uWeich;';
    const FARBE = `#include <map_fragment>
#ifdef USE_MAP
  { vec3 t = texelColor.rgb; float l = dot(t, vec3(.3, .59, .11)); float mx = max(t.r, max(t.g, t.b)), mn = min(t.r, min(t.g, t.b));
    /* uMaske: Koerper und Kleidung in einem Netz, das Muster misst dort ueber die ganze Figur */
    bool ganz = uMaske > .5; float m = 0., y0 = vMus.y, y = ganz ? (y0 - .56) * 3.4 : y0, q = ganz ? vMus.x * 1.9 : vMus.x, r = vMus.z;
    if (uMuster > .5 && uMuster < 1.5) m = smoothstep(.02, .0, abs(y - .60) - .085);
    else if (uMuster < 2.5 && uMuster > 1.5) m = smoothstep(.40, .46, abs(fract(y * 8.) - .5) * 2.);
    else if (uMuster < 3.5 && uMuster > 2.5) m = .5 * smoothstep(.36, .44, abs(fract(y * 6.5) - .5) * 2.) + .5 * smoothstep(.36, .44, abs(fract(q * 9.) - .5) * 2.);
    else if (uMuster < 4.5 && uMuster > 3.5) m = smoothstep(.615, .625, y);
    else if (uMuster < 5.5 && uMuster > 4.5) m = smoothstep(.31, .27, length(fract(vec2(q * 15. + floor(y * 11.) * .5, y * 11.)) - .5));
    vec3 grund = mix(uFa, uFb, m); float mit = uMittel; if (ganz) { if (t.b < t.r + .035) { grund = y0 < .065 ? uFc * .45 : uFc; mit = .20; } else mit = .55; }
    grund = mix(vec3(dot(grund, vec3(.3, .59, .11))), grund, .74) * .94;                 // getragene Kleidung leuchtet nicht
    vec3 ziel = grund * mix(1., clamp(l / mit, .25, 1.5), uWeich);
    /* Ein gemeinsames Bild fuer Haut und Stoff: warme Toene bleiben Haut. */
    float haut = uMaske * step(mn, t.b + .001) * smoothstep(.02, .06, mx - mn) * step(t.g, t.r) * step(t.b, t.g);
    diffuseColor.rgb = mix(ziel, t * uHautF, haut); }
#endif`;
    const umfaerben = (s) => {
      Object.assign(s.uniforms, s._passant);
      s.vertexShader = s.vertexShader.replace('#include <common>', VS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMus = (position - uKMin) / uKGr;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', FS).replace('#include <map_fragment>', FARBE);
    };
    /* Mittlere Helligkeit des Bildes dort, wo dieses Teil es benutzt. */
    const mittelCache = new Map(); let klein = null;
    function mittel(mesh, map) {
      const key = mesh.geometry.uuid; if (mittelCache.has(key)) return mittelCache.get(key);
      let m = .42;
      try {
        const N = 128; if (!klein) { klein = document.createElement('canvas'); klein.width = klein.height = N; }
        const g = klein.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, N, N); g.drawImage(map.image, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, uv = mesh.geometry.attributes.uv; let s = 0, n = 0;
        for (let i = 0; i < uv.count; i += Math.max(1, Math.floor(uv.count / 400))) {
          let u = uv.getX(i), v = uv.getY(i); u -= Math.floor(u); v -= Math.floor(v); if (map.flipY) v = 1 - v;
          const k = (Math.min(N - 1, Math.floor(v * N)) * N + Math.min(N - 1, Math.floor(u * N))) * 4; s += (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255; n++;
        }
        m = Math.max(.06, s / Math.max(1, n));
      } catch (e) { /* Bild noch nicht da: Schaetzwert */ }
      mittelCache.set(key, m); return m;
    }
    const matCache = new Map();
    function stoff(mesh, mat, a, b, muster, maske, haut, hose) {
      const key = [mat.uuid, mesh.geometry.uuid, a, b, muster, haut || 0, hose || 0].join('|'); if (matCache.has(key)) return matCache.get(key);
      const c = mat.clone(), g = mesh.geometry; c.color = new T.Color(0xd4d4d4); if (!g.boundingBox) g.computeBoundingBox();
      const k = g.boundingBox, gr = k.max.clone().sub(k.min), U = { uFa: { value: new T.Color(a) }, uFb: { value: new T.Color(b) }, uHautF: { value: new T.Color(haut || 0xffffff) }, uMittel: { value: mittel(mesh, mat.map) },
        uMuster: { value: muster }, uMaske: { value: maske ? 1 : 0 }, uFc: { value: new T.Color(hose || 0) }, uHose: { value: maske ? .535 : 0 }, uWeich: { value: /hair/i.test(mesh.name) ? .52 : 1 },          // Locken flimmerten: weniger Hell-Dunkel im Haar
        uKMin: { value: k.min.clone() }, uKGr: { value: gr } };
      c.onBeforeCompile = function (s) { s._passant = U; umfaerben(s); }; c.customProgramCacheKey = () => 'passant2'; Object.defineProperty(c.userData, 'passantU', { value: U, enumerable: false });
      if (c.roughness !== undefined) { c.roughness = .9; c.metalness = 0; c.metalnessMap = null; }
      matCache.set(key, c); return c;
    }
    function getoent(mat, f) {
      const key = mat.uuid + '|t' + f; if (matCache.has(key)) return matCache.get(key);
      const c = mat.clone(); c.color = new T.Color(f); if (Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile')) c.onBeforeCompile = mat.onBeforeCompile;
      matCache.set(key, c); return c;
    }

    /* ---- Zubehoer: kleine Netze mit Eckfarben, ein Material fuer alle ---- */
    const zMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    function bau() {
      const P = [], N = [], C = [], c = new T.Color(), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
      const B = {
        geo(g, farbe, m) { const q = g.index ? g.toNonIndexed() : g; m = m || new T.Matrix4(); nm.getNormalMatrix(m); c.setHex(farbe).multiplyScalar(.8); const p = q.attributes.position, o = q.attributes.normal;
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); n.fromBufferAttribute(o, i).applyMatrix3(nm).normalize(); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); } g.dispose(); if (q !== g) q.dispose(); return B; },
        oval(x, y, z, rx, ry, rz, f, bis, von) { return B.geo(new T.SphereGeometry(1, 14, 8, 0, Math.PI * 2, von || 0, (bis || Math.PI) - (von || 0)), f, new T.Matrix4().makeScale(rx, ry, rz).setPosition(x, y, z)); },
        kasten(w, h, d, x, y, z, f, ry) { return B.geo(new T.BoxGeometry(w, h, d), f, new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); },
        rohr(r0, r1, h, x, y, z, f, zx, offen) { return B.geo(new T.CylinderGeometry(r0, r1, h, 18, 1, offen !== false), f, new T.Matrix4().makeScale(1, 1, zx || 1).setPosition(x, y, z)); },
        ring(r, d, x, y, z, f, m) { return B.geo(new T.TorusGeometry(r, d, 6, 16), f, (m || new T.Matrix4().makeRotationX(Math.PI / 2)).clone().setPosition(x, y, z)); },
        ende() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; } };
      return B;
    }
    /* Papiertuete: unten schmaler, umgeschlagener Rand, Seitenfalten, Aufdruck
       auf beiden Seiten und zwei Henkel aus Kordel. r: -1 rechte, 1 linke Hand;
       x zeigt von der Hand weg, also nach unten. */
    function tuete(r, f) {
      const B = bau(), hell = new T.Color(f), druck = hell.r * .3 + hell.g * .59 + hell.b * .11 > .42 ? 0x2b2f38 : 0xf0e8da, kordel = 0x5a4634, M = new T.Matrix4();
      const g = new T.BoxGeometry(.30, .105, .235, 6, 2, 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const t = (p.getX(i) + .15) / .30, o = r > 0 ? 1 - t : t, m = 1 - .10 * (1 - o); let y = p.getY(i) * m, z = p.getZ(i) * m; if (Math.abs(p.getZ(i)) > .11 && Math.abs(p.getY(i)) < .02) z *= 1 - .16 * o; p.setXYZ(i, p.getX(i), y, z); }
      g.computeVertexNormals(); B.geo(g, f, M.clone().setPosition(r * .335, 0, 0)); B.kasten(.032, .112, .243, r * .203, 0, 0, hell.clone().multiplyScalar(.82).getHex());
      for (const s of [1, -1]) { B.kasten(.085, .004, .085, r * .335, s * .0515, 0, druck, 0); B.kasten(.012, .004, .15, r * .405, s * .0505, 0, druck); B.kasten(.030, .005, .085, r * .335, s * .0522, 0, f);
        B.geo(new T.TorusGeometry(1, .075, 5, 14, Math.PI), kordel, M.clone().makeBasis(new T.Vector3(0, 0, .046), new T.Vector3(-r * .095, 0, 0), new T.Vector3(0, -r * .05, 0)).setPosition(r * .19, s * .030, 0)); }
      return B.ende();
    }
    const cache = new Map(), hol = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };
    /* Am Knochen befestigen, gebaut in Koerperachsen rund um dessen Ruheort. */
    const _p = new T.Vector3(), _m = new T.Matrix4();
    function an(v, knochen, geo, name) {
      const k = v.knochen && v.knochen[knochen]; if (!k) return null;
      v.root.updateMatrixWorld(true); v.root.worldToLocal(k.getWorldPosition(_p));
      _m.copy(k.matrixWorld).invert().multiply(v.root.matrixWorld).multiply(new T.Matrix4().makeTranslation(_p.x, _p.y, _p.z));
      const o = new T.Mesh(geo, zMat); o.name = 'Passant · ' + name; if (/Rock|Tuete|Aktentasche|Schirm/.test(name)) (v.nurStehend || (v.nurStehend = [])).push(o); if (/Tuete|Aktentasche/.test(name)) { o.userData.lose = true; (v.loses || (v.loses = [])).push(o); } _m.decompose(o.position, o.quaternion, o.scale); k.add(o); return o;
    }
    const Z = window.WEB_HERO_VISUALS && window.WEB_HERO_VISUALS.zubehoer ? window.WEB_HERO_VISUALS.zubehoer() : null;
    const FRAU = { civilian2: 1, civilian4: 1, civilian5: 1 };

    function kleide(v, nr, sitzt) {
      if (!v || !v.root || v.procedural || v.root.userData.passant) return; v.root.userData.passant = nr + 1;
      const u = (k) => hash(nr, k), frau = !!FRAU[v.modell], alt = u(30) < .16;
      const oben = wahl(OBEN, u(1)), zwei = wahl(OBEN, (u(1) + .27 + u(2) * .5) % 1), muster = u(3) < .46 ? 0 : 1 + Math.floor(u(4) * 5), hose = wahl(HOSE, u(5)), schuh = wahl(SCHUH, u(6));
      const haar = alt ? wahl([0x86868a, 0xbcbcc0, 0xa29f99], u(7)) : wahl(HAAR, u(7) * (u(8) < .1 ? 1 : .82)), haut = HAUT[Math.floor(u(9) * HAUT.length)];
      v.root.traverse((o) => {
        if (!o.isSkinnedMesh || !o.material || Array.isArray(o.material) || !o.material.map) return; const n = o.name, m = o.material;
        if (/lash|eyes/i.test(n)) return;
        if (/^Ch12_1$/.test(n)) o.material = stoff(o, m, oben, zwei, muster === 4 ? 0 : muster, true, wahl([0xffffff, 0xffe6d2, 0xd8b59c], u(9)), hose);
        else if (/cloth|shirt|tops/i.test(n)) o.material = stoff(o, m, oben, zwei, muster);
        else if (/pants|bottoms/i.test(n)) o.material = stoff(o, m, hose, hose, 0);
        else if (/sneakers|heels|shoes/i.test(n)) o.material = stoff(o, m, schuh, schuh, 0);
        else if (/hair/i.test(n)) o.material = stoff(o, m, haar, haar, 0);
        else if (/body$/i.test(n)) o.material = getoent(m, haut);
      });
      const F = v.passant = { oben, hose, haut: new T.Color({ civilian2: 0xd6a686, civilian3: 0x6e4a36, civilian4: 0x74503c, civilian5: 0xa97a5c }[v.modell] || 0xcc9c7e).multiply(new T.Color(v.modell === 'civilian3' ? 0xffffff : haut)).getHex(), haar, rock: -1, hut: -1 };
      /* Statur: gross und schmal bis klein und kraeftig. */
      const h = .925 + .15 * u(10), b = .93 + .22 * Math.pow(u(11), 1.6); if (!sitzt) v.root.scale.set(b, h, b);
      const hut = v.root.getObjectByName ? ['cap', 'knit', 'audio'].some((k) => v.root.getObjectByName('Street_' + k)) : false;
      /* Kopf */
      const f = wahl(OBEN, u(12)), z = u(13);
      if (!hut && v.modell !== 'civilian4') {                       // Locken passen unter keinen Hut
        if (z < .16) F.hut = z < .09 ? f : 0xe2cf9f; else if (z < .2) F.hut = 0xf2b21d;
        const zu = Z && !Z.keins; if (zu && z < .60) { if (z < .09) Z.hut(v, 'hut', f, 0x1c1c20); else if (z < .16) Z.hut(v, 'sonne', 0xe2cf9f, f); else if (z < .20) Z.hut(v, 'helm', 0xf2b21d); }                                                       // Dutt und Zopf sind im Haar der Modelle schon drin
        else if (z < .09) an(v, 'head', hol('fedora' + f, () => bau().rohr(.108, .122, .11, 0, .175, -.012, f, 1.12).oval(0, .228, -.012, .108, .02, .122, f).rohr(.2, .2, .012, 0, .122, -.01, f, 1.1, false).rohr(.124, .125, .028, 0, .137, -.012, 0x1c1c20, 1.12).ende()), 'Hut');
        else if (z < .16) an(v, 'head', hol('sonne' + f, () => bau().oval(0, .125, -.015, .124, .12, .14, 0xe2cf9f, Math.PI * .52).rohr(.265, .28, .012, 0, .112, -.01, 0xe2cf9f, 1.05, false).rohr(.127, .128, .03, 0, .132, -.014, f, 1.12).ende()), 'Sonnenhut');
        else if (z < .20) an(v, 'head', hol('helm', () => bau().oval(0, .11, -.012, .135, .145, .155, 0xf2b21d, Math.PI * .5).rohr(.15, .16, .012, 0, .112, .01, 0xf2b21d, 1.18, false).kasten(.03, .03, .26, 0, .235, -.012, 0xf2b21d).ende()), 'Helm');
        else if (frau && z < .42) an(v, 'head', hol('dutt' + haar, () => bau().oval(0, .20, -.095, .06, .056, .058, haar).ring(.035, .011, 0, .172, -.075, 0x222226, new T.Matrix4().makeRotationX(.8)).ende()), 'Dutt');
        else if (frau && z < .60) an(v, 'head', hol('zopf' + haar, () => bau().oval(0, .10, -.145, .038, .045, .04, haar).oval(0, .0, -.165, .042, .115, .04, haar).oval(0, -.115, -.155, .03, .075, .028, haar).ende()), 'Zopf');
      }
      if (u(14) < (alt ? .5 : .24)) { const s = u(15) < .5; if (!(Z && !Z.keins && Z.brille(v, s))) an(v, 'head', hol('brille' + s, () => { const B = bau(); for (const q of [-1, 1]) { if (s) B.oval(q * .036, .062, .108, .031, .024, .008, 0x101216); else B.ring(.026, .004, q * .035, .062, .110, 0x2a2420, new T.Matrix4()); B.kasten(.005, .007, .11, q * .073, .066, .055, 0x1a1a1e); } return B.kasten(.018, .005, .006, 0, .066, .113, 0x1a1a1e).ende(); }), 'Brille'); }
      if (!frau && u(16) < .38 && Z && !Z.keins) Z.bart(v, haar, u(16) < .22); else if (!frau && u(16) < .38) an(v, 'head', hol('bart' + haar, () => bau().oval(0, -.028, .062, .058, .048, .046, haar, Math.PI, Math.PI * .42).ende()), 'Bart');
      /* Hals und Rumpf */
      const w = u(17);
      const zu2 = Z && !Z.keins; if (zu2 && w < .27) { if (w < .17) Z.schal(v, f); else if (!frau) Z.krawatte(v, zwei); }
      else if (w < .17) an(v, 'neck', hol('schal' + f, () => bau().ring(.082, .034, 0, .015, .004, f).ring(.078, .03, 0, .052, .004, f).kasten(.062, .26, .026, .045, -.12, .112, f, .1).ende()), 'Schal');
      else if (!frau && w < .27) an(v, 'neck', hol('krawatte' + zwei, () => bau().kasten(.03, .03, .018, 0, -.045, .112, zwei).kasten(.044, .27, .012, 0, -.20, .135, zwei).ende()), 'Krawatte');
      if (sitzt) return;
      /* Rock oder Mantelschoss */
      if (frau && u(18) < .42) { const rock = wahl([0x23262d, 0x6b2433, 0x2c3e5e, 0x59633a, 0x8c6a48, 0x9a3f3a, 0x35605f, 0x6f6a7d, 0xb9a98a], u(19)), lang = .33 + .16 * u(20); F.rock = rock; if (!(Z && !Z.keins && Z.rock(v, rock, lang))) an(v, 'hips', hol('rock' + rock + lang.toFixed(1), () => bau().rohr(.146, .178 + lang * .13, lang, 0, .03 - lang / 2, .004, rock, .86).ende()), 'Rock'); }
      /* In der Hand. In der Ruhehaltung zeigt der Arm zur Seite: "nach unten" ist dort "nach aussen". */
      const q = u(21), s = 'left', r = 1;
      if (q < .15) an(v, s + 'hand', hol('tuete' + s + (u(23) < .5 ? 'k' : f), () => tuete(r, u(23) < .5 ? 0xc9a36b : f)), 'Tuete');
      else if (q < .23) an(v, s + 'hand', hol('koffer' + s, () => bau().kasten(.28, .085, .38, r * .28, 0, 0, 0x3b2719).kasten(.05, .02, .13, r * .115, 0, 0, 0x1f1510).kasten(.02, .09, .05, r * .16, 0, .1, 0xb89a4e).kasten(.02, .09, .05, r * .16, 0, -.1, 0xb89a4e).ende()), 'Aktentasche');
      else if (q < .30) an(v, s + 'hand', hol('schirm' + s + f, () => bau().geo(new T.ConeGeometry(.045, .62, 8), f, new T.Matrix4().makeRotationZ(-r * Math.PI / 2 - (r > 0 ? 0 : 0)).setPosition(r * .42, 0, 0)).kasten(.10, .02, .02, r * .07, 0, 0, 0x2a1d14).ende()), 'Schirm');
    }
    /* ---- Fernmenge ----
       Wer weiter weg ist, laeuft als kleine Figur aus einem gemeinsamen
       Instanzennetz: ein Zeichenaufruf fuer alle, der Gang entsteht im
       Shader. Kommt der Held naeher, tauscht die Figur mit einem echten
       Passanten in moeglichst gleichen Farben den Platz. */
    function fern(o) {
      const MAX = 300, W = o.knoten, L = []; let soll = 130, cd = 0, tausche = 0;
      const teile = []; // [geo, teil, farbe]
      const k = (g, teil, farbe, x, y, z, sx, sy, sz) => { g.scale(sx || 1, sy || 1, sz || 1); g.translate(x, y, z); teile.push([g.toNonIndexed(), teil, farbe]); };
      const zyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 6, 1, true);
      k(zyl(.17, .135, .50), 0, 0, 0, 1.21, 0, 1.12, 1, .74); k(zyl(.135, .155, .16), 0, 1, 0, .93, 0, 1.05, 1, .8); k(zyl(.05, .055, .1), 0, 2, 0, 1.49, 0);
      k(new T.SphereGeometry(.105, 7, 5), 0, 2, 0, 1.62, .008, .88, 1.16, 1); k(new T.SphereGeometry(.113, 7, 3, 0, Math.PI * 2, 0, Math.PI * .56), 0, 3, 0, 1.645, -.014, .92, 1.1, 1.04);
      for (const s of [1, -1]) {
        const b = s > 0 ? 1 : 2, a = s > 0 ? 4 : 3;
        k(zyl(.082, .062, .44), b, 1, s * .085, .70, 0); k(zyl(.06, .045, .40), b, 1, s * .085, .29, 0); k(new T.BoxGeometry(.085, .075, .235), b, 4, s * .085, .045, .045);
        k(zyl(.05, .042, .30), a, 0, s * .215, 1.28, 0); k(zyl(.04, .032, .27), a, 0, s * .222, 1.0, 0); k(new T.SphereGeometry(.042, 4, 3), a, 2, s * .224, .84, 0);
      }
      k(new T.CylinderGeometry(.15, .225, .40, 9, 1, true), 0, 5, 0, .80, 0, 1, 1, .9); k(zyl(.11, .12, .10), 0, 6, 0, 1.75, -.01); k(zyl(.19, .19, .015), 0, 6, 0, 1.70, -.01);
      let n = 0; for (const t of teile) n += t[0].attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 2); let i = 0;
      for (const [g, t, f] of teile) { P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); for (let j = 0; j < g.attributes.position.count; j++) { A[(i + j) * 2] = t; A[(i + j) * 2 + 1] = f; } i += g.attributes.position.count; g.dispose(); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('aArt', new T.BufferAttribute(A, 2));
      const att = {}; for (const q of ['iOben', 'iHose', 'iHaut', 'iHaar', 'iRock', 'iHut']) { att[q] = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); geo.setAttribute(q, att[q]); }
      const gang = new T.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); gang.setUsage(T.DynamicDrawUsage); geo.setAttribute('iGang', gang);
      const mat = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
      mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aArt; attribute vec3 iOben; attribute vec3 iHose; attribute vec3 iHaut; attribute vec3 iHaar; attribute vec3 iRock; attribute vec3 iHut; attribute vec2 iGang; varying vec3 vFarb;\nvoid dreh(inout vec3 p, float y, float a){ float c = cos(a), s = sin(a); p.y -= y; p = vec3(p.x, p.y * c - p.z * s + y, p.y * s + p.z * c); }')
          .replace('#include <begin_vertex>', `vec3 transformed = position; float fa = aArt.y;
            vFarb = fa < .5 ? iOben : fa < 1.5 ? iHose : fa < 2.5 ? iHaut : fa < 3.5 ? iHaar : fa < 4.5 ? iHaar * .5 + .08 : fa < 5.5 ? iRock : iHut;
            float ph = iGang.x + (aArt.x > .5 && (aArt.x < 1.5 || (aArt.x > 2.5 && aArt.x < 3.5)) ? 0. : 3.14159), st = iGang.y;
            if (aArt.x > .5 && aArt.x < 2.5) { if (position.y < .48) dreh(transformed, .48, st * (.12 + .75 * max(0., cos(ph)))); dreh(transformed, .92, -sin(ph) * .5 * st); }
            else if (aArt.x > 2.5) { if (position.y < 1.14) dreh(transformed, 1.14, -.35); dreh(transformed, 1.42, -sin(ph) * .42 * st); }
            if ((fa > 4.5 && fa < 5.5 && iRock.x < 0.) || (fa > 5.5 && iHut.x < 0.)) transformed = vec3(0., 1.2, 0.);
            transformed.y += abs(sin(iGang.x)) * .022 * st;`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFarb;').replace('#include <color_fragment>', 'diffuseColor.rgb = vFarb;');
      };
      if (window.CITY_DICHT) window.CITY_DICHT(T, geo);
      const netz = new T.InstancedMesh(geo, mat, MAX); netz.name = 'Passanten · Fernmenge'; netz.frustumCulled = false; netz.castShadow = false; netz.receiveShadow = true; netz.count = 0; netz.instanceMatrix.setUsage(T.DynamicDrawUsage); o.scene.add(netz);
      const C = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), V = new T.Vector3(), HOCH = new T.Vector3(0, 1, 0);
      /* Gezeichnet wird nur, wer im Bild ist: die Sichtbaren ruecken im Netz
         nach vorn, ihre Farben ziehen mit um. */
      const FARB = ['iOben', 'iHose', 'iHaut', 'iHaar', 'iRock', 'iHut'], platz = new Int32Array(MAX).fill(-1);
      const setzF = (l, k, f) => { const a = l.C || (l.C = new Float32Array(18)); if (f < 0) { a[k * 3] = -1; a[k * 3 + 1] = a[k * 3 + 2] = 0; } else { C.setHex(f); a[k * 3] = C.r; a[k * 3 + 1] = C.g; a[k * 3 + 2] = C.b; } };
      function look(i, F) { L[i].F = F; const l = L[i]; [F.oben, F.hose, F.haut, F.haar, F.rock, F.hut].forEach((f, k) => setzF(l, k, f)); for (let k = 0; k < MAX; k++) if (platz[k] === i) platz[k] = -1; }
      /* Naechste Kante am Knoten: nicht ueber die Fahrbahn, nicht gleich zurueck. */
      function weiter(l) {
        const von = l.a, hier = l.b, kn = W[hier]; let best = -1, w = -1;
        for (const e of kn.kanten) { if (e.ueberweg || W[e.zu].tot || W[e.zu].y < -.5) continue; const g = Math.random() + (e.zu === von ? 0 : 2) - .45 * (voll.get('k' + Math.min(hier, e.zu) + '_' + Math.max(hier, e.zu)) || 0); if (g > w) { w = g; best = e.zu; } }
        l.a = hier; l.b = best < 0 ? von : best; strecke(l);
      }
      function strecke(l) { const a = W[l.a], b = W[l.b]; l.len = Math.max(.1, Math.hypot(b.x - a.x, b.z - a.z)); l.dx = (b.x - a.x) / l.len; l.dz = (b.z - a.z) / l.len; l.t = 0; }
      function ort(l) { const a = W[l.a], b = W[l.b], u = Math.min(1, l.t / l.len); l.x = a.x + (b.x - a.x) * u + l.dz * l.q; l.z = a.z + (b.z - a.z) * u - l.dx * l.q; l.y = a.y + (b.y - a.y) * u; }
      /* ---- Wie voll ist es dort schon? ----
         Am Stadtrand liegen alle Wege in einem schmalen Streifen: die
         Suche traf immer dieselben Knoten und fuellte sie zu Schlangen.
         Jetzt vertraegt jedes Feld von 14 m hoechstens drei Leute, und
         auf einem Wegstueck gehen nicht mehr als zwei hintereinander. */
      const voll = new Map(), FELD = 14, feld = (x, z) => Math.floor(x / FELD) * 4096 + Math.floor(z / FELD), kante = (l) => 'k' + Math.min(l.a, l.b) + '_' + Math.max(l.a, l.b); let vollCd = 0;
      function zaehle() { voll.clear(); for (const l of L) if (l.an) { const f = feld(l.x, l.z), k = kante(l); voll.set(f, (voll.get(f) || 0) + 1); voll.set(k, (voll.get(k) || 0) + 1); } if (o.echte) for (const c of o.echte()) { const f = feld(c.pos.x, c.pos.z); voll.set(f, (voll.get(f) || 0) + 1); } }
      function neu(l, erstes) {
        const p = o.player.pos;
        for (let t = 0; t < 16; t++) {
          const w = Math.random() * 6.283, d = (erstes ? 34 : 52) + Math.random() * (erstes ? 78 : 62), i = o.naechster(p.x + Math.cos(w) * d, p.z + Math.sin(w) * d, 16); if (i < 0) continue;
          const kn = W[i]; if (kn.tot || kn.y < -.5 || !kn.kanten.some((e) => !e.ueberweg)) continue; const e = Math.hypot(kn.x - p.x, kn.z - p.z); if (e < 32 || (!erstes && e < 80 && o.imBild(kn))) continue;
          if ((voll.get(feld(kn.x, kn.z)) || 0) >= 2) continue; l.a = l.b = i; weiter(l); if (l.a === l.b || (voll.get(kante(l)) || 0) >= 2) continue; l.t = Math.random() * l.len * .8; l.dreh = Math.atan2(l.dx, l.dz); l.an = true; ort(l); { const f = feld(l.x, l.z), k = kante(l); voll.set(f, (voll.get(f) || 0) + 1); voll.set(k, (voll.get(k) || 0) + 1); } return true;
        }
        l.an = false; l.x = 1e5; l.z = 0; l.y = -50; return false;
      }
      function start(n, farben) { for (let i = L.length; i < Math.min(MAX, n); i++) { L.push({ tempo: 1.15 + Math.random() * .75, ph: Math.random() * 6, q: (Math.random() - .5) * .7, an: false, h: .93 + Math.random() * .14 }); look(i, farben[i % farben.length]); neu(L[i], true); } }
      function takt(dt, zahl) {
        soll = Math.min(L.length, zahl); const p = o.player.pos; cd -= dt; const pruefen = cd <= 0; if (pruefen) cd = .12; let j = 0, sicht = 0, umzug = false; if ((vollCd -= dt) <= 0) { vollCd = .7; for (let i = soll; i < L.length; i++) L[i].an = false; zaehle(); }
        for (let i = 0; i < soll; i++) {
          const l = L[i]; if (!l.an) { if (pruefen && Math.random() < .3) neu(l); }
          else { l.t += l.tempo * dt; l.ph += l.tempo * dt * 4.6; if (l.t >= l.len) weiter(l); ort(l); const z = Math.atan2(l.dx, l.dz), d = Math.atan2(Math.sin(z - l.dreh), Math.cos(z - l.dreh)); l.dreh += d * Math.min(1, dt * 6); }
          const e = Math.hypot(l.x - p.x, l.z - p.z);
          if (l.an && (e > 126 || e > 60 && (voll.get(feld(l.x, l.z)) || 0) > 4 && Math.random() < .3 && !o.imBild({ x: l.x, y: l.y, z: l.z })) && pruefen) neu(l);
          else if (l.an && e < 34 && pruefen && j < 3 && Math.abs(l.y - p.y) < 40) { j++; const c = o.tauschFuer(l); if (c) { tausche++; const alt = { x: c.pos.x, y: c.pos.y, z: c.pos.z, F: c.visual.passant, a: c.knoten, b: c.route && c.route[c.routeI], f: c.facing }; o.uebernimm(c, l);
            /* Der abgeloeste Passant laeuft als kleine Figur dort weiter, wo er war. */
            look(i, alt.F); l.an = false; if (Math.hypot(alt.x - p.x, alt.z - p.z) > 40 && alt.a >= 0 && alt.b >= 0 && W[alt.a] && W[alt.b] && alt.a !== alt.b && !W[alt.a].tot && W[alt.a].y > -.5 && W[alt.b].y > -.5) { l.a = alt.a; l.b = alt.b; strecke(l); l.t = Math.min(l.len, Math.max(0, (alt.x - W[l.a].x) * l.dx + (alt.z - W[l.a].z) * l.dz)); l.dreh = alt.f; l.an = true; ort(l); if (Math.hypot(l.x - alt.x, l.z - alt.z) > 6) neu(l); } else neu(l); }
            /* Niemand frei: ausser Sicht woanders weiterlaufen, in Sicht umdrehen. */
            else if (!o.imBild({ x: l.x, y: l.y, z: l.z })) neu(l); else if ((l.x - p.x) * l.dx + (l.z - p.z) * l.dz < 0) { const a = l.a; l.a = l.b; l.b = a; const t = l.len - l.t; strecke(l); l.t = Math.max(0, t); l.q = -l.q; } }
          if (!l.an || o.nurSicht !== false && !o.imBild({ x: l.x, y: l.y, z: l.z })) continue; const n = sicht++;
          V.set(l.x, l.y, l.z); Q.setFromAxisAngle(HOCH, l.dreh || 0); S.setScalar(l.h); netz.setMatrixAt(n, M.compose(V, Q, S)); gang.setXY(n, l.ph % 6.28318, 1);
          if (platz[n] !== i) { platz[n] = i; umzug = true; for (let k = 0; k < 6; k++) { const a = att[FARB[k]].array; a[n * 3] = l.C[k * 3]; a[n * 3 + 1] = l.C[k * 3 + 1]; a[n * 3 + 2] = l.C[k * 3 + 2]; } }
        }
        if (umzug) for (let k = 0; k < 6; k++) att[FARB[k]].needsUpdate = true;
        netz.count = sicht; netz.visible = sicht > 0; netz.instanceMatrix.needsUpdate = true; gang.needsUpdate = true;
      }
      return { start, takt, liste: L, netz, ecken: n, tausche: () => tausche };
    }
    return { kleide, fern, zahl: () => ({ stoffe: matCache.size, teile: cache.size }) };
  };
})();
