/* ======================= Filmtricks =======================
   Feuer, Rauch, Splitter und Requisiten (Wagen) fuer film.js und boss.js.
   Alle Wolken und Flammen liegen in EINEM Zeichenaufruf (Punkte, nach
   Entfernung sortiert), alle Splitter in einem zweiten.

   window.CITY_TRICK(THREE, { szene, kamera, hoehe }) -> { wolke, splitter,
   knall, wagen, takt, ... }                                                 */
(function () {
  'use strict';
  window.CITY_TRICK = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), zu = () => Math.random() * 2 - 1, N = 190, S = { an: 0 };
    /* art: [Farbe innen, Farbe aussen, Deckkraft, Leuchtanteil, Bild, Dauer, Wachstum, Auftrieb, Bremse] */
    const ART = {
      dunkel: [0x2a2624, 0x4a4542, .62, 0, 0, 1.9, 3.2, 1.25, 1.0], glut: [0xff7626, 0x241d1b, .74, .75, 0, 1.6, 2.6, 1.5, 1.0], dampf: [0xe4e9ee, 0xc4ccd4, .40, 0, 0, .75, 3.4, .8, 2.4],
      schleier: [0x54468a, 0x2c2350, .20, .06, 0, 2.4, 2.2, .06, .8], violett: [0x4a3478, 0x221a3c, .44, .10, 0, 1.3, 2.6, .3, 1.2], staub: [0xb9ad9b, 0x9c9184, .46, 0, 0, 1.5, 4.2, .5, 2.6], feuer: [0xffb050, 0xd8400c, .95, 1, 0, .70, 1.9, 2.6, 1.6], brand: [0xffa040, 0xd03c08, .95, 1, 1, .72, .5, 2.2, .6],
      qualm: [0x1d1b1b, 0x3c3937, .74, 0, 0, 3.2, 3.4, 1.7, .35], blau: [0xd8f0ff, 0x3f7dff, .7, .95, 1, .45, 2.0, .6, 2.0]
    };
    const P = []; let netz = null, geo = null, kopf = 0, hell = 1;
    /* Zwei Bilder nebeneinander: Rauchballen und Flamme, aus Rauschen gerechnet.
       Farbe = Plastik (Licht von oben links), Deckung = Dichte. */
    function bild() {
      const n = 192, c = document.createElement('canvas'); c.width = n * 2; c.height = n; const g = c.getContext('2d'), I = g.createImageData(n * 2, n), A = I.data, hs = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
      const r = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };
      const ball = (x, y) => { let s = 0, k = .5, f = 1; for (let o = 0; o < 5; o++) { s += k * Math.abs(r(x * f + o * 7.3, y * f + o * 3.1) * 2 - 1); f *= 2.05; k *= .55; } return 1 - s; };
      const D = new Float32Array(n * n * 2);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, d = Math.hypot(u, v), b = ball(u * 2.3 + 9, v * 2.3 + 4); D[y * n * 2 + x] = Math.max(0, Math.min(1, (b * 1.35 + .28 - d * 1.28) * 1.25)) * Math.max(0, Math.min(1, (1 - d) * 5));
        const t = (1 - v) / 2, br = (.78 - .62 * t) * Math.min(1, t * 7 + .35), w = u + (r(t * 4.2 + 2, 3) - .5) * .7 * t, z = ball(w * 2.2 + 31, v * 1.5 + 17); D[y * n * 2 + n + x] = Math.max(0, Math.min(1, (z * 1.2 + .22 - Math.abs(w) / Math.max(.05, br) * .92 - t * .26) * 1.5)) * Math.min(1, (1 - Math.abs(u)) * 6) * Math.min(1, (1 - Math.abs(v)) * 6);
      }
      for (let y = 0; y < n; y++) for (let x = 0; x < n * 2; x++) { const i = y * n * 2 + x, q = D[i], gx = D[i] - D[Math.max(0, i - 3)], gy = D[i] - D[Math.max(0, i - n * 6)], h = Math.max(0, Math.min(1, .62 + (gx * .9 + gy * 1.3) * 1.1 - .18 * (1 - q))); A[i * 4] = A[i * 4 + 1] = A[i * 4 + 2] = h * 255; A[i * 4 + 3] = q * 255; }
      g.putImageData(I, 0, 0); const t = new T.CanvasTexture(c); t.premultiplyAlpha = false; return t;
    }
    const zu2 = (z) => z() * 2 - 1;
    function anlegen() {
      if (netz) return netz; geo = new T.BufferGeometry(); const a = (n, k) => { const q = new T.BufferAttribute(new Float32Array(N * k), k); q.setUsage(T.DynamicDrawUsage); geo.setAttribute(n, q); }; a('position', 3); a('daten', 4); a('ton', 4); a('erde', 1); geo.setDrawRange(0, 0);
      const m = new T.ShaderMaterial({ uniforms: { bild: { value: bild() }, hoehe: { value: 700 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
        vertexShader: 'attribute vec4 daten,ton;attribute float erde;varying vec4 vT;varying vec3 vD;varying vec2 vE;uniform float hoehe;void main(){vT=ton;vD=daten.yzw;vE=vec2(erde,daten.x);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vT.a*=smoothstep(.35*daten.x,1.5*daten.x+.6,-p.z);gl_PointSize=min(1023.,daten.x*hoehe*projectionMatrix[1][1]/max(.1,-p.z));}',
        fragmentShader: 'uniform sampler2D bild;varying vec4 vT;varying vec3 vD;varying vec2 vE;void main(){vec2 q=gl_PointCoord-.5;float tief=smoothstep(0.,.42,vE.x-q.y*vE.y);float c=cos(vD.x),s=sin(vD.x);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)discard;vec4 b=texture2D(bild,vec2((q.x+vD.y)*.5,1.-q.y));float a=b.a*tief,L=vD.z;vec3 rauch=vT.rgb*(.42+.95*b.r)*(.86+.28*(1.-gl_PointCoord.y));float hz=a*(.45+.85*b.r);vec3 flamme=mix(vT.rgb*vec3(.55,.16,.06),vT.rgb*vec3(1.1,.72,.45),smoothstep(.10,.55,hz))+vec3(.75,.62,.30)*smoothstep(.52,.98,hz)*vT.g*1.6;gl_FragColor=vec4(mix(rauch,flamme,L)*a*vT.a,a*vT.a*(1.-L*.42));}' });
      netz = new T.Points(geo, m); netz.name = 'Filmrauch'; netz.frustumCulled = false; netz.renderOrder = 8; netz.visible = false; o.szene.add(netz); for (let i = 0; i < N; i++) P.push({ t: 1, dauer: 1, p: V(), v: V(), f0: new T.Color(), f1: new T.Color(), d: 0 }); return netz;
    }
    /* ort, Art, Groesse in Metern, Geschwindigkeit, Dauerfaktor */
    S.wolke = function (ort, art, gr, v, lang) {
      if (typeof document === 'undefined') return null; anlegen(); let w = null; for (let i = 0; i < N; i++) { const q = P[(kopf + i) % N]; if (q.t >= q.dauer) { w = q; kopf = (kopf + i + 1) % N; break; } } if (!w) return null;
      const A = ART[art] || ART.dunkel; w.A = A; w.t = 0; w.erde = o.boden ? o.boden(ort.x, ort.z, ort.y + .6) : ort.y - 1; if (!(w.erde <= ort.y + .1)) w.erde = ort.y - .1; w.gr = gr * (.8 + .4 * Math.random()); w.dauer = A[5] * (.75 + .5 * Math.random()) * (lang || 1); w.p.copy(ort); w.dreh = A[4] ? zu() * .5 : Math.random() * 6.28; w.dv = A[4] ? zu() * .7 : zu() * .8; w.f0.setHex(A[0]).multiplyScalar(.82 + .3 * Math.random()); w.f1.setHex(A[1]);
      if (v) w.v.copy(v); else w.v.set(zu() * .3, A[7] * (.6 + .6 * Math.random()), zu() * .3); netz.visible = true; return w;
    };
    function wolkenTakt(dt) {
      if (!netz || !netz.visible) return; const k = o.kamera().position, L = [];
      for (const w of P) { if (w.t >= w.dauer) continue; w.t += dt; if (w.t >= w.dauer) continue; const b = Math.exp(-dt * w.A[8]); w.v.multiplyScalar(b); w.v.y += w.A[7] * (1 - b) + w.A[7] * .12 * dt; w.p.addScaledVector(w.v, dt); w.dreh += w.dv * dt; w.d = w.p.distanceToSquared(k); L.push(w); }
      if (!L.length) { netz.visible = false; geo.setDrawRange(0, 0); return; } L.sort((a, b) => b.d - a.d); const a = geo.attributes, p = a.position.array, d = a.daten.array, t = a.ton.array, e = a.erde.array; let i = 0;
      for (const w of L) { const u = w.t / w.dauer, A = w.A, g = w.gr * (1 + A[6] * (1 - (1 - u) * (1 - u))), l = A[3], ein = Math.min(1, u * (A[4] ? 9 : 6)), aus = A[4] ? 1 - u * u : (1 - u) * (1 - u * .35), h = l > .5 ? 1.25 : hell * (1 - l) + l * (1 - u) * 1.6, m = Math.min(1, A[4] ? u * 1.5 : u * 2.2);
        p[i * 3] = w.p.x; p[i * 3 + 1] = w.p.y; p[i * 3 + 2] = w.p.z; e[i] = w.p.y - w.erde + .06; d[i * 4] = g; d[i * 4 + 1] = w.dreh; d[i * 4 + 2] = A[4]; d[i * 4 + 3] = l * (A[4] ? 1 : 1 - m); t[i * 4] = (w.f0.r + (w.f1.r - w.f0.r) * m) * h; t[i * 4 + 1] = (w.f0.g + (w.f1.g - w.f0.g) * m) * h; t[i * 4 + 2] = (w.f0.b + (w.f1.b - w.f0.b) * m) * h; t[i * 4 + 3] = A[2] * ein * aus; i++; }
      geo.setDrawRange(0, i); for (const n of ['position', 'daten', 'ton', 'erde']) { a[n].needsUpdate = true; } netz.material.uniforms.hoehe.value = o.hoehe();
    }

    /* ---- Splitter: Asphalt, Blech, Glas ---- */
    const SN = 90, sp = []; let sNetz = null; const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), G = V(), leer = new T.Matrix4().makeScale(0, 0, 0);
    const STOFF = { stein: [0x4b4a48, .05, .11], blech: [0x8e2f28, .05, .16], glas: [0xbfe0ea, .02, .05], stahl: [0x565b62, .03, .09] };
    function splitterNetz() { if (sNetz) return sNetz; const g = new T.DodecahedronGeometry(1, 0); sNetz = new T.InstancedMesh(g, new T.MeshPhongMaterial({ color: 0xffffff, shininess: 60, specular: 0x555555, flatShading: true }), SN); sNetz.name = 'Filmsplitter'; sNetz.frustumCulled = false; sNetz.castShadow = false; const c = new T.Color(0xffffff); for (let i = 0; i < SN; i++) { sp.push({ t: 0, p: V(), v: V(), r: V(), w: V(), s: V(1, 1, 1), y: 0 }); sNetz.setMatrixAt(i, leer); sNetz.setColorAt(i, c); } o.szene.add(sNetz); return sNetz; }
    const ton = new T.Color(); let sKopf = 0;
    S.splitter = function (ort, art, zahl, wucht, richtung, y) {
      if (typeof document === 'undefined') return; splitterNetz(); const A = STOFF[art] || STOFF.stein; for (let i = 0; i < zahl; i++) { const j = sKopf; sKopf = (sKopf + 1) % SN; const q = sp[j], g = A[1] + (A[2] - A[1]) * Math.random(); q.t = 2.4 + Math.random() * 1.2; q.y = y === undefined ? 0 : y; q.p.copy(ort).add(G.set(zu() * .3, Math.random() * .3, zu() * .3)); q.v.set(zu(), .5 + Math.random() * 1.1, zu()).multiplyScalar(wucht * (.4 + .6 * Math.random())); if (richtung) q.v.addScaledVector(richtung, wucht * (.5 + Math.random())); q.r.set(Math.random() * 6, Math.random() * 6, 0); q.w.set(zu() * 14, zu() * 14, zu() * 14); q.s.set(g, g * (art === 'stein' ? .7 : .16), g * (.6 + .8 * Math.random())); q.art = art; sNetz.setColorAt(j, ton.setHex(A[0]).multiplyScalar(.75 + .5 * Math.random())); } sNetz.instanceColor.needsUpdate = true; sNetz.visible = true; };
    function splitterTakt(dt) { if (!sNetz || !sNetz.visible) return; let da = false; sp.forEach((q, i) => { if (q.t <= 0) return; q.t -= dt; if (q.t <= 0) { sNetz.setMatrixAt(i, leer); return; } da = true; q.v.y -= 13 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < q.y + q.s.y) { q.p.y = q.y + q.s.y; q.v.y = Math.abs(q.v.y) > 1 ? -q.v.y * .34 : 0; q.v.x *= .6; q.v.z *= .6; q.w.multiplyScalar(.5); } q.r.addScaledVector(q.w, dt); const k = Math.min(1, q.t * 2) * Math.min(1, Math.max(0, q.p.distanceTo(o.kamera().position) - .45)); G.copy(q.s).multiplyScalar(k); sNetz.setMatrixAt(i, M.compose(q.p, Q.setFromEuler(E.set(q.r.x, q.r.y, q.r.z)), G)); }); sNetz.instanceMatrix.needsUpdate = true; sNetz.visible = da; }

    /* ---- Explosion ---- */
    S.knall = function (v, g) {
      g = g || 1; for (let i = 0; i < 24; i++) { const w = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 1.5 * g, h = Math.random(); S.wolke(G.set(v.x + Math.cos(w) * r * (1 - h * .4), v.y + .15 + h * 1.9 * g, v.z + Math.sin(w) * r * (1 - h * .4)), 'feuer', (.45 + Math.random() * .75) * g, V(Math.cos(w) * (3 + Math.random() * 5) * g, 1 + h * 6 * g, Math.sin(w) * (3 + Math.random() * 5) * g), .9 + Math.random() * .7); }
      for (let i = 0; i < 11; i++) S.wolke(G.set(v.x + zu() * .9 * g, v.y + .5 + Math.random() * g, v.z + zu() * .9 * g), 'glut', (.9 + Math.random() * .7) * g, V(zu() * 3 * g, 2 + Math.random() * 3.2 * g, zu() * 3 * g), 1.5);
      for (let i = 0; i < 12; i++) { const w = i / 12 * 6.28; S.wolke(G.set(v.x, v.y + .15, v.z), 'staub', .8 * g, V(Math.cos(w) * 8 * g, .4, Math.sin(w) * 8 * g)); } S.splitter(v, 'blech', 14, 6 * g, null, v.y); S.splitter(v, 'glas', 12, 6 * g, null, v.y);
    };
    /* ---- Brandherd: brennt, bis man ihn loescht ---- */
    const feuer = []; S.brennt = function (ort, gr, dauer) { const f = { ort, gr, t: dauer || 20, n: 0, r: 0 }; feuer.push(f); return f; };
    function feuerTakt(dt) { for (let i = feuer.length - 1; i >= 0; i--) { const f = feuer[i]; f.t -= dt; if (f.t <= 0) { feuer.splice(i, 1); continue; } if (f.ort.distanceTo(o.kamera().position) > 70) continue; const k = Math.min(1, f.t / 4); f.n += dt * 15 * k; f.r += dt * 4.2; while (f.n > 1) { f.n--; S.wolke(G.set(f.ort.x + zu() * .55 * f.gr, f.ort.y + Math.random() * .35 * f.gr, f.ort.z + zu() * .55 * f.gr), 'brand', (.55 + .55 * Math.random()) * f.gr * (.4 + .6 * k)); } while (f.r > 1) { f.r--; S.wolke(G.set(f.ort.x + zu() * .3 * f.gr, f.ort.y + 1.1 * f.gr, f.ort.z + zu() * .3 * f.gr), 'qualm', .62 * f.gr); } } }

    const kiste = new T.BoxGeometry(1, 1, 1); let unterboden = null;
    /* ---- Ein Wagen als Requisit: dieselben Netze, eigene Lage ---- */
    S.wagen = function (vorbild) {
      if (!vorbild) return null; vorbild.updateMatrixWorld(true); const I = new T.Matrix4().copy(vorbild.matrixWorld).invert(), aussen = new T.Group(), innen = new T.Group(); aussen.name = 'Filmwagen'; aussen.add(innen); let h = 0, l = 0, b = 0;
      vorbild.traverse((m) => { if (!m.isMesh || !m.visible || m.isInstancedMesh || !m.geometry.attributes.position) return; const q = new T.Mesh(m.geometry, m.material); q.name = m.name; q.matrixAutoUpdate = false; q.matrix.multiplyMatrices(I, m.matrixWorld); q.castShadow = true; q.receiveShadow = true; innen.add(q); if (/Body|Shell/.test(m.name)) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const k = new T.Box3().copy(m.geometry.boundingBox).applyMatrix4(q.matrix); h = Math.max(h, k.max.y); l = Math.max(l, k.max.z - k.min.z, k.max.x - k.min.x); b = Math.min(k.max.z - k.min.z, k.max.x - k.min.x); aussen.userData.laengs = k.max.z - k.min.z > k.max.x - k.min.x ? 'z' : 'x'; } });
      if (!innen.children.length) return null; h = h || 1.45;
      /* Unterboden: im Flug sieht man ihn, deshalb Auspuff, Tank, Achsen und Welle */
      { const z = aussen.userData.laengs !== 'x', L = l || 4.4, B = b || 1.9, gu = unterboden || (unterboden = [0x55585c, 0x34363a, 0x7a756c].map((f) => new T.MeshPhongMaterial({ color: f, shininess: 40 }))), teil = (x, y, w, t, d, k, f) => { const q = new T.Mesh(kiste, gu[f]); if (z) { q.scale.set(w, t, d); q.position.set(x, .20 + k, y); } else { q.scale.set(d, t, w); q.position.set(y, .20 + k, x); } innen.add(q); }; teil(0, 0, B * .82, .05, L * .78, .03, 1); teil(0, .1, .10, .10, L * .55, -.02, 0); teil(B * .22, -L * .12, .07, .07, L * .62, -.03, 2); teil(B * .22, -L * .36, .26, .13, .55, -.04, 2); teil(-B * .18, -L * .20, .60, .14, .62, -.03, 0); for (const k of [L * .30, -L * .30]) teil(0, k, B * .80, .09, .10, -.01, 0); teil(0, L * .33, .72, .12, .60, -.04, 0); for (const k of [-.55, .55]) teil(k, 0, .08, .07, L * .70, -.01, 0); } innen.position.y = -h * .45; aussen.userData.h = h; aussen.userData.l = l || 4.4; aussen.userData.b = b || 1.9; aussen.userData.innen = innen; return aussen;
    };

    S.takt = function (dt, tag) { hell = .35 + .65 * (tag === undefined ? 1 : tag); feuerTakt(dt); wolkenTakt(dt); splitterTakt(dt); };
    S.leer = () => { for (const w of P) w.t = w.dauer; feuer.length = 0; };
    S.stand = () => ({ wolken: P.filter((w) => w.t < w.dauer).length, splitter: sp.filter((q) => q.t > 0).length, feuer: feuer.length });
    return S;
  };
})();
