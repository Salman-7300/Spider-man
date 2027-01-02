/* ======================= Verwandlung: Arme und Wucht =======================
   Sechs glaenzende Arme, die an den Knochen des Rueckens sitzen, nicht an
   einem festen Punkt hinter der Figur. Beugt, dreht oder duckt sie sich,
   gehen die Ansaetze mit. Jeder Arm hat fuenf Knoten, die ihren Zielen
   nachgezogen werden: im Schlag hart, sonst mit Nachlauf. Der Schlauch
   selbst entsteht im Shader, je Bild gehen nur 42 Punkte hinaus.
   Dazu die Wucht der Treffer: Hiebspuren, Spritzer, Stacheln aus dem
   Boden und eine Welle.
   window.CITY_SYMBIONT(THREE, { szene, boden, sonne, nacht })
     -> { mesh, takt, treffer, spaeter, weg, stand } */
(function () {
  'use strict';
  window.CITY_SYMBIONT = function (T, o) {
    const N = 6, KN = 7, RINGE = 44, SEITEN = 10, SPUR = 12;
    const V = () => new T.Vector3();
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x;
    const glatt = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const misch = (a, b, t) => a + (b - a) * t;
    let saat = 7; const zf = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };   // eigener Zufall
    const U = { nacht: o.nacht || { value: 0 }, sonne: o.sonne || { value: new T.Vector3(.4, .8, .3) }, zeit: { value: 0 } };

    /* ---- Nasser schwarzer Lack: dunkler Grund, Himmel im Streiflicht,
       scharfer Glanzpunkt, violetter Rand, bei Schlaegen laufende Adern ---- */
    const LACK = `uniform float nacht, zeit; uniform vec3 sonne;
      vec3 lack(vec3 n, vec3 v, float ader, float kraft){
        float f = 1. - clamp(dot(n, v), 0., 1.); vec3 r = reflect(-v, n);
        vec3 himmel = mix(mix(vec3(.13, .12, .13), vec3(.66, .76, .92), smoothstep(-.12, .55, r.y)), mix(vec3(.035, .035, .07), vec3(.25, .34, .58), smoothstep(-.1, .6, r.y)), nacht);
        vec3 c = mix(vec3(.022, .021, .038), vec3(.014, .015, .034), nacht) + himmel * (.075 + .72 * f * f * f);
        float g = pow(max(dot(r, normalize(sonne)), 0.), 46.), b = smoothstep(.60, .74, r.y) * (1. - smoothstep(.80, .93, r.y));
        c += vec3(.86, .92, 1.) * (g * mix(1.1, .5, nacht) + b * mix(.30, .26, nacht));
        c += vec3(.27, .20, .74) * pow(f, 2.1) * (.28 + .42 * nacht + .7 * kraft);
        return c + vec3(.56, .33, 1.) * ader * kraft * 1.5; }`;

    /* ---- Die Arme ---- */
    const uK = [], uA = [], uE = [];
    for (let i = 0; i < N * KN; i++) uK.push(V());
    for (let i = 0; i < N; i++) { uA.push(new T.Vector4(0, 1, 0, 0)); uE.push(new T.Vector3(1, 0, 0)); }
    const FORM = `uniform vec3 K[${N * KN}]; uniform vec4 A[${N}]; uniform vec3 E[${N}]; uniform float puls;
      varying vec3 vN, vW, vS;
      void form(out vec3 p, out vec3 n){
        float s = position.x, th = position.y; int i = int(position.z + .5); vec4 a = A[i];
        float u = min(s * a.x, .9999) * 4.; int g = int(floor(u)); float t = u - float(g), t2 = t * t, t3 = t2 * t; int b = i * ${KN} + g;
        vec3 k0 = K[b], k1 = K[b + 1], k2 = K[b + 2], k3 = K[b + 3];
        p = .5 * (2. * k1 + (k2 - k0) * t + (2. * k0 - 5. * k1 + 4. * k2 - k3) * t2 + (3. * k1 - k0 - 3. * k2 + k3) * t3);
        vec3 d = normalize(k2 - k0 + 2. * (2. * k0 - 5. * k1 + 4. * k2 - k3) * t + 3. * (3. * k1 - k0 - 3. * k2 + k3) * t2 + vec3(1e-5));
        vec3 q = normalize(cross(d, E[i]) + vec3(1e-5)), h = cross(d, q);
        /* breiter Ansatz, der aus dem Ruecken waechst, dann schlank */
        float wurzel = exp(-s * 10.), r = (.040 * (1. - .42 * s) + .060 * wurzel) * pow(max(0., 1. - s), .42);
        r *= 1. + .13 * cos(3. * th + s * 26. - puls * .6) * (1. - wurzel);
        r *= 1. + .55 * a.w * exp(-pow((fract(puls * .23 + float(i) * .17) * 1.3 - s) * 7., 2.));
        /* Klinge an der Spitze */
        float kl = a.z * smoothstep(.70, .82, s) * (1. - smoothstep(.80, 1., s));
        float rx = (r + kl * .040) * a.y, ry = r * (1. - .30 * kl) * a.y;
        float c = cos(th), e = sin(th);
        p += q * (c * rx) + h * (e * ry);
        n = normalize(q * (c / max(rx, .002)) + h * (e / max(ry, .002)) );
        n = normalize(n + d * (.85 * wurzel + .55 * smoothstep(.80, 1., s) * a.z));
        vS = vec3(s, th, a.w);
      }`;
    const geo = new T.BufferGeometry(); {
      const p = [], ix = [];
      for (let i = 0; i < N; i++) for (let j = 0; j <= RINGE; j++) for (let k = 0; k <= SEITEN; k++) {
        const n = p.length / 3; p.push(j / RINGE, k / SEITEN * Math.PI * 2, i);
        if (j < RINGE && k < SEITEN) { const m = n + SEITEN + 1; ix.push(n, n + 1, m, n + 1, m + 1, m); }
      }
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setIndex(ix);
    }
    const uArm = { K: { value: uK }, A: { value: uA }, E: { value: uE }, puls: { value: 0 }, nacht: U.nacht, sonne: U.sonne, zeit: U.zeit };
    const mesh = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: uArm, side: T.DoubleSide,
      vertexShader: FORM + 'void main(){ vec3 p, n; form(p, n); vN = n; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragmentShader: `varying vec3 vN, vW, vS; ${LACK}
        void main(){ vec3 v = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, v) < 0.) n = -n;
          float w = abs(fract(vS.y * .4775 + vS.x * 4.2) * 2. - 1.), lauf = .5 + .5 * sin(vS.x * 17. - zeit * 26.);
          float ader = smoothstep(.80, 1., w) * (.35 + .65 * lauf) * smoothstep(.02, .16, vS.x);
          gl_FragColor = vec4(lack(n, v, ader, vS.z), 1.);
          #include <tonemapping_fragment>
        }` }));
    mesh.customDepthMaterial = new T.ShaderMaterial({ uniforms: uArm, side: T.DoubleSide,
      vertexShader: FORM + 'void main(){ vec3 p, n; form(p, n); vN = n; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragmentShader: '#include <packing>\nvoid main(){ gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' });
    mesh.name = 'Symbiont · Ausbruch'; mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.immer = true; o.szene.add(mesh);      // nie durch eine Fernfassung ersetzen (stufen.js)

    const arm = []; for (let i = 0; i < N; i++) arm.push({ s: i % 2 ? 1 : -1, r: (i >> 1) - 1, n: [V(), V(), V(), V(), V()], g: [V(), V(), V(), V(), V()],
      vor: V(), lang: 0, dick: 1, klinge: 0, kraft: 0, spur: [], alt: V(),
      fuss: V(), fvon: V(), fn: V(), fz: V(), ft: 1, fd: .14, sitzt: false });

    /* ---- Hiebspuren: die Flaeche, die eine Klinge ueberstreicht ---- */
    const sGeo = new T.BufferGeometry(), sPos = new Float32Array(N * SPUR * 2 * 3), sAl = new Float32Array(N * SPUR * 2 * 2); {
      const ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < SPUR - 1; j++) { const n = (i * SPUR + j) * 2; ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
      sGeo.setAttribute('position', new T.BufferAttribute(sPos, 3).setUsage(T.DynamicDrawUsage)); sGeo.setAttribute('al', new T.BufferAttribute(sAl, 2).setUsage(T.DynamicDrawUsage)); sGeo.setIndex(ix);
    }
    const spur = new T.Mesh(sGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'attribute vec2 al; varying vec2 q; void main(){ q = al; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 q; void main(){ float k = smoothstep(0., .9, q.y) * q.x, rand = smoothstep(.80, 1., q.y);
        gl_FragColor = vec4(mix(vec3(.10, .05, .26), vec3(.72, .62, 1.), rand * q.x), k * (.40 + .55 * rand)); }` }));
    spur.name = 'Symbiont · Hiebspur'; spur.frustumCulled = false; spur.visible = false; spur.renderOrder = 9; o.szene.add(spur);

    /* ---- Spritzer und Stacheln: ein Programm, zwei Formen ---- */
    const stueckMat = (kraft) => new T.ShaderMaterial({ uniforms: { nacht: U.nacht, sonne: U.sonne, zeit: U.zeit, kraft: { value: kraft } },
      vertexShader: `varying vec3 vN, vW, vL; void main(){ mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        vec3 g = vec3(dot(m[0].xyz, m[0].xyz), dot(m[1].xyz, m[1].xyz), dot(m[2].xyz, m[2].xyz)); vN = mat3(m) * (normal / max(g, vec3(1e-6))); vL = position;
        vec4 p = m * vec4(position, 1.); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `varying vec3 vN, vW, vL; uniform float kraft; ${LACK} void main(){ vec3 v = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, v) < 0.) n = -n;
        float a = smoothstep(.82, 1., abs(fract(atan(vL.z, vL.x) * .4775 + vL.y * 1.7) * 2. - 1.)); gl_FragColor = vec4(lack(n, v, a, kraft), 1.);
        #include <tonemapping_fragment>
      }` });
    const TROPFEN = 56, STACHELN = 34, hilf = new T.Object3D(), NULL = new T.Matrix4().makeScale(0, 0, 0), hoch = new T.Vector3(0, 1, 0);
    function vielfach(g, n, name, kraft) { const m = new T.InstancedMesh(g, stueckMat(kraft), n); m.name = name; m.frustumCulled = false; m.castShadow = false; m.visible = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < n; i++) m.setMatrixAt(i, NULL); o.szene.add(m); return m; }
    const kugel = new T.IcosahedronGeometry(1, 1); kugel.setAttribute('normal', kugel.attributes.position.clone());
    const tropfenNetz = vielfach(kugel, TROPFEN, 'Symbiont · Tropfen', 0);
    const stachelGeo = new T.ConeGeometry(1, 1, 7, 6); stachelGeo.translate(0, .5, 0); {
      const p = stachelGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 + .25 * Math.sin(y * 9)) + y * y * 1.5); } stachelGeo.computeVertexNormals();
    }
    const stachelNetz = vielfach(stachelGeo, STACHELN, 'Symbiont · Stacheln', .4);
    const tropfen = [], stacheln = []; for (let i = 0; i < TROPFEN; i++) tropfen.push({ t: 0, d: 1, p: V(), v: V(), g: 0, y: 0 });
    for (let i = 0; i < STACHELN; i++) stacheln.push({ t: 9, p: V(), b: 0, h: 0, dreh: 0, neig: 0, warte: 0 });
    let tKopf = 0, sKopf = 0;

    /* ---- Welle am Boden ---- */
    const wellen = []; for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
        uniforms: { u: { value: 0 }, saat: { value: i * 3.7 } }, vertexShader: 'varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec2 q; uniform float u, saat; float h(float x){ return fract(sin(x * 91.7 + saat) * 43758.5); }
          float zack(float a, float n){ float x = a * n / 6.28318, i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(mod(i, n)), h(mod(i + 1., n)), f); }
          void main(){ float r = length(q), a = atan(q.y, q.x) + 3.14159;
            float z = zack(a, 23.) * .55 + zack(a, 61.) * .45, vorn = u * (.52 + .48 * z * z * 1.4), hin = max(0., u * 1.5 - .62);
            float strahl = .35 + .65 * zack(a, 97.), band = smoothstep(hin, hin + .16, r) * (1. - smoothstep(vorn - .10, vorn, r)), rand = smoothstep(vorn - .10, vorn - .03, r) * (1. - smoothstep(vorn - .03, vorn, r));
            float al = (band * strahl * .78 + rand * strahl * .55) * (1. - smoothstep(.45, 1., u)); if (al < .01 || r > 1.) discard;
            gl_FragColor = vec4(mix(vec3(.022, .016, .05), vec3(.50, .38, .95), rand * strahl * (1. - u)), min(al, 1.)); }` }));
      m.name = 'Symbiont · Welle'; m.visible = false; m.renderOrder = 6; o.szene.add(m); wellen.push({ m, t: 9, d: .5, r: 1 });
    }

    /* ---- Lage der Figur ---- */
    const F = V(), R = V(), kF = V(), kR = V(), kU = V(), P0 = V(), b = { sp: V(), s1: V(), s2: V(), nk: V(), la: V(), ra: V() }, h1 = V(), h2 = V(), h3 = V(), h4 = V(), tip = V(), dir = V(), ruhe = V(), ruheD = V();
    function lage(L) {
      F.set(Math.sin(L.facing), 0, Math.cos(L.facing)); R.set(-F.z, 0, F.x); P0.copy(L.pos);
      const k = L.knochen;
      if (k && k.spine2 && k.spine1 && k.neck && k.leftarm && k.rightarm) {
        (k.spine || k.spine1).getWorldPosition(b.sp); k.spine1.getWorldPosition(b.s1); k.spine2.getWorldPosition(b.s2); k.neck.getWorldPosition(b.nk); k.leftarm.getWorldPosition(b.la); k.rightarm.getWorldPosition(b.ra);
      } else {
        const y = (v, h) => v.copy(P0).setY(P0.y + h); y(b.sp, 1.0); y(b.s1, 1.13); y(b.s2, 1.27); y(b.nk, 1.5); y(b.la, 1.42).addScaledVector(R, -.18); y(b.ra, 1.42).addScaledVector(R, .18);
      }
      kU.subVectors(b.nk, b.s1).normalize(); kR.subVectors(b.ra, b.la).normalize(); kF.crossVectors(kU, kR).normalize(); kR.crossVectors(kF, kU).normalize();
    }
    /* Ansatz im Ruecken: oben zwischen den Schulterblaettern, mittig am
       Schulterblatt, unten an der Lende. Beginnt IM Koerper. */
    function ansatz(a) {
      const p = a.n[0], s = a.s;
      if (a.r > 0) p.lerpVectors(b.s2, b.nk, .42).addScaledVector(kR, s * .080);
      else if (a.r === 0) p.lerpVectors(b.s1, b.s2, .92).addScaledVector(kR, s * .096);
      else p.lerpVectors(b.sp, b.s1, .70).addScaledVector(kR, s * .056);
      p.addScaledVector(kF, -.030);
      if (a.r > 0) a.vor.copy(kF).multiplyScalar(-.62).addScaledVector(kU, .70).addScaledVector(kR, s * .42);
      else if (a.r === 0) a.vor.copy(kF).multiplyScalar(-.74).addScaledVector(kU, .22).addScaledVector(kR, s * .70);
      else a.vor.copy(kF).multiplyScalar(-.82).addScaledVector(kU, -.12).addScaledVector(kR, s * .56);
      a.vor.normalize(); a.g[0].copy(p);
    }
    const ort = (v, r, u, f) => v.copy(P0).addScaledVector(R, r).addScaledVector(F, f).setY(P0.y + u);
    const richt = (v, r, u, f) => v.set(0, u, 0).addScaledVector(R, r).addScaledVector(F, f).normalize();

    /* Lauernd: oben ueber den Schultern, seitlich weit, unten an der Huefte,
       alle Spitzen nach vorn. */
    function lauern(a, i) {
      const s = a.s, z = zeit, w = Math.sin(z * 1.9 + i * 1.37), v = Math.sin(z * 2.7 + i * 2.1);
      if (a.r > 0) { ort(ruhe, s * (.46 + .07 * w), 1.90 + .08 * v, .42 + .09 * w); richt(ruheD, -s * .12, -.95, .8); }
      else if (a.r === 0) { ort(ruhe, s * (.92 + .07 * v), 1.34 + .09 * w, .34 + .09 * v); richt(ruheD, -s * .62, -.30, .9); }
      else { ort(ruhe, s * (.74 + .06 * w), .62 + .07 * v, .20 + .09 * w); richt(ruheD, -s * .50, .42, .9); }
    }

    /* ---- Schlagmuster ----
       w = ausholen 0..1, z = zuschlagen 0..1 (1 im Treffer), n = durchziehen
       0..1 danach. Jedes setzt Spitze und Richtung der Spitze und liefert
       [Griff am Ansatz, Griff an der Spitze, Klinge]. */
    const RAUS = [.55, .5, 1];
    const MUSTER = {
      /* drei Krallen einer Seite reissen quer durch das Ziel, die anderen
         drei stemmen sich in den Boden */
      kralle(a, i, H, w, z, n) {
        const g = H.s;
        if (a.s !== g && !H.beide) {
          if (H.luft) { ort(tip, -g * (.95 + .1 * a.r), 1.55 + .38 * a.r, -.62); richt(dir, -g * .5, .2, -.8); return [.5, .4, .3]; }
          const k = a.r + 1; ort(tip, -g * (.62 + .20 * k), 0, -.88 + .62 * k); tip.y = o.boden(tip.x, tip.z, P0.y + .4) + .01; richt(dir, -g * .16, -1, 0); return [.62, .62, .55];
        }
        const sg = H.beide ? a.s : g, sn = Math.pow(klemm(z * 1.06 - (1 - a.r) * .03, 0, 1), 2.1), phi = misch(2.25, -.06, sn) - n * 1.25, rad = misch(1.28, H.d + .22, glatt(.25, 1, sn)) * (1 - .16 * n);
        ort(tip, sg * Math.sin(phi) * rad, H.h + .66 * (1 - sn) + a.r * .20 - .50 * n, Math.cos(phi) * rad);
        richt(dir, sg * (Math.sin(phi) * .62 - Math.cos(phi) * .60), -.22, Math.cos(phi) * .62 + Math.sin(phi) * .60); return RAUS;
      },
      /* alle sechs drehen sich zu einem Speer zusammen und stossen durch */
      speer(a, i, H, w, z, n) {
        const sn = Math.pow(z, 2.5), al = i * Math.PI / 3 + H.zeit * 9, rad = misch(.36, .045, sn);
        ort(tip, H.s * misch(.40, .0, sn) + Math.cos(al) * rad, misch(2.12, H.h, sn) + Math.sin(al) * rad, misch(-.98, H.d + .34, sn) + .50 * n);
        richt(dir, 0, -.42 * (1 - sn) - .10, 1); return [.62, misch(.45, .95, sn), 1, H.s * .24, .40 * sn];
      },
      /* beide Seiten hoch ueber den Kopf, dann nieder bis in den Boden */
      pranke(a, i, H, w, z, n) {
        const sn = Math.pow(klemm(z * 1.04 - (1 - a.r) * .02, 0, 1), 2.4), psi = misch(2.05, .02, sn) - n * .98, rad = misch(1.28, H.d + .24, sn) + .34 * n;
        const q = a.s * misch(.86 + .16 * a.r, .17 + .12 * (a.r + 1), sn);
        ort(tip, q, 1.36 + Math.sin(psi) * rad, Math.cos(psi) * rad + .13 * a.r); if (!H.luft) tip.y = Math.max(tip.y, o.boden(tip.x, tip.z, P0.y + .4) + .03);
        richt(dir, -a.s * .14, -Math.cos(psi) + Math.sin(psi) * .40, Math.sin(psi) + Math.cos(psi) * .40); return [.62, .55, 1.15];
      },
      /* von unten durch das Ziel nach oben */
      riss(a, i, H, w, z, n) {
        const sn = Math.pow(z, 1.8), psi = misch(-1.12, .10, sn) + 1.22 * n, rad = misch(1.15, H.d + .16, sn) + .55 * n;
        ort(tip, a.s * (misch(.66, .15, sn) + .24 * n) + a.r * .10 * a.s, 1.22 + Math.sin(psi) * rad, Math.cos(psi) * rad + .06 * a.r);
        richt(dir, 0, Math.cos(psi) + Math.sin(psi) * .4, -Math.sin(psi) + Math.cos(psi) * .4); return RAUS;
      },
      /* Stern ueber dem Kopf, mit dem Fuss zusammen in den Boden */
      stampf(a, i, H, w, z, n) {
        const al = (i + .5) * Math.PI / 3, sn = Math.pow(z, 2.6), rad = misch(.62, 1.55, sn), x = Math.sin(al), y = Math.cos(al);
        ort(tip, x * rad, misch(2.45, 0, sn), y * rad); if (sn > .5) tip.y = misch(tip.y, o.boden(tip.x, tip.z, P0.y + .4), sn * sn);
        richt(dir, x * misch(.7, .22, sn), misch(.5, -1, sn), y * misch(.7, .22, sn)); return [.85, .75, 1];
      },
      /* die Spitzen kreisen das Ziel ein und ziehen zu */
      sog(a, i, H, w, z, n) {
        const al = i * Math.PI / 3 + H.zeit * 11, rad = misch(1.05, .33, z * z);
        ort(tip, Math.cos(al) * rad, H.h + .22 * a.r, H.d * misch(.6, 1, w) + Math.sin(al) * rad); richt(dir, -Math.sin(al), 0, Math.cos(al)); return [.5, .4, .4];
      }
    };

    /* ---- An der Wand: sechs Beine ----
       Jeder Arm hat einen Punkt an der Fassade, an dem er sitzt. Entfernt
       sich der Koerper davon, setzt er um - immer nur drei zugleich, wie
       bei einer Spinne. "Oben" ist die Richtung des Rueckens: klettert
       die Figur seitwaerts oder kopfueber, drehen sich die Beine mit. */
    const wU = V(), wQ = V(), wN = V(), heim = V();
    const BEIN = [[1.02, -.78], [1.46, .10], [.96, 1.02]];        // seitlich, hoch: unten, Mitte, oben
    const LAUFBEIN = [[1.00, -1.00], [1.34, .06], [.86, 1.05]];
    function wandBeine(dt, L) {
      const W = L.wand; wN.copy(W.n); wU.copy(kU).addScaledVector(wN, -kU.dot(wN)); if (wU.lengthSq() < .04) wU.set(0, 1, 0); wU.normalize();
      wQ.crossVectors(wN, wU).normalize(); if (wQ.dot(kR) < 0) wQ.negate();
      if (W.boden) { wU.copy(W.blick); wQ.set(-wU.z, 0, wU.x); if (wQ.dot(kR) < 0) wQ.negate(); }
      const v = W.v.length(), dauer = W.boden ? klemm(.17 - v * .008, .07, .17) : klemm(.20 - v * .012, .075, .20), vorlauf = W.boden ? Math.min(1.05, v * (dauer + .03)) : Math.min(.55, v * (dauer + .05));
      const oben = [0, 0]; for (let i = 0; i < N; i++) if (arm[i].ft < 1) oben[(i % 2 + (i >> 1)) % 2]++;
      for (let i = 0; i < N; i++) {
        const a = arm[i], g = (i % 2 + (i >> 1)) % 2, B = (W.boden ? LAUFBEIN : BEIN)[a.r + 1];
        heim.copy(b.s2).addScaledVector(wQ, a.s * B[0]).addScaledVector(wU, B[1]); if (v > .3) heim.addScaledVector(W.v, vorlauf / v);
        if (!a.sitzt) { a.fuss.copy(a.n[4]); a.fvon.copy(a.fuss); a.sitzt = true; a.ft = 1; a.weit = 9; }
        if (a.fuss.distanceTo(a.n[0]) > 3.6) { W.punkt(heim, a.fuss); a.ft = 1; a.weit = 0; continue; }   // versetzt worden
        const d = a.weit || heim.distanceTo(a.fuss) * (W.boden ? .8 : 1);
        if (a.ft >= 1 && (d > 1.0 || d > (v > .3 ? (W.boden ? .62 : .34) : .5) && !oben[1 - g])) {
          a.weit = 0; W.punkt(heim, a.fz); a.fvon.copy(a.fuss); a.ft = 0; a.fd = dauer; oben[g]++;
        }
        if (a.ft < 1) {
          a.ft = Math.min(1, a.ft + dt / a.fd); const t = a.ft, k = t * t * (3 - 2 * t); a.fuss.lerpVectors(a.fvon, a.fz, k).addScaledVector(wN, Math.sin(t * Math.PI) * (W.boden ? .42 : .30));
          if (a.ft >= 1) { a.fuss.copy(a.fz); a.kraft = Math.max(a.kraft, .55); if (L.tritt) L.tritt(a.fuss, v); }
        }
      }
    }

    /* ---- Ablauf ---- */
    let zeit = 0, hieb = null, bereit = 0, auf = -1, aufMax = .8, sichtbar = false, wagen = [];
    const altP = V(), RUHE = .84;
    function takt(dt, L) {
      zeit += dt; U.zeit.value = zeit; dt = Math.min(dt, .1);
      for (let i = wagen.length - 1; i >= 0; i--) if ((wagen[i].t -= dt) <= 0) { const f = wagen[i].f; wagen.splice(i, 1); f(); }
      stuecke(dt);
      if (!L || !L.darf) { aus(); return; }
      lage(L);
      /* Schlag: laeuft am Angriff mit, das Durchziehen danach auf eigener Uhr */
      const A = L.angriff;
      if (A) {
        if (!hieb || hieb.von !== A.von) hieb = { von: A.von, m: MUSTER[A.muster] || MUSTER.kralle, s: A.s, beide: !!A.beide, luft: !!A.luft, zeit: 0, nach: 0, u: 0, d: 1, h: 1.2 };
        hieb.u = A.u; hieb.d = A.d; hieb.h = A.h; hieb.zeit += dt; if (A.u >= 1) hieb.nach += dt;
      } else if (hieb) { hieb.zeit += dt; if (hieb.u < 1) hieb = null; else hieb.nach += dt; }
      if (hieb && hieb.nach > .42) hieb = null;
      auf = L.auf; /* Die Arme bleiben draussen, solange er verwandelt ist: im Kampf gespannt, sonst locker */ bereit += ((L.kampf || hieb ? 1 : L.zu > 0 ? 0 : RUHE) - bereit) * (1 - Math.exp(-dt * (L.kampf || hieb ? 14 : 7)));
      const neu = !sichtbar, weit = altP.distanceTo(P0), sprung = weit > 5; h4.subVectors(P0, altP); altP.copy(P0);
      let da = false, wild = 0; const wand = L.wand && auf < 0 && !(L.zu > 0); if (wand) { hieb = null; wandBeine(dt, L); } else for (const a of arm) a.sitzt = false;
      for (let i = 0; i < N; i++) {
        const a = arm[i]; h3.copy(a.n[4]); ansatz(a); lauern(a, i); tip.copy(ruhe); dir.copy(ruheD);
        let g1 = .86, g2 = .74, q = 0, hu = 0, kl = .25, en = 0, rate = 13, lang = bereit, dick = 1;
        if (hieb) {
          const u = hieb.u, w = glatt(0, .42, Math.max(u, hieb.zeit * 6)), z = klemm((u - .42) / .50, 0, 1), n = 1 - Math.pow(1 - klemm(hieb.nach / .11, 0, 1), 2), zur = glatt(.17, .40, hieb.nach), nah = w * (1 - zur);
          h1.copy(tip); h2.copy(dir); const g = hieb.m(a, i, hieb, w, z, n);
          tip.lerpVectors(h1, tip, nah); dir.lerpVectors(h2, dir, nah).normalize(); g1 = misch(g1, g[0], nah); g2 = misch(g2, g[1], nah); kl = misch(kl, g[2], nah); q = (g[3] || 0) * nah; hu = (g[4] || 0) * nah;
          en = glatt(.35, .95, u) * (1 - glatt(.10, .34, hieb.nach)); rate = z > 0 && zur < .3 ? 62 : misch(13, 30, nah); lang = Math.max(lang, glatt(0, .3, Math.max(u, hieb.zeit * 7))); dick = 1 + .38 * nah;
        }
        if (wand && L.wand.boden) { /* Laufen: die Spitzen stechen von oben in den Boden */ tip.copy(a.fuss); dir.copy(wN).negate().addScaledVector(wQ, -a.s * .30).normalize(); g1 = .80; g2 = 1.05; kl = .75; rate = 70; lang = 1; dick = 1.18; en = a.ft < 1 ? .30 : .06; }
        else if (wand) { tip.copy(a.fuss); dir.copy(wN).negate().addScaledVector(wQ, a.s * .25).normalize(); g1 = .95; g2 = .92; kl = .55; rate = 70; lang = 1; dick = 1.25; en = a.ft < 1 ? .35 : .08; }
        /* Gepackt: die Spitze legt sich seitlich um den Koerper */
        const gr = L.griff && L.griff.find((x) => x.arme.includes(i));
        if (gr) {
          const um = gr.arme.indexOf(i), n = gr.arme.length, w = um * Math.PI * 2 / n + (n === 2 ? 0 : .5), c = Math.cos(w), e = Math.sin(w), k = gr.k;
          h1.copy(gr.ort).addScaledVector(R, c * .25).addScaledVector(F, -.12 + .10 * Math.sin(zeit * 9 + i)); h1.y += e * .30;
          h2.copy(R).multiplyScalar(-c * .55).addScaledVector(F, .8); h2.y -= e * .5; h2.normalize();
          tip.lerp(h1, k); dir.lerp(h2, k).normalize(); g1 = misch(g1, .8, k); g2 = misch(g2, .45, k); kl = misch(kl, .1, k); rate = k > .96 ? 400 : 60; lang = Math.max(lang, glatt(0, .2, k)); dick = 1 + .55 * k; en = Math.max(en, .35 + .65 * gr.wucht);
        }
        if (auf >= 0) {
          /* Ausbruch: Stern nach hinten heraus, peitschen, dann lauern oder einziehen */
          const t = auf, sch = glatt(.02, .24, t), wk = i * 1.047 + .52, dr = 5.4 * t * a.s, c = Math.cos(wk + .35 * Math.sin(dr)), e = Math.sin(wk + .35 * Math.sin(dr)), x = glatt(.62, 1, t);
          h1.copy(P0).addScaledVector(R, a.s * Math.abs(c) * 1.45 + .25 * Math.sin(dr * 1.7 + i)).addScaledVector(F, misch(-.95, .15, glatt(.2, .62, t)) + .3 * Math.sin(dr * 2.3 + i * 2)).setY(P0.y + 1.35 + a.r * .95 + .30 * Math.sin(dr * 2 + i * 1.7));
          richt(h2, a.s * .8, a.r * .7 + .3 * Math.sin(dr * 2.6 + i), misch(-.6, .7, glatt(.25, .7, t)));
          tip.lerpVectors(h1, tip, x); dir.lerpVectors(h2, dir, x).normalize(); lang = Math.max(lang * glatt(.5, .9, t), sch * (L.kampf ? 1 : 1 - (1 - RUHE) * glatt(.70, .97, t))); en = Math.max(en, 1 - glatt(.35, .9, t)); dick = Math.max(dick, 1.22 * (1 - .3 * t)); kl = .6; rate = 24;
        }
        if (L.zu > 0) { lang = Math.min(lang === 0 ? 1 : lang, L.zu); en = L.zu; }
        a.lang = lang; a.klinge = kl; a.dick = dick; a.kraft += (en - a.kraft) * (1 - Math.exp(-dt * 30));
        /* Bezier Ansatz -> Spitze, daraus die drei Zwischenknoten */
        const p0 = a.n[0], len = p0.distanceTo(tip); h1.copy(p0).addScaledVector(a.vor, g1 * Math.max(.5, len * .62)); h2.copy(tip).addScaledVector(dir, -g2 * Math.max(.5, len * .7)); if (q || hu) { h2.addScaledVector(R, q); h2.y += hu; }
        for (let j = 1; j < 4; j++) { const t = j / 4, m = 1 - t; a.g[j].set(0, 0, 0).addScaledVector(p0, m * m * m).addScaledVector(h1, 3 * m * m * t).addScaledVector(h2, 3 * m * t * t).addScaledVector(tip, t * t * t); }
        a.g[4].copy(tip);
        for (let j = 1; j < 5; j++) {
          const p = a.n[j]; if (neu || sprung) { p.copy(a.g[j]); if (neu) p.lerp(p0, .85); continue; }
          p.addScaledVector(h4, rate > 40 ? 1 : .94 - .05 * j); const k = rate > 40 ? rate : rate * (1.45 - .13 * j); p.lerp(a.g[j], 1 - Math.exp(-dt * k));
        }
        if (lang > .02) da = true;
        /* hinaus an den Shader, mit gedachten Punkten vor und hinter dem Arm */
        const B = i * KN; uK[B].copy(p0).addScaledVector(a.vor, -.55 * p0.distanceTo(a.n[1]) - .05); for (let j = 0; j < 5; j++) uK[B + 1 + j].copy(a.n[j]); uK[B + 6].copy(a.n[4]).multiplyScalar(2).sub(a.n[3]);
        uA[i].set(klemm(lang, 0, 1), dick, kl, a.kraft);
        h1.subVectors(a.n[4], p0); h2.subVectors(a.n[2], p0); h1.cross(h2); if (h1.lengthSq() > 1e-4) { h1.normalize(); if (h1.dot(uE[i]) < 0) h1.negate(); uE[i].lerp(h1, neu ? 1 : .35).normalize(); }
        /* Spur nur, wenn die Spitze wirklich schlaegt */
        const v = dt > 0 && !neu && !sprung ? h3.add(h4).distanceTo(a.n[4]) / dt : 0; if (v > 7 && a.kraft > .4 && lang > .9 && hieb) { a.spur.unshift({ a: a.n[4].clone(), b: a.n[4].clone().lerp(a.n[3], .95), t: 0 }); wild++; }
      }
      uArm.puls.value = zeit * 7 + (hieb ? hieb.zeit * 20 : 0);
      sichtbar = da; mesh.visible = da; spurZeigen(dt);
    }
    function aus() { hieb = null; bereit = 0; for (const a of arm) a.sitzt = false; sichtbar = false; mesh.visible = false; for (const a of arm) { a.lang = 0; a.kraft = 0; a.spur.length = 0; } spur.visible = false; }
    function spurZeigen(dt) {
      let an = false;
      for (let i = 0; i < N; i++) {
        const s = arm[i].spur; for (const q of s) q.t += dt; while (s.length && (s[s.length - 1].t > .15 || s.length > SPUR)) s.pop();
        for (let j = 0; j < SPUR; j++) { const q = s[Math.min(j, s.length - 1)], k = (i * SPUR + j) * 2, f = q && s.length > 2 ? 1 - q.t / .15 : 0; if (f > 0) an = true;
          if (q) { q.a.toArray(sPos, k * 3); q.b.toArray(sPos, k * 3 + 3); } sAl[k * 2] = sAl[k * 2 + 2] = klemm(f, 0, 1) * (j < s.length ? 1 : 0); sAl[k * 2 + 1] = 1; sAl[k * 2 + 3] = 0; }
      }
      spur.visible = an; if (an) { sGeo.attributes.position.needsUpdate = true; sGeo.attributes.al.needsUpdate = true; }
    }

    /* ---- Spritzer, Stacheln, Wellen ---- */
    function stuecke(dt) {
      let an = false;
      if (tropfenNetz.visible) { for (let i = 0; i < TROPFEN; i++) { const q = tropfen[i]; if (q.t <= 0) continue; q.t -= dt;
        if (q.t <= 0) { tropfenNetz.setMatrixAt(i, NULL); continue; } an = true;
        if (q.p.y > q.y) { q.v.y -= 21 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y <= q.y) { q.p.y = q.y; q.t = Math.min(q.t, .75); q.d = q.t; } }
        const v = q.v.length(), liegt = q.p.y <= q.y, s = q.g * Math.min(1, q.t * 3.2); hilf.position.copy(q.p);
        if (liegt) { hilf.quaternion.set(0, 0, 0, 1); hilf.scale.set(s * 1.9, s * .16, s * 1.9); } else { hilf.quaternion.setFromUnitVectors(hoch, h1.copy(q.v).multiplyScalar(1 / (v || 1))); const l = 1 + Math.min(2.4, v * .17); hilf.scale.set(s / Math.sqrt(l), s * l, s / Math.sqrt(l)); }
        hilf.updateMatrix(); tropfenNetz.setMatrixAt(i, hilf.matrix); } tropfenNetz.instanceMatrix.needsUpdate = true; tropfenNetz.visible = an; }
      if (stachelNetz.visible) { an = false; for (let i = 0; i < STACHELN; i++) { const q = stacheln[i]; if (q.t > 5) continue; q.t += dt; const t = q.t - q.warte; if (t < 0) { an = true; continue; }
        const k = t < .085 ? Math.pow(t / .085, .6) * 1.14 : t < .16 ? misch(1.14, 1, (t - .085) / .075) : t < .50 ? 1 : 1 - glatt(.50, .82, t); if (t > .82) { q.t = 9; stachelNetz.setMatrixAt(i, NULL); continue; } an = true;
        hilf.position.copy(q.p); hilf.rotation.set(0, q.dreh, -q.neig, 'YXZ'); hilf.scale.set(q.b * (.55 + .45 * k), q.h * k + .001, q.b * (.55 + .45 * k)); hilf.updateMatrix(); stachelNetz.setMatrixAt(i, hilf.matrix); } stachelNetz.instanceMatrix.needsUpdate = true; stachelNetz.visible = an; }
      for (const w of wellen) if (w.m.visible) { w.t += dt; const u = w.t / w.d; if (u >= 1) w.m.visible = false; else w.m.material.uniforms.u.value = 1 - Math.pow(1 - u, 2.4); }
    }
    function spritzer(p, dx, dz, n, kraft, y) {
      for (let k = 0; k < n; k++) { const q = tropfen[tKopf]; tKopf = (tKopf + 1) % TROPFEN; q.p.copy(p); q.y = y; q.t = q.d = .5 + zf() * .45; q.g = .016 + .034 * zf() * zf() * kraft + .008 * kraft;
        q.v.set(dx * (.5 + zf()) + (zf() - .5) * 1.7, .15 + zf() * 1.15, dz * (.5 + zf()) + (zf() - .5) * 1.7).normalize().multiplyScalar((3.2 + zf() * 6.5) * (.7 + .45 * kraft)); } tropfenNetz.visible = true;
    }
    /* offen = 0: rundum, sonst halber Oeffnungswinkel um die Schlagrichtung */
    function stechen(p, dx, dz, n, von, bis, offen, gr) {
      const mitte = Math.atan2(dx, dz);
      for (let k = 0; k < n; k++) { const f = (k + .5) / n, rad = misch(von, bis, offen ? Math.sqrt(f) : (k % 3) / 2 * .8 + zf() * .2), w = offen ? mitte + (zf() - .5) * 2 * offen : f * Math.PI * 2 + zf() * .2, x = p.x + Math.sin(w) * rad, z = p.z + Math.cos(w) * rad, y = o.boden(x, z, p.y + .4);
        const q = stacheln[sKopf], nr = sKopf; sKopf = (sKopf + 1) % STACHELN; if (Math.abs(y - p.y) > .35) { q.t = 9; stachelNetz.setMatrixAt(nr, NULL); continue; }
        q.p.set(x, y - .04, z); q.t = 0; q.warte = rad * .035; q.b = (.055 + .06 * zf()) * gr; q.h = (.42 + .70 * zf()) * gr * (1.15 - .45 * (rad - von) / (bis - von || 1)); q.dreh = w - Math.PI / 2 + (zf() - .5) * .6; q.neig = .10 + .28 * zf(); } stachelNetz.visible = true;
    }
    function welle(p, r, d) { const w = wellen.reduce((a, c) => c.t / c.d > a.t / a.d ? c : a); w.t = 0; w.d = d; w.m.position.set(p.x, p.y + .05, p.z); w.m.scale.set(r, 1, r); w.m.rotation.y = zf() * 6; w.m.material.uniforms.u.value = 0; w.m.visible = true; }
    /* art: leicht, schwer, pranke, stampf, auf */
    function treffer(art, p, dx, dz, bodenY) {
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const y = bodenY === undefined ? p.y - 1.2 : bodenY;
      if (art === 'auf') { spritzer(p, 0, 0, 22, 1, y); welle(h1.set(p.x, y, p.z), 3.4, .55); return; }
      spritzer(p, dx, dz, art === 'leicht' ? 9 : art === 'schwer' ? 18 : 26, art === 'leicht' ? .7 : 1.1, y);
      if (art === 'pranke') { h2.set(p.x, y, p.z); welle(h2, 3.6, .5); stechen(h2, dx, dz, 15, .25, 2.7, .62, 1.05); }
      else if (art === 'stampf') { h2.set(p.x, y, p.z); welle(h2, 4.6, .6); stechen(h2, dx, dz, 28, 1.05, 2.6, 0, 1.15); }
    }
    return { mesh, takt, treffer, spaeter: (t, f) => wagen.push({ t, f }), weg: aus,
      stand: () => ({ sichtbar, bereit, hieb: hieb && { u: hieb.u, nach: hieb.nach }, arme: arm.map((a) => ({ wurzel: a.n[0].toArray(), spitze: a.n[4].toArray(), lang: a.lang })) }) };
  };
})();
