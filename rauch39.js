/* ======================= Staub, Rauch und Trümmer 3.9 =======================
   Bisher gab es 26 kleine Wolken, die nach einer halben Sekunde weg waren.
   Hier laufen alle Schwaden der Stadt in EINEM Zeichenaufruf: Staubwelle,
   Rauchsäule, Brandrauch, Rieseln. Dazu Brocken in zwei Formen und Papier.

   Die Staubwelle folgt den Straßen: Trifft eine Schwade auf ein Haus,
   gleitet sie an der Wand entlang, statt hindurchzuziehen.

   window.CITY_RAUCH39(THREE, o) -> { staub, welle, saeule, brocken, papier, takt, dicht }
   o: szene, spar(), boden(x,z,y), haus(x,z,y) -> bool, hell() 0..1, sonne Vector3, kamera, zufall */
(function (root) {
  'use strict';
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x;
  function rauch(T, o) {
    const stufe = o.spar() ? 0 : 1, MAX = stufe ? 620 : 200, V = (x, y, z) => new T.Vector3(x, y, z);
    let saat = 90731; const zf = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + (b - a) * zf();

    /* ================= Schwaden ================= */
    const P = [], frei = []; for (let i = 0; i < MAX; i++) { P.push({ i, t: 0, d: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g0: 1, g1: 2, a: 0, s: 0, dr: 0, w: 0, b: 1, unten: 0, eng: 0, feuer: 0, tief: 0 }); frei.push(MAX - 1 - i); }
    let netz = null, iP, iD, iF; const lebt = [];
    function textur() {
      /* Quellwolke: viele Kugeln in einer Scheibe ergeben die Höhe, daraus die Neigung für das Licht. Zwei verschiedene Schwaden nebeneinander. */
      const N = 256, c = document.createElement('canvas'); c.width = N * 2; c.height = N; const k = c.getContext('2d');
      for (let bild = 0; bild < 2; bild++) {
        const im = k.createImageData(N, N), D = im.data, H = new Float32Array(N * N), K = []; for (let i = 0; i < 58; i++) { const a = zf() * 6.283, q = Math.sqrt(zf()) * .33, r = zw(.055, .19) * (1.15 - q); K.push([.5 + Math.cos(a) * q, .5 + Math.sin(a) * q, r, zw(-.05, .07)]); }
        K.push([.5, .5, .27, -.09]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; let s = 0; for (const [a, b, r, z] of K) { const d = (u - a) ** 2 + (v - b) ** 2; if (d < r * r) { const h = Math.sqrt(r * r - d) + z + .06; if (h > 0) { const q = h * h * h; s += q * q; } } } H[y * N + x] = Math.pow(s, 1 / 6); }
        const G = 34, gi = Float32Array.from({ length: G * G * 2 }, zf), rau = (x, y, f, q) => { const X = x * f, Y = y * f, a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), g = (i, j) => gi[q * G * G + (j % G) * G + i % G]; return (g(a, b) * (1 - s) + g(a + 1, b) * s) * (1 - t) + (g(a, b + 1) * (1 - s) + g(a + 1, b + 1) * s) * t; };
        const B = new Float32Array(N * N), w = 4; for (let g = 0; g < 2; g++) { const Q = g ? B.slice() : H, Z = g ? B : B; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let i = -w; i <= w; i++) s += g ? Q[Math.min(N - 1, Math.max(0, y + i)) * N + x] : Q[y * N + Math.min(N - 1, Math.max(0, x + i))]; Z[y * N + x] = s / (2 * w + 1); } }
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = x / N - .5, dy = y / N - .5, e = klemm(1.0 - Math.hypot(dx, dy) * 2.02, 0, 1), hx = B[y * N + Math.min(N - 1, x + 2)] - B[y * N + Math.max(0, x - 2)], hy = B[Math.min(N - 1, y + 2) * N + x] - B[Math.max(0, y - 2) * N + x], h = klemm(B[i] * 4.4 - .42 * (1 - rau(x / N, y / N, 13, 0)) - .22 * (1 - rau(x / N, y / N, 31, 1)), 0, 1); D[i * 4] = klemm(128 - hx * 1350, 0, 255); D[i * 4 + 1] = klemm(128 + hy * 1350, 0, 255); D[i * 4 + 2] = 255 * klemm(h * Math.min(1, e * 3.2), 0, 1); D[i * 4 + 3] = 255; }
        k.putImageData(im, bild * N, 0);
      }
      const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; return t;
    }
    function bauen() {
      const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
      const attr = (n, s) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }; iP = attr('iP', 4); iD = attr('iD', 4); iF = attr('iF', 4); g.instanceCount = 0;
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { m: { value: null }, sonne: { value: V(.5, .8, .3) }, hell: { value: 1 } }]),
        vertexShader: `attribute vec4 iP, iD, iF; varying vec2 u; varying vec4 vF; varying vec3 vL; varying float vA, vY, vN; uniform vec3 sonne;
          #include <fog_pars_vertex>
          void main() { u = vec2( uv.x * .5 + ( fract( iF.x * 97. ) < .5 ? 0. : .5 ), uv.y ); vF = iF; vA = iD.z; float s = sin( iD.y ), k = cos( iD.y ); vec2 q = vec2( position.x * k - position.y * s, position.x * s + position.y * k ) * iP.w; q.y *= iD.w;
            vec4 mvPosition = viewMatrix * vec4( iP.xyz, 1. ); float ab = -mvPosition.z; vN = smoothstep( .3, 1. , ab / ( iP.w * .55 + .8 ) ); mvPosition.xy += q; vY = iP.y + q.y * abs( viewMatrix[ 1 ][ 1 ] ) - iD.x;
            vec3 l = normalize( ( viewMatrix * vec4( sonne, 0. ) ).xyz ); vL = vec3( l.x * k + l.y * s, -l.x * s + l.y * k, l.z ); gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: `uniform sampler2D m; uniform float hell; varying vec2 u; varying vec4 vF; varying vec3 vL; varying float vA, vY, vN;
          #include <fog_pars_fragment>
          void main() { vec4 t = texture2D( m, u ); float a = smoothstep( .0, .82, t.b ) * vA * vN * smoothstep( -.15, 1.1, vY ); if ( a < .004 ) discard;
            vec3 n = normalize( vec3( ( t.rg - .5 ) * 2., .62 ) ); float li = .5 + .5 * dot( n, vL ); vec3 c = vF.rgb * mix( .50, 1.12, li * li * .5 + li * .5 ) * mix( .16, 1., hell ) * mix( vec3( .82, .92, 1.22 ), vec3( 1. ), hell ); c += vec3( 1.7, .52, .10 ) * vF.w * t.b * ( 1.25 - li );
            gl_FragColor = vec4( c, a );
            #include <fog_fragment>
          }` });
      m.uniforms.m.value = textur(); m.uniforms.sonne.value = o.sonne || V(.5, .8, .3); netz = new T.Mesh(g, m); netz.name = 'Staub und Rauch'; netz.frustumCulled = false; netz.renderOrder = 9; netz.raycast = () => {}; netz.castShadow = netz.receiveShadow = false; netz.visible = false; o.szene.add(netz);
    }
    function neu(x, y, z) {
      let p; if (frei.length) p = P[frei.pop()]; else { /* voll: die älteste, fast verblasste ersetzen */ let b = null, bw = 0; for (let n = 0; n < 24; n++) { const q = lebt[Math.floor(zf() * lebt.length)], w = 1 - q.t / q.d; if (!b || w > bw) { b = q; bw = w; } } p = b; lebt.splice(lebt.indexOf(p), 1); }
      lebt.push(p); p.x = x; p.y = y; p.z = z; p.w = zf() * 6.28; p.dr = zw(-.35, .35); p.b = 1; p.feuer = 0; p.eng = 0; p.tief = 0; p.n = 0; p.zug = 2.2; p.auf = 0; p.unten = o.boden(x, z, y + .5); return p;
    }
    /* Farbe: 0 heller Betonstaub, 1 schwarzer Rauch; ziegel mischt Rot hinein */
    const farbe = (p, russ, ziegel = 0, h = 1) => { p.r = (.86 - .75 * russ + .03 * ziegel) * h; p.gr = (.82 - .72 * russ - .05 * ziegel) * h; p.bl = (.75 - .65 * russ - .10 * ziegel) * h; };

    /** Stoß aus Staub an einer Stelle. */
    function staub(q, w = {}) {
      const n = Math.max(1, Math.round((w.n || 6) * (stufe ? 1 : .5))), g = w.groesse || 1;
      for (let i = 0; i < n; i++) { const p = neu(q.x + zw(-.4, .4) * g, q.y + zw(-.25, .35) * g, q.z + zw(-.4, .4) * g), a = zf() * 6.283, k = zw(.4, 1) * (w.tempo || 1.6) * Math.sqrt(g); p.vx = Math.cos(a) * k + (w.v ? w.v.x * zw(.5, 1.2) : 0); p.vz = Math.sin(a) * k + (w.v ? w.v.z * zw(.5, 1.2) : 0); p.vy = zw(.1, 1) * (w.hoch === undefined ? 1.1 : w.hoch) + (w.v ? w.v.y * zw(.4, 1.1) : 0); p.t = p.d = (w.dauer || 2.4) * zw(.7, 1.25); p.g0 = g * zw(.5, .8); p.g1 = g * zw(1.6, 2.7); p.a = (w.dichte || .5) * zw(.75, 1.1); p.auf = w.auftrieb || 0; p.feuer = w.feuer || 0; farbe(p, w.russ || 0, w.ziegel || 0, zw(.86, 1.08)); }
    }
    /** Rieselnder Putz: dünne Fäden, die nach unten fallen. */
    function rieseln(q, n, w = {}) { for (let i = 0; i < n; i++) { const p = neu(q.x + zw(-1, 1) * (w.breit || .8) * (w.quer ? w.quer.x : 1), q.y, q.z + zw(-1, 1) * (w.breit || .8) * (w.quer ? w.quer.z : 1)); p.vx = zw(-.2, .2); p.vz = zw(-.2, .2); p.vy = zw(-1.5, -.4); p.t = p.d = zw(1, 2); p.g0 = zw(.16, .3); p.g1 = zw(.5, .9); p.a = .42; p.tief = 3.2; p.b = 2.1; farbe(p, 0, w.ziegel || 0); } }

    /** Staubwelle durch die Straßen. kraft 0..1 (1 = Hochhaus). Sie läuft über mehrere Sekunden. */
    const wellen = [], saeulen = [];
    function welle(q, w = {}) { wellen.push({ x: q.x, z: q.z, y: q.y || 0, k: klemm(w.kraft === undefined ? .6 : w.kraft, .1, 1.4), hx: w.hx || 3, hz: w.hz || 3, t: 0, d: w.dauer || 2.2, rest: 0, ziegel: w.ziegel || 0, vor: w.richtung || null }); }
    /** Bleibende Rauchsäule über Trümmern oder einem Brand. */
    function saeule(q, w = {}) { const s = { x: q.x, y: q.y, z: q.z, b: w.breit || 2, k: w.kraft || 1, russ: w.russ === undefined ? .35 : w.russ, feuer: w.feuer || 0, ziegel: w.ziegel || 0, t: 0, d: w.dauer || 40, rest: 0, folgt: w.folgt || null }; if (saeulen.length > 7) saeulen.shift(); saeulen.push(s); return s; }

    function schwaden(dt) {
      for (let i = wellen.length - 1; i >= 0; i--) {
        const w = wellen[i]; w.t += dt; if (w.t > w.d) { wellen.splice(i, 1); continue; }
        const u = w.t / w.d; w.rest += dt * (stufe ? 105 : 36) * w.k * (1 - u * .75); while (w.rest > 1) {
          w.rest--; let a = zf() * 6.283; if (w.vor && zf() < .55) a = Math.atan2(w.vor.z, w.vor.x) + zw(-.8, .8); const c = Math.cos(a), s = Math.sin(a), e = Math.min(w.hx / Math.max(.01, Math.abs(c)), w.hz / Math.max(.01, Math.abs(s))), p = neu(w.x + c * e, w.y + zw(.2, 2.6) * w.k, w.z + s * e), v = zw(11, 25) * (.45 + .55 * w.k) * (1 - u * .45);
          p.vx = c * v; p.vz = s * v; p.vy = zw(.2, 2.6) * w.k; p.eng = 1; p.zug = zw(.42, .68); p.t = p.d = zw(6, 13) * (.6 + .4 * w.k); p.g0 = zw(1.6, 3.2) * (.6 + .5 * w.k); p.g1 = zw(7, 12.5) * (.55 + .5 * w.k); p.a = zw(.58, .88); p.auf = .1; p.b = zw(.62, .9); farbe(p, zw(0, .10), w.ziegel, zw(.84, 1.06)); }
      }
      for (let i = saeulen.length - 1; i >= 0; i--) {
        const s = saeulen[i]; s.t += dt; if (s.t > s.d) { saeulen.splice(i, 1); continue; } if (s.folgt) { s.x = s.folgt.x; s.y = s.folgt.y; s.z = s.folgt.z; }
        const u = s.t / s.d, k = s.k * Math.min(1, s.t * 1.2) * (1 - u * u); s.rest += dt * (stufe ? 5.2 : 2) * (.5 + k); if (s.rest > 1 && k > .04) { s.rest--; const p = neu(s.x + zw(-1, 1) * s.b, s.y + zw(0, .5), s.z + zw(-1, 1) * s.b); p.vx = zw(-.3, .3) + .35; p.vz = zw(-.3, .3) + .2; p.vy = zw(1.3, 2.5) * (.6 + .5 * s.k); p.auf = .28; p.zug = .12; p.t = p.d = zw(7, 11); p.g0 = s.b * zw(.6, 1); p.g1 = s.b * zw(2.8, 4.6) * (.7 + .4 * s.k); p.a = zw(.46, .70) * (.4 + .6 * k); p.feuer = s.feuer * zw(.2, .7); farbe(p, klemm(s.russ + zw(-.12, .12), 0, 1), s.ziegel); }
      }
      for (let i = lebt.length - 1; i >= 0; i--) {
        const p = lebt[i]; p.t -= dt; if (p.t <= 0) { lebt[i] = lebt[lebt.length - 1]; lebt.pop(); frei.push(p.i); continue; }
        const b = Math.exp(-dt * p.zug); p.vx *= b; p.vz *= b; p.vy = p.vy * Math.exp(-dt * Math.min(1.4, p.zug)) + (p.auf - p.tief) * dt; let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; const v = Math.abs(p.vx) + Math.abs(p.vz);
        /* An Hauswänden entlang statt hindurch */
        if (p.eng && v > .6 && (p.n = (p.n + 1) % 3) === 0) { const vor = .10 + 1.1 / v, ax = p.x + p.vx * vor, az = p.z + p.vz * vor; if (o.haus(ax, az, p.y)) { const fx = !o.haus(ax, p.z, p.y), fz = !o.haus(p.x, az, p.y), s = Math.hypot(p.vx, p.vz) * .82; if (fx && (!fz || Math.abs(p.vx) > Math.abs(p.vz))) { p.vx = Math.sign(p.vx || 1) * s; p.vz *= .08; } else if (fz) { p.vz = Math.sign(p.vz || 1) * s; p.vx *= .08; } else { p.vx *= -.25; p.vz *= -.25; p.vy += 1.4; } nx = p.x + p.vx * dt; nz = p.z + p.vz * dt; } }
        p.x = nx; p.z = nz; p.y = Math.max(p.unten + .1, p.y + p.vy * dt); p.w += p.dr * dt; if (p.feuer > 0) p.feuer = Math.max(0, p.feuer - dt * .5);
      }
    }
    const _k = V(0, 0, 0);
    function zeichnen() {
      if (!lebt.length) { if (netz) netz.visible = false; return; } if (!netz) bauen(); const K = o.kamera().position; _k.copy(K);
      for (const p of lebt) p.ab = (p.x - K.x) ** 2 + (p.y - K.y) ** 2 + (p.z - K.z) ** 2; lebt.sort((a, b) => b.ab - a.ab);
      /* Schwaden dicht vor der Kamera füllen das ganze Bild, viele übereinander kosten die Grafikkarte viel.
         Darum ein Vorrat an Bildflächen: Wird er überzogen, fallen Schwaden weg und die übrigen werden dichter. */
      const kam = o.kamera(), f = 1 / Math.tan((kam.fov || 60) * Math.PI / 360), bild = kam.aspect || 1.7; let flaeche = 0;
      for (const p of lebt) { const u = 1 - p.t / p.d; p.g = p.g0 + (p.g1 - p.g0) * (1 - Math.pow(1 - u, 2.4)); p.al = p.a * Math.min(1, u * 14 + .15) * Math.pow(1 - u * u, 1.35); const h = p.g * f / Math.max(1.2, Math.sqrt(p.ab)) * .5; p.fl = Math.min(1.2, h * h / bild); if (p.ab < p.g * p.g * .12) p.fl *= .4; flaeche += p.fl; }
      const vorrat = stufe ? (o.voll && !o.voll() ? 13 : 22) : 7, anteil = Math.min(1, vorrat / Math.max(.01, flaeche)); R.flaeche = flaeche; R.anteil = anteil;
      const A = iP.array, B = iD.array, C = iF.array; let i = 0, n = 0; for (const p of lebt) {
        let al = p.al; if (anteil < 1 && p.fl > .02) { if ((p.i * .61803) % 1 > anteil) continue; al = 1 - Math.pow(1 - Math.min(.97, al), Math.min(2.6, 1 / anteil)); }
        A[i] = p.x; A[i + 1] = p.y + p.g * .16; A[i + 2] = p.z; A[i + 3] = p.g; B[i] = p.unten; B[i + 1] = p.w; B[i + 2] = al; B[i + 3] = 1 / p.b; C[i] = p.r; C[i + 1] = p.gr; C[i + 2] = p.bl; C[i + 3] = p.feuer; i += 4; n++; }
      const g = netz.geometry; g.instanceCount = n; for (const a of [iP, iD, iF]) { a.updateRange.offset = 0; a.updateRange.count = n * 4; a.needsUpdate = true; } netz.material.uniforms.hell.value = klemm(o.hell ? o.hell() : 1, .05, 1); netz.visible = true;
    }
    /** Wie dicht ist der Staub an einer Stelle? 0..1, für Nebel und Husten. */
    function dicht(x, y, z) { let d = 0; for (const p of lebt) { const u = 1 - p.t / p.d, g = p.g0 + (p.g1 - p.g0) * u, q = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (q < g * g * .3) d += p.a * (1 - u) * .5; } return Math.min(1, d); }

    /* ================= Brocken ================= */
    const BM = stufe ? 230 : 80, B = []; let bn = null, bk = null, bAn = false; const H = new T.Object3D(), NUL = new T.Matrix4().makeScale(0, 0, 0), F = new T.Color();
    function brockenBauen() {
      const roh = new T.DodecahedronGeometry(.5, 0), q = roh.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), n = 1 + .22 * Math.sin(x * 31 + y * 17 + z * 23); q.setXYZ(i, x * n * 1.15, y * n * .72, z * n); } roh.computeVertexNormals();
      const mat = new T.MeshStandardMaterial({ color: 0xd6d4d0, roughness: .96 }); for (const [g, name] of [[roh, 'Brocken'], [new T.BoxGeometry(1, .22, .8), 'Platten']]) { const m = new T.InstancedMesh(g, mat, BM); m.name = name; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.raycast = () => {}; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < BM; i++) { m.setMatrixAt(i, NUL); m.setColorAt(i, F.set(0xffffff)); } m.instanceColor.setUsage(T.DynamicDrawUsage); m.visible = false; o.szene.add(m); if (name === 'Brocken') bn = m; else bk = m; }
      for (let i = 0; i < BM * 2; i++) B.push({ i: i % BM, m: i < BM ? bn : bk, t: 0, p: V(), v: V(), r: V(), w: V(), g: 1, ruht: false }); }
    const kopf = [0, 0];
    /** Wirft n Brocken. farben: Liste von Hexwerten. platten: Anteil flacher Stücke. */
    function brocken(q, v, w = {}) {
      if (!bn) brockenBauen(); const n = Math.max(1, Math.round((w.n || 8) * (stufe ? 1 : .5))), l = w.farben || [0x80766b];
      for (let i = 0; i < n; i++) { const a = zf() < (w.platten || 0) ? 1 : 0, b = B[a * BM + (kopf[a] = (kopf[a] + 1) % BM)], s = w.streu === undefined ? 1 : w.streu, k = zf(); b.t = b.d = zw(.75, 1.25) * (w.dauer || 45); b.g = (w.groesse || .4) * (.35 + 1.15 * k * k); b.p.set(q.x + zw(-1, 1) * (w.bx || .5), q.y + zw(-1, 1) * (w.by || .4), q.z + zw(-1, 1) * (w.bz || .5)); b.v.set((v ? v.x : 0) * zw(.45, 1.25) + zw(-2.4, 2.4) * s, (v ? v.y : 0) * zw(.5, 1.2) + zw(-.3, 3.6) * s, (v ? v.z : 0) * zw(.45, 1.25) + zw(-2.4, 2.4) * s); b.r.set(zf() * 6, zf() * 6, zf() * 6); b.w.set(zw(-6, 6), zw(-4, 4), zw(-6, 6)); b.ruht = false; b.n = 0; b.staub = w.staub !== false && b.g > .42; b.ziegel = w.ziegel || 0; b.m.setColorAt(b.i, F.set(l[Math.floor(zf() * l.length)]).multiplyScalar(zw(.78, 1.12))); b.m.instanceColor.needsUpdate = true; } bAn = true;
    }
    function brockenTakt(dt) {
      if (!bAn) return; let da = [false, false], neu_ = [false, false];
      for (const b of B) { if (b.t <= 0) continue; const s = b.m === bn ? 0 : 1; b.t -= dt; da[s] = true; if (b.ruht && b.t > 2) continue; neu_[s] = true;
        if (b.t <= 0) { b.m.setMatrixAt(b.i, NUL); continue; }
        if (!b.ruht) { b.v.y -= 17 * dt; const nx = b.p.x + b.v.x * dt, nz = b.p.z + b.v.z * dt; if ((b.n++ & 3) === 0 && Math.abs(b.v.x) + Math.abs(b.v.z) > 1.5 && b.n > 6 && o.haus(nx + b.v.x * .06, nz + b.v.z * .06, b.p.y)) { b.v.x *= -.3; b.v.z *= -.3; } else { b.p.x = nx; b.p.z = nz; } b.p.y += b.v.y * dt; b.r.addScaledVector(b.w, dt); const y = o.boden(b.p.x, b.p.z, b.p.y + .4) + b.g * (s ? .12 : .3);
          if (b.p.y <= y && b.v.y < 0) { const hart = -b.v.y; b.p.y = y; b.v.y = hart > 2.4 ? hart * zw(.12, .3) : 0; b.v.x *= .55; b.v.z *= .55; b.w.multiplyScalar(.5); if (b.staub && hart > 6) { b.staub = false; staub(b.p, { n: 2, groesse: b.g * 1.5, dauer: 1.6, dichte: .4, hoch: .6, ziegel: b.ziegel }); if (w_auf) w_auf(b.p, b.g, hart); } if (hart < 2.4 && Math.abs(b.v.x) + Math.abs(b.v.z) < .7) { b.ruht = true; if (s) { b.r.x = Math.round(b.r.x / Math.PI) * Math.PI + zw(-.2, .2); b.r.z = Math.round(b.r.z / Math.PI) * Math.PI + zw(-.2, .2); } } } }
        H.position.copy(b.p); H.rotation.set(b.r.x, b.r.y, b.r.z); H.scale.setScalar(b.g * Math.min(1, b.t * .5)); H.updateMatrix(); b.m.setMatrixAt(b.i, H.matrix); }
      for (const [s, m] of [[0, bn], [1, bk]]) { m.visible = da[s]; if (neu_[s]) m.instanceMatrix.needsUpdate = true; } bAn = da[0] || da[1];
    }
    let w_auf = null;

    /* ================= Papier und Asche ================= */
    const PM = stufe ? 110 : 30, Z = []; let pn = null, pi = 0, pAn = false;
    function papier(q, n, w = {}) {
      if (!pn) { pn = new T.InstancedMesh(new T.PlaneGeometry(.21, .30), new T.MeshLambertMaterial({ color: 0xf1eee4, side: T.DoubleSide }), PM); pn.name = 'Papier'; pn.frustumCulled = false; pn.raycast = () => {}; pn.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < PM; i++) { pn.setMatrixAt(i, NUL); Z.push({ t: 0, x: 0, y: 0, z: 0, a: 0, b: 0, v: 0, ph: 0, vx: 0, vz: 0 }); } o.szene.add(pn); }
      for (let i = 0; i < n * (stufe ? 1 : .4); i++) { const p = Z[pi = (pi + 1) % PM]; p.t = zw(14, 26); p.x = q.x + zw(-1, 1) * (w.streu || 2); p.y = q.y + zw(-.5, 2); p.z = q.z + zw(-1, 1) * (w.streu || 2); p.vx = zw(-1, 1) * (w.tempo || 5); p.vz = zw(-1, 1) * (w.tempo || 5); p.v = zw(1, 5); p.a = zf() * 6; p.b = zf() * 6; p.ph = zf() * 6; } pAn = true;
    }
    function papierTakt(dt) {
      if (!pAn) return; pAn = false; for (let i = 0; i < Z.length; i++) { const p = Z[i]; if (p.t <= 0) continue; p.t -= dt; pAn = true; if (p.t <= 0) { pn.setMatrixAt(i, NUL); continue; } const y = o.boden(p.x, p.z, p.y + .4) + .03; if (p.y > y) { p.ph += dt * 3.1; p.v += (-1.15 + .55 * Math.sin(p.ph) - p.v) * Math.min(1, dt * 1.8); p.vx += (Math.cos(p.a) * Math.sin(p.ph) * 1.5 - p.vx) * Math.min(1, dt * 1.1); p.vz += (Math.sin(p.a) * Math.sin(p.ph) * 1.5 - p.vz) * Math.min(1, dt * 1.1); p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(y, p.y + p.v * dt); H.rotation.set(1.2 * Math.sin(p.ph), p.a, .9 * Math.cos(p.ph * .8)); } else H.rotation.set(-Math.PI / 2, 0, p.a); H.position.set(p.x, p.y, p.z); H.scale.setScalar(Math.min(1, p.t)); H.updateMatrix(); pn.setMatrixAt(i, H.matrix); } pn.visible = pAn; pn.instanceMatrix.needsUpdate = true;
    }

    /** Beim Laden alles anlegen, damit der erste Einsturz nicht ruckelt. Liefert die unsichtbaren Netze. */
    function bereit() { if (!netz) { bauen(); netz.visible = false; } if (!bn) brockenBauen(); papier({ x: 0, y: -500, z: 0 }, 0); if (bn) bn.visible = bk.visible = false; return { netze: [netz, bn, bk, pn], textur: netz.material.uniforms.m.value }; }

    const R = { bereit, staub, rieseln, welle, saeule, brocken, papier, dicht, wellen, saeulen, zahl: () => ({ schwaden: lebt.length, brocken: B.filter((b) => b.t > 0).length, wellen: wellen.length, saeulen: saeulen.length }),
      aufschlag: (f) => { w_auf = f; }, laeuft: () => lebt.length > 0 || bAn || pAn || wellen.length > 0 || saeulen.length > 0,
      takt(dt) { if (!R.laeuft()) { if (netz && netz.visible) netz.visible = false; return; } dt = Math.min(dt, .06); schwaden(dt); brockenTakt(dt); papierTakt(dt); }, bild: zeichnen };
    return R;
  }
  root.CITY_RAUCH39 = rauch; if (typeof module !== 'undefined' && module.exports) module.exports = rauch;
})(typeof window === 'undefined' ? globalThis : window);
