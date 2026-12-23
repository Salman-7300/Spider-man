/* ======================= Brunnenwasser =======================
   Echte Wasserflaechen mit Wellenringen, Ueberlauf als Vorhang, Fontaenen
   aus Tropfen, Gischt und Licht unter Wasser. Alles laeuft im Shader, je
   Brunnen vier Zeichenaufrufe.
   window.CITY_BRUNNEN(THREE, { gruppe, liste, sonne }) -> { takt } */
(function () {
  'use strict';
  window.CITY_BRUNNEN = function (T, o) {
    const U = { zeit: { value: 0 }, nacht: { value: 0 }, sonne: o.sonne || { value: new T.Vector3(.4, .8, .3) } };
    const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const LAERM = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat rau(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }\n';
    const bau = [];
    function dazu(m, name, ord) { m.name = 'Brunnen · ' + name; m.renderOrder = ord; m.castShadow = false; o.gruppe.add(m); bau.push(m); return m; }

    /* ---- Wasserspiegel: Wellenringe von den Einschlaegen, Himmel, Glanz, Schaum ---- */
    function spiegel(x, y, z, r, ringe, tief) {
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { zeit: U.zeit, nacht: U.nacht, sonne: U.sonne, R: { value: r }, ringA: { value: ringe[0] }, ringB: { value: ringe[1] }, tief: { value: tief } },
        vertexShader: 'varying vec2 q; varying vec3 w; void main(){ q = position.xz; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
        fragmentShader: `varying vec2 q; varying vec3 w; uniform float zeit, nacht, R, ringA, ringB, tief; uniform vec3 sonne; ${LAERM}
          float welle(vec2 p){ float r = length(p), a = atan(p.y, p.x); float h = 0.;
            h += .55 * sin((r - ringA) * 9. - zeit * 7. * sign(r - ringA)) * exp(-abs(r - ringA) * .9);
            if (ringB > 0.) h += .45 * sin((r - ringB) * 12. - zeit * 8. * sign(r - ringB)) * exp(-abs(r - ringB) * 1.3);
            h += .5 * (rau(p * 3.1 + vec2(zeit * .7, -zeit * .5)) + rau(p * 6.3 - vec2(zeit * .9, zeit * .6)) * .6 - .8);
            return h; }
          void main(){ float r = length(q), e = .05; float h = welle(q); vec2 g = vec2(welle(q + vec2(e, 0.)) - h, welle(q + vec2(0., e)) - h) / e;
            vec3 n = normalize(vec3(-g.x * .075, 1., -g.y * .075)), v = normalize(cameraPosition - w); float f = .05 + .95 * pow(1. - max(0., dot(n, v)), 4.2);
            vec3 rf = reflect(-v, n); float wolke = smoothstep(.45, .75, rau(rf.xz * 2.2 / (.3 + abs(rf.y)) + 3.));
            vec3 himmel = mix(mix(vec3(.62, .77, .90), vec3(.30, .52, .82), clamp(rf.y, 0., 1.)) + .16 * wolke, vec3(.05, .07, .14), nacht);
            /* Boden des Beckens: Kacheln mit Lichtnetz, durch die Wellen verzerrt */
            vec2 b = q + g * .05 * tief; vec2 k = abs(fract(b * 2.4) - .5); float fuge = smoothstep(.46, .49, max(k.x, k.y));
            float netz = pow(1. - abs(rau(b * 2.6 + zeit * .45) - rau(b * 2.9 - zeit * .4 + 7.)), 9.);
            vec3 grund = mix(vec3(.10, .42, .50), vec3(.05, .26, .36), r / R) * (1. - .22 * fuge) + vec3(.35, .55, .5) * netz * .55 * (1. - nacht);
            grund = mix(grund, grund * .22 + vec3(.05, .55, .70) * (.45 + .55 * exp(-abs(r - ringA) * 1.1)) , nacht);
            vec3 c = mix(grund, himmel, f); c += vec3(1., .95, .8) * pow(max(0., dot(rf, normalize(sonne))), 180.) * 2.2 * (1. - nacht);
            float sch = smoothstep(.55, 0., abs(r - ringA)) + (ringB > 0. ? smoothstep(.42, 0., abs(r - ringB)) : 0.); sch *= smoothstep(.34, .72, rau(q * 7. + vec2(zeit * 1.9, -zeit * 1.6)) * .6 + rau(q * 15. - zeit * 2.4) * .5); sch += smoothstep(.16, 0., R - r) * .5 * rau(q * 9. + zeit);
            c = mix(c, mix(vec3(.96, .99, 1.), vec3(.42, .72, .86), nacht), clamp(sch, 0., .9)); gl_FragColor = vec4(c, .97); }` });
      const g = new T.CircleGeometry(r, 48); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, mat); m.position.set(x, y, z); dazu(m, 'Spiegel', 2);
    }

    /* ---- Ueberlauf: geschlossener, streifiger Vorhang vom Schalenrand ---- */
    function vorhang(x, y0, y1, z, r, weit) {
      const NU = 64, NV = 10, p = [], u = [], q = [];
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const v = j / NV, w = i / NU * Math.PI * 2, R = r + weit * Math.sqrt(v) * (.75 + .25 * v); p.push(Math.cos(w) * R, y0 + (y1 - y0) * v, Math.sin(w) * R); u.push(i / NU, v); }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; q.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(q);
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { zeit: U.zeit, nacht: U.nacht, um: { value: Math.round(r * 26) }, h: { value: y0 - y1 } },
        vertexShader: 'varying vec2 q; varying float s; uniform float zeit; void main(){ q = uv; vec3 p = position; float w = sin(uv.x * 113. + zeit * 5.) * .018 * uv.y; p.xz *= 1. + w; vec4 m = modelViewMatrix * vec4(p, 1.); s = abs(normalize((modelViewMatrix * vec4(normalize(vec3(position.x, 0., position.z)), 0.)).xyz).z); gl_Position = projectionMatrix * m; }',
        fragmentShader: `varying vec2 q; varying float s; uniform float zeit, nacht, um, h; ${LAERM}
          void main(){ float fall = sqrt(q.y) * 1.6 * h - zeit * 3.4; float x = q.x * um;
            float a = rau(vec2(x, fall * .8)), b = rau(vec2(x * 2.7 + 9., fall * 1.9)), c = rau(vec2(x * .5, 3.));
            float d = smoothstep(.18 + .42 * q.y, .75 + .1 * q.y, a * .62 + b * .5) * (.55 + .6 * c); d += .28 * (1. - q.y); d *= mix(1.25, .85, s);
            vec3 f = mix(mix(vec3(.72, .87, .95), vec3(1.), b), mix(vec3(.10, .42, .58), vec3(.55, .85, .95), b), nacht);
            gl_FragColor = vec4(f, clamp(d, 0., 1.) * .86); }` });
      const m = new T.Mesh(g, mat); m.position.set(x, 0, z); dazu(m, 'Vorhang', 4);
    }

    /* ---- Fontaenen und Gischt: jeder Tropfen fliegt seine Wurfparabel im Shader ---- */
    function tropfen(x, y, z, quellen) {
      const P = [], Vv = [], A = [];
      quellen.forEach((Q, k) => { for (let i = 0; i < Q.n; i++) {
        const w = Q.w !== undefined ? Q.w : hash(i, k) * 6.2832, s = Q.streu, a = hash(i, k + 1), b = hash(i, k + 2) - .5, c = hash(i, k + 3) - .5;
        const ux = Math.cos(w), uz = Math.sin(w), r = Q.r + (Q.dr || 0) * hash(i, k + 6);
        P.push(ux * r, Q.y, uz * r); Vv.push(ux * Q.vr * (1 + b * s) - uz * c * s * Q.vr * .6 + b * (Q.quer || 0), Q.vy * (1 + c * s * .35), uz * Q.vr * (1 + b * s) + ux * c * s * Q.vr * .6 + c * (Q.quer || 0));
        const T0 = (Q.vy + Math.sqrt(Math.max(0, Q.vy * Q.vy + 19.6 * (Q.y - Q.bis)))) / 9.8; A.push(a, T0, Q.gr * (.6 + .8 * hash(i, k + 4)), Q.nebel ? 1 : 0); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('vel', new T.Float32BufferAttribute(Vv, 3)); g.setAttribute('art', new T.Float32BufferAttribute(A, 4)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 9);
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { zeit: U.zeit, nacht: U.nacht, bild: U.bild || (U.bild = { value: 700 }) },
        vertexShader: `attribute vec3 vel; attribute vec4 art; varying float al; varying float ne; uniform float zeit, bild; void main(){ float u = fract(art.x + zeit / art.y), t = u * art.y; vec3 p = position + vel * t; p.y -= 4.9 * t * t * mix(1., .32, art.w); ne = art.w;
          al = mix(smoothstep(0., .04, u) * (1. - .45 * u), smoothstep(0., .2, u) * (1. - u) * .30, art.w); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(art.z * mix(1., 1. + 3. * u, art.w) * bild / -m.z, 1.4, 90.); }`,
        fragmentShader: 'varying float al; varying float ne; uniform float nacht; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard; float a = al * mix(1. - d * d * .8, (1. - d) * (1. - d), ne); vec3 f = mix(vec3(.93, .98, 1.) - .16 * max(0., q.y) , vec3(.45, .80, .95), nacht); gl_FragColor = vec4(f, a); }' });
      const m = new T.Points(g, mat); m.position.set(x, y, z); dazu(m, 'Tropfen', 5);
    }

    for (const b of o.liste) {
      const { x, y, z } = b;
      if (b.gross) {
        spiegel(x, y + .565, z, 5.86, [3.25, 5.0], 1.4); spiegel(x, y + 2.42, z, 2.62, [1.72, 0], .5); spiegel(x, y + 4.055, z, 1.42, [.55, 0], .3);
        vorhang(x, y + 2.40, y + .56, z, 2.88, .42); vorhang(x, y + 4.03, y + 2.42, z, 1.48, .30);
        const Q = [{ n: 1300, r: .04, dr: .10, y: 4.95, vr: .82, vy: 5.9, streu: .5, gr: .074, bis: 2.45 }];
        for (let i = 0; i < 14; i++) Q.push({ n: 200, w: i / 14 * 6.2832, r: 5.35, y: .62, vr: -2.35, vy: 6.35, streu: .055, gr: .066, bis: 2.42 });
        Q.push({ n: 170, r: 3.1, dr: .4, y: .6, vr: .5, vy: 1.7, streu: 1.6, gr: .035, bis: .56 }, { n: 110, r: 3.0, dr: .7, y: .7, vr: .5, vy: 1.1, streu: 1.5, gr: .34, bis: .4, nebel: 1 }, { n: 60, r: 1.4, dr: .5, y: 2.5, vr: .4, vy: .9, streu: 1.5, gr: .26, bis: 2.2, nebel: 1 });
        tropfen(x, y, z, Q);
      } else {
        const h = b.wasser, r = b.r; spiegel(x, h, z, r, [r * .52, 0], .9);
        const Q = [{ n: 1300, r: .02, dr: .06, y: b.oben - y, vr: .78, vy: 6.1, streu: .5, gr: .07, bis: h - y }];
        for (let i = 0; i < 8; i++) Q.push({ n: 150, w: i / 8 * 6.2832 + .2, r: r * .90, y: h - y + .03, vr: -r * .62, vy: 4.6, streu: .055, gr: .062, bis: h - y });
        Q.push({ n: 110, r: r * .45, dr: .4, y: h - y + .02, vr: .4, vy: 1.4, streu: 1.6, gr: .03, bis: h - y }, { n: 60, r: r * .4, dr: .6, y: h - y + .1, vr: .4, vy: .9, streu: 1.5, gr: .26, bis: h - y - .2, nebel: 1 });
        tropfen(x, y, z, Q);
      }
    }
    return { teile: bau, takt(dt, p, nacht, bild) {
      U.zeit.value = (U.zeit.value + dt) % 1000; U.nacht.value = nacht; if (U.bild && bild) U.bild.value = bild; let nah = 1e9;
      for (const b of o.liste) { const d = Math.hypot(b.x - p.x, b.z - p.z) + Math.max(0, p.y - b.y - 6); if (d < nah) nah = d; }
      for (const m of bau) m.visible = Math.hypot(m.position.x - p.x, m.position.z - p.z) < (m.isPoints ? 130 : 240);
      return nah; } };
  };
})();
