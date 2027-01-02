/* ======================= Westufer =======================
   Hinter der elften Avenue hoerte die Stadt auf: nackter Asphalt, dann eine
   violette Platte. Jetzt liegt dort, was in New York dort liegt: eine
   Uferpromenade mit Radweg und Baeumen, der breite Fluss mit eigenen
   Wellen, drei Piers und auf dem mittleren ein kleiner Rummel mit Riesenrad.
   Alle Namen sind erfunden. ?ufer=alt schaltet zurueck.
   window.CITY_WESTUFER -> { KAI, boden, imWasser, minX, bauen(THREE, o), karte } */
(function () {
  'use strict';
  if (/[?&]ufer=alt/.test(typeof location === 'undefined' ? '' : location.search)) return;
  const BORD = -332.4, KAI = -344, DRUEBEN = -474, Z0 = -281, Z1 = 300;
  const RUMMEL = { z0: 12, z1: 38, x: -404 };                              // begehbar bis zum Ende
  const HALLEN = [{ z: -132, x: -436, name: 'PIER 9', unter: 'FISCHMARKT' }, { z: 178, x: -430, name: 'PIER 14', unter: 'FÄHREN' }].map((h) => Object.assign(h, { z0: h.z - 15, z1: h.z + 15 }));
  const TRAINING = { z0: -62, z1: -34, x: -380 };                           // Matte in der Mitte, siehe uebung.js
  const aufPier = (x, z) => x > RUMMEL.x && z > RUMMEL.z0 && z < RUMMEL.z1 || x > TRAINING.x && z > TRAINING.z0 && z < TRAINING.z1 || HALLEN.some((h) => x > h.x && z > h.z0 && z < h.z1);
  const imWasser = (x, z) => x < KAI && x > DRUEBEN && !aufPier(x, z);
  const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + 4.7) * 43758.5453; return x - Math.floor(x); };

  /* ---- Fluss: Wellen, Himmel im Streiflicht, Sonnenweg, nachts Lichter ---- */
  function flussStoff(T, o) {
    return new T.ShaderMaterial({ uniforms: { zeit: o.zeit, nacht: o.nacht, sonne: o.sonne, nebelF: { value: o.nebel.color }, nebelN: o.nah, nebelW: o.fern },
      vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 w; uniform float zeit, nacht, nebelN, nebelW; uniform vec3 sonne, nebelF;
        float h1(vec2 p){ p = mod(p, 289.); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float rau(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
        float welle(vec2 p){ p = mat2(.86, .51, -.51, .86) * p; return rau(p * .16 + vec2(zeit * .10, zeit * .22)) * 1.7 + rau(p * .47 + vec2(-zeit * .28, zeit * .36)) * .62 + rau(p * 1.35 + vec2(zeit * .6, -zeit * .5)) * .20; }
        void main(){ vec3 b = cameraPosition - w; float d = length(b); vec3 v = b / d; float fein = 1. - smoothstep(60., 320., d), e = .35;
          float h = welle(w.xz); vec2 g = vec2(welle(w.xz + vec2(e, 0.)) - h, welle(w.xz + vec2(0., e)) - h) / e * mix(.25, 1., fein);
          vec3 n = normalize(vec3(-g.x * .30, 1., -g.y * .30)); float f = .03 + .97 * pow(1. - max(0., dot(n, v)), 5.);
          vec3 r = reflect(-v, n); r.y = abs(r.y);
          vec3 himmel = mix(mix(vec3(.66, .76, .86), vec3(.26, .45, .74), smoothstep(0., .7, r.y)), mix(vec3(.10, .13, .23), vec3(.03, .045, .10), smoothstep(0., .6, r.y)), nacht);
          himmel = mix(himmel, nebelF, .35 * (1. - smoothstep(0., .25, r.y)));
          vec3 tief = mix(vec3(.055, .15, .185), vec3(.012, .022, .042), nacht) * (.8 + .35 * h * .5);
          vec3 c = mix(tief, himmel, clamp(f * 1.12, 0., 1.));
          c += mix(vec3(1., .93, .78), vec3(.55, .62, .8), nacht) * pow(max(0., dot(r, normalize(sonne))), 220.) * mix(2.4, .5, nacht);
          /* Lange, zitternde Lichtsaeulen der Fenster am anderen Ufer */
          vec2 zu = -b.xz / max(d, .1); float kante = zu.x < 0. ? -474. : -344., weit = clamp((kante - w.x) / (zu.x < 0. ? min(zu.x, -.001) : max(zu.x, .001)), 0., 420.), quelle = w.z + zu.y * weit;
          float s = rau(vec2(quelle * .19 + g.y * 1.1, 3.)), t = rau(vec2(quelle * .55 + g.y * 1.7, 9.));
          c += mix(vec3(1., .62, .28), vec3(.65, .8, 1.), step(.72, t)) * smoothstep(.55, .85, s * .6 + t * .5) * (.35 + .65 * smoothstep(.45, .8, h * .45)) * f * nacht * 1.25 * exp(-weit * .010) * smoothstep(.03, .2, abs(zu.x));
          float schaum = smoothstep(1.55, 1.95, h) * smoothstep(.52, .74, rau(w.xz * 1.9 + vec2(zeit * .4, zeit * .25))) * (1. - smoothstep(25., 120., d)); c = mix(c, mix(vec3(.80, .88, .92), vec3(.13, .16, .23), nacht), schaum * .42);
          c = mix(c, nebelF, smoothstep(nebelN, nebelW, d)); gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
        }` });
  }

  function bauen(T, o) {
    const G = o.gruppe, S = o.slab, W = o.wasserY, U = { zeit: { value: 0 }, nacht: o.nacht, sonne: o.sonne, nebel: o.nebel, nah: { value: 200 }, fern: { value: 580 } };
    const ding = (geo, mat, name, schatten) => { const m = new T.Mesh(geo, mat); m.name = 'Westufer · ' + name; m.castShadow = !!schatten; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); G.add(m); return m; };
    const fest = (x0, x1, z0, z1, y0, h, mehr) => o.addCollider(Object.assign({ x0, x1, z0, z1, h, klein: true, keinKlettern: true }, y0 > .01 ? { y0 } : null, mehr));
    const vf = new T.MeshLambertMaterial({ vertexColors: true });
    const K = [], k = (w, h, d, x, y, z, farbe, ry, rz, rx) => K.push({ w, h, d, x, y, z, farbe, ry: ry || 0, rz: rz || 0, rx: rx || 0 });

    /* Wasser und Kaimauern */
    const fluss = flussStoff(T, U), wg = new T.PlaneGeometry(KAI - DRUEBEN + 8, 2400); wg.rotateX(-Math.PI / 2); wg.translate((KAI + DRUEBEN) / 2, W + .1, 0);
    const wm = ding(wg, fluss, 'Fluss'); wm.receiveShadow = false;
    k(4, 4.4, 2400, DRUEBEN - 2, -2.2, 0, 0x5a5f68); k(1.2, 4.6, 1700, KAI + .55, -2.05, 0, 0x4c5258);
    for (let z = Z0; z < Z1; z += 7) k(.35, 3.4, .5, KAI - .1, -1.9, z, 0x4b4034);                // Reibpfaehle an der Mauer

    /* Promenade: Baumstreifen, Radweg, Rasen, Pflaster */
    const L = Z1 - Z0, mz = (Z0 + Z1) / 2;
    k(-(KAI - BORD) , S, L, (KAI + BORD) / 2, S / 2 - .012, mz, 0x63686d);
    k(.35, .30, L, BORD - .1, .14, mz, 0x62676c);
    const streif = (x0, x1, y, tex, m, farbe, name, za, zb) => { const a = za === undefined ? Z0 : za, b = zb === undefined ? Z1 : zb, g = new T.PlaneGeometry(x1 - x0, b - a); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (a + b) / 2);
      const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / m, p.getZ(i) / m);
      let t = tex; if (tex.isTexture) { t = tex.clone(); t.repeat.set(1, 1); t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; } return ding(g, new T.MeshLambertMaterial({ map: t, color: farbe }), name); };
    streif(-343.3, -338.2, S + .006, o.pflaster, 4, 0xe6e0d8, 'Pflaster'); streif(-337.0, -334.4, S + .006, o.asphalt, 6.6, 0xa9b8ae, 'Radweg');
    for (let z = Z0 + 2; z < Z1; z += 4) k(.10, .006, 1.6, -335.7, S + .012, z, 0xe9e4c8);
    for (const x of [-337.0, -334.4]) k(.09, .006, L, x, S + .012, mz, 0xb9bdbe);
    k(1.12, .05, L, -337.6, S + .01, mz, 0x34502a); k(1.0, .03, L, -333.5, S + .008, mz, 0x352d25);
    const bt = [], bg = [0, 1, 2].map((v) => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = .80 + .34 * hash(Math.round(x * 9) + Math.round(y * 9) * 7 + Math.round(z * 9) * 13, v + 50); p.setXYZ(i, x * q, Math.max(-.3, y * q), z * q); } g.computeVertexNormals(); return g; });
    for (let z = Z0 + 3, i = 0; z < Z1 - 2; z += 2.3, i++) if (hash(z, 1) < .72) { const h = .30 + .30 * hash(z, 2); bt.push({ geo: bg[i % 3], farbe: [0x2f4a26, 0x3b5a2c, 0x4a6434, 0x5a3f58, 0x6a4a34][(hash(z, 5) * 5) | 0], x: -337.6 + .16 * (hash(z, 3) - .5), y: S + h * .55, z, ry: hash(z, 6) * 6, sx: .44 + .12 * hash(z, 7), sy: h, sz: .7 + .5 * hash(z, 4) }); }
    ding(o.mergeTeile(bt), new T.MeshLambertMaterial({ vertexColors: true }), 'Buesche', true);
    const baeume = [[], []]; let n = 0;
    for (let z = Z0 + 9; z < Z1 - 6; z += 12.5, n++) { const v = ((z + 1000) % 50 + 50) % 50; if (Math.abs(((z - 25) % 50 + 75) % 50 - 25) < 8.5) continue; const g = .62 + .16 * hash(n, 8); baeume[n % 2].push([-333.5, S - .05, z, g, hash(n, 9) * 6.28]); fest(-333.72, -333.28, z - .22, z + .22, 0, S + 3.6); }
    baeume.forEach((l, i) => { if (l.length && o.pflanze) o.pflanze(i ? 2 : 0, l, 'Westufer'); });

    /* Gelaender am Wasser mit Luecken an den Piers */
    const offen = [RUMMEL, TRAINING, ...HALLEN].sort((a, b) => a.z0 - b.z0); let a = Z0; const stuecke = [];
    for (const p of offen) { const r = p === RUMMEL ? 0 : p === TRAINING ? 7 : 4; stuecke.push([a, p.z0 + r]); a = p.z1 - r; } stuecke.push([a, Z1]);
    const gelaender = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), q = Math.abs(x1 - x0) > Math.abs(z1 - z0), mx = (x0 + x1) / 2, mm = (z0 + z1) / 2, b = (h, dick) => k(q ? l : dick, dick, q ? dick : l, mx, y + h, mm, 0x2f4a45);
      b(1.06, .075); b(.72, .035); b(.42, .035); const m = Math.max(1, Math.round(l / 2.2)); for (let i = 0; i <= m; i++) k(.07, 1.08, .07, x0 + (x1 - x0) * i / m, y + .54, z0 + (z1 - z0) * i / m, 0x2a403c);
      for (let s = 0; s < l; s += 30) { const e = Math.min(l, s + 30), u0 = s / l, u1 = e / l, xa = x0 + (x1 - x0) * u0, xb = x0 + (x1 - x0) * u1, za = z0 + (z1 - z0) * u0, zb = z0 + (z1 - z0) * u1; fest(Math.min(xa, xb) - .07, Math.max(xa, xb) + .07, Math.min(za, zb) - .07, Math.max(za, zb) + .07, 0, y + 1.08); } };
    for (const [u, v] of stuecke) if (v - u > 2) gelaender(KAI + .25, u, KAI + .25, v, S);
    for (let z = Z0 + 16, i = 0; z < Z1 - 8; z += 21, i++) { if (offen.some((p) => z > p.z0 - 3 && z < p.z1 + 3)) continue; if (i % 2) o.bank(-342.35, S, z, true, undefined, 1); else { o.laterne(-338.0, z, Math.PI); } }

    /* ---- Pierdecks ---- */
    const brett = o.leinwand(256, 256, (g) => { for (let i = 0; i < 16; i++) { const h = 104 + hash(i, 21) * 42 | 0; g.fillStyle = `rgb(${h},${h * .86 | 0},${h * .70 | 0})`; g.fillRect(0, i * 16, 256, 16); g.fillStyle = 'rgba(30,24,18,.75)'; g.fillRect(0, i * 16, 256, 1.6); g.fillRect((hash(i, 22) * 256) | 0, i * 16, 2, 16); for (let j = 0; j < 14; j++) { g.fillStyle = `rgba(50,38,26,${.08 + .12 * hash(i * 20 + j, 23)})`; g.fillRect(hash(i * 20 + j, 24) * 256, i * 16 + 2 + hash(i * 20 + j, 25) * 12, 20 + 60 * hash(i * 20 + j, 26), 1); } } });
    const pier = (p) => { const l = KAI - p.x, b = p.z1 - p.z0, x = (KAI + p.x) / 2, z = (p.z0 + p.z1) / 2; k(l, .5, b, x, S - .26, z, 0x6a5a47); k(l + .3, .42, .3, x, S - .3, p.z0, 0x463b2f); k(l + .3, .42, .3, x, S - .3, p.z1, 0x463b2f); k(.3, .42, b, p.x, S - .3, z, 0x463b2f);
      streif(p.x, KAI + 1.1, S + .004, brett, 4, 0xffffff, 'Deck', p.z0, p.z1);
      for (let u = 3; u < l; u += 6.5) for (const s of [p.z0 + .5, (p.z0 + p.z1) / 2, p.z1 - .5]) k(.55, 4.2, .55, KAI - u, -2.1, s, 0x3d342b, hash(u, 31)); };
    pier(RUMMEL); pier(TRAINING); HALLEN.forEach(pier);
    /* Alte Pfahlfelder im Wasser */
    for (const [z, m, t] of [[-86, 4, 9], [92, 6, 9], [246, 4, 12], [-215, 5, 10]]) for (let i = 0; i < m; i++) for (let j = 0; j < t; j++) { const q = i * 31 + j + z; if (hash(q, 41) < .22) continue; const h = 2.6 + 1.5 * hash(q, 42); k(.34, h, .34, KAI - 7 - j * 4.6 + hash(q, 43), W + h / 2 - .9, z + (i - m / 2) * 3.6 + hash(q, 44) * .8, [0x3a322a, 0x4a4035, 0x2f2a25][(hash(q, 45) * 3) | 0], hash(q, 46), (hash(q, 47) - .5) * .16); }

    const rohr0 = (a, b, r, farbe, L2) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q); L2.push({ geo: new T.CylinderGeometry(r, r, l, r > .2 ? 14 : 6, 1), farbe, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z }); };
    /* ---- Pierhallen ---- */
    const schild = (name, unter, bg, fg) => o.leinwand(1024, 256, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 1024, 256); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(16, 16, 992, 224); g.fillStyle = fg; g.textAlign = 'center'; g.font = '900 128px Arial'; g.fillText(name, 512, 138, 940); g.font = 'bold 58px Arial'; g.fillText(unter, 512, 212, 900); });
    const tafel = (tex, x, y, z, w, h) => { const g = new T.PlaneGeometry(w, h); g.rotateY(Math.PI / 2); g.translate(x, y, z); return ding(g, new T.MeshBasicMaterial({ map: tex }), 'Schild'); }, leuchtet = [];
    HALLEN.forEach((h, i) => {
      const x1 = KAI - 7, x0 = h.x + 6, l = x1 - x0, b = 24, x = (x0 + x1) / 2, hoch = 8.4, ziegel = i ? 0x51707a : 0x8a4638, eisen = i ? 0xd9ddd8 : 0x2f5c4e;
      k(l, hoch, b, x, S + hoch / 2, h.z, ziegel); k(l + 1, .5, b + 1.2, x, S + hoch + .2, h.z, 0x3a3f46); k(l * .92, 2.2, 7, x, S + hoch + 1.5, h.z, 0x8f9aa0); k(l * .92 + .6, .3, 7.8, x, S + hoch + 2.7, h.z, 0x3a3f46);
      fest(x0, x1, h.z - b / 2, h.z + b / 2, 0, S + hoch + .45, { klein: false }); fest(x - l * .46, x + l * .46, h.z - 3.6, h.z + 3.6, S + hoch, S + hoch + 2.85);
      for (let q = x0 + 4; q < x1 - 2; q += 6.4) for (const s of [-1, 1]) { k(4.2, 4.6, .12, q, S + 3.0, h.z + s * (b / 2 + .03), 0x33434d); k(.14, 4.6, .2, q, S + 3.0, h.z + s * (b / 2 + .06), eisen); k(4.4, .14, .2, q, S + 3.7, h.z + s * (b / 2 + .06), eisen); k(.5, hoch, .3, q + 3.2, S + hoch / 2, h.z + s * (b / 2 + .08), eisen); }
      /* Schauseite: drei Tore unter einem Giebel */
      const f = x1 + .05; for (const s of [-1, 0, 1]) { k(.16, 5.2, 5.4, f + .04, S + 2.6, h.z + s * 7.4, 0x242b31); k(.10, 1.5, 5.0, f + .12, S + 4.3, h.z + s * 7.4, 0xf0c98a); for (const q of [-1, 1]) k(.34, 5.8, .42, f + .1, S + 2.9, h.z + s * 7.4 + q * 2.9, eisen); }
      k(.5, .6, b + .6, f + .1, S + 6.0, h.z, eisen); k(.5, 4.2, 13, f + .02, S + hoch + 1.6, h.z, ziegel); k(.7, .4, 13.8, f + .04, S + hoch + 3.8, h.z, eisen); for (const q of [-1, 1]) { k(1.1, 6.4, 1.1, f - .2, S + hoch + 2.2, h.z + q * 7, eisen); k(1.5, .4, 1.5, f - .2, S + hoch + 5.5, h.z + q * 7, 0xd8b25c); }
      leuchtet.push(tafel(schild(h.name, h.unter, i ? '#14435c' : '#1f4a3a', '#ffe7b0'), f + .3, S + hoch + 1.55, h.z, 12, 3));
      for (const q of [-1, 1]) o.laterne(KAI - 3.2, h.z + q * 12.6, 0);
      gelaender(KAI, h.z0 + .3, x1 + 1, h.z0 + .3, S); gelaender(KAI, h.z1 - .3, x1 + 1, h.z1 - .3, S);
    });

    /* ---- Der Trainingspier: Matte, Sandsaecke, Hanteln, Banner ---- */
    {
      const P = TRAINING, mx = -363, mz2 = (P.z0 + P.z1) / 2; gelaender(KAI, P.z0 + .3, P.x + .3, P.z0 + .3, S); gelaender(KAI, P.z1 - .3, P.x + .3, P.z1 - .3, S); gelaender(P.x + .3, P.z0 + .3, P.x + .3, P.z1 - .3, S);
      const matte = o.leinwand(1024, 1024, (g) => { g.fillStyle = '#17304a'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#6e2420'; g.fillRect(120, 120, 784, 784); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 3; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.stroke(); }
        g.strokeStyle = '#b9b2a2'; g.lineWidth = 10; g.beginPath(); g.arc(512, 512, 250, 0, 7); g.stroke(); g.strokeRect(120, 120, 784, 784); g.lineWidth = 9; g.beginPath(); g.arc(512, 512, 62, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283; g.beginPath(); g.moveTo(512 + Math.cos(w) * 62, 512 + Math.sin(w) * 62); g.lineTo(512 + Math.cos(w) * 250, 512 + Math.sin(w) * 250); g.stroke(); } });
      const mg = new T.PlaneGeometry(20, 20); mg.rotateX(-Math.PI / 2); mg.translate(mx, S + .016, mz2); ding(mg, new T.MeshLambertMaterial({ map: matte, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'Matte'); for (const q of [-1, 1]) { k(20.3, .02, .15, mx, S + .008, mz2 + q * 10.07, 0x16283d); k(.15, .02, 20.3, mx + q * 10.07, S + .008, mz2, 0x16283d); }
      const sack = []; for (const z of [-57, -48, -39]) { rohr0([-378.4, S, z - 1], [-378.4, S + 3.1, z - 1], .07, 0x3b4148, sack); rohr0([-378.4, S, z + 1], [-378.4, S + 3.1, z + 1], .07, 0x3b4148, sack); rohr0([-378.4, S + 3.05, z - 1.05], [-378.4, S + 3.05, z + 1.05], .07, 0x3b4148, sack); rohr0([-378.4, S + 3.05, z], [-378.4, S + 2.35, z], .02, 0x9aa0a6, sack); rohr0([-378.4, S + .85, z], [-378.4, S + 2.35, z], .24, z === -48 ? 0x222a33 : 0x7a2a24, sack); rohr0([-378.4, S + 1.95, z], [-378.4, S + 2.1, z], .25, 0xe9e2cf, sack); fest(-378.7, -378.1, z - .28, z + .28, 0, S + 2.4); }
      ding(o.mergeTeile(sack), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'Sandsaecke', true);
      for (const [x, z] of [[-350.6, -59.4], [-352, -59.4], [-353.4, -59.4]]) { k(.10, .10, 1.5, x, S + .22, z, 0xa8adb2); for (const q of [-1, 1]) { k(.36, .42, .16, x, S + .21, z + q * .62, 0x23272c); k(.30, .34, .1, x, S + .21, z + q * .48, 0x23272c); } }
      for (const q of [-1, 1]) { k(.6, 5.4, .6, KAI - 1.2, S + 2.7, mz2 + q * 7.4, 0x1d3f63); k(.9, .3, .9, KAI - 1.2, S + 5.5, mz2 + q * 7.4, 0xffc15e); fest(KAI - 1.5, KAI - .9, mz2 + q * 7.4 - .3, mz2 + q * 7.4 + .3, 0, S + 5.6); }
      k(.24, 1.7, 14.2, KAI - 1.2, S + 4.9, mz2, 0x14283f); leuchtet.push(tafel(schild('TRAININGSPLATZ', 'NEUN ÜBUNGEN · EINTRITT FREI', '#17375a', '#ffd98a'), KAI - 1.06, S + 4.9, mz2, 13.4, 1.6));
      const hinten = new T.PlaneGeometry(13.4, 1.6); hinten.rotateY(-Math.PI / 2); hinten.translate(KAI - 1.34, S + 4.9, mz2); leuchtet.push(ding(hinten, new T.MeshBasicMaterial({ map: schild('GUT GEKÄMPFT!', 'WESTPROMENADE · 40 METER', '#17375a', '#ffd98a') }), 'Schild'));
      for (const x of [-350, -376]) for (const z of [P.z0 + 1.4, P.z1 - 1.4]) o.laterne(x, z, z < mz2 ? -Math.PI / 2 : Math.PI / 2); for (const x of [-358, -363, -368]) o.bank(x, S, P.z1 - 1.5, false, undefined, 1);
    }

    /* ---- Der Rummelpier ---- */
    const R = { x: -389, z: 25, r: 14.2, y: S + 16.6 };
    gelaender(KAI, RUMMEL.z0 + .3, RUMMEL.x + .3, RUMMEL.z0 + .3, S); gelaender(KAI, RUMMEL.z1 - .3, RUMMEL.x + .3, RUMMEL.z1 - .3, S); gelaender(RUMMEL.x + .3, RUMMEL.z0 + .3, RUMMEL.x + .3, RUMMEL.z1 - .3, S);
    /* Torbogen */
    for (const q of [-1, 1]) { k(1.2, 7.2, 1.2, KAI - 1.6, S + 3.6, 25 + q * 9.4, 0xb8392f); k(1.6, .5, 1.6, KAI - 1.6, S + 7.4, 25 + q * 9.4, 0xf1c14e); k(.7, 1.4, .7, KAI - 1.6, S + 8.2, 25 + q * 9.4, 0xf4ead2); fest(KAI - 2.2, KAI - 1.0, 25 + q * 9.4 - .6, 25 + q * 9.4 + .6, 0, S + 7.6); }
    k(.5, 2.9, 17.8, KAI - 1.6, S + 6.6, 25, 0x7d211c); fest(KAI - 1.85, KAI - 1.35, 16.2, 33.8, S + 5.2, S + 8.05);
    leuchtet.push(tafel(schild('RUMMELPIER', 'RIESENRAD · ZUCKERWATTE · WURFBUDE', '#a52a22', '#ffe39a'), KAI - 1.3, S + 6.6, 25, 16.4, 2.7));
    const rueck = new T.PlaneGeometry(16.4, 2.7); rueck.rotateY(-Math.PI / 2); rueck.translate(KAI - 1.9, S + 6.6, 25); leuchtet.push(ding(rueck, new T.MeshBasicMaterial({ map: schild('BIS BALD!', 'RUMMELPIER · WEST 42ND', '#a52a22', '#ffe39a') }), 'Schild'));
    /* Buden */
    const BUDEN = [[-354, 16.2, 0xd8433a, 0xf5efe0], [-362, 16.2, 0x2f6fb0, 0xf5efe0], [-370, 16.2, 0xe9a63a, 0xf5efe0], [-356, 33.8, 0x3f8f5e, 0xf5efe0], [-366, 33.8, 0x8a4fa0, 0xf5efe0]];
    BUDEN.forEach(([x, z, f1, f2], i) => { const s = z < 25 ? 1 : -1; k(5, 2.7, 3, x, S + 1.35, z, f2); k(4.4, 1.2, .1, x, S + 1.75, z + s * 1.5, 0x2a2320); k(4.7, .14, .7, x, S + 1.08, z + s * 1.75, 0x7a5a3a); k(5.3, .25, 3.4, x, S + 2.8, z, f1);
      for (let j = 0; j < 8; j++) k(.66, .07, 1.5, x - 2.31 + j * .66, S + 2.52, z + s * 2.15, j % 2 ? f2 : f1, 0, 0, s * .32); k(3.4, .8, .16, x, S + 3.35, z + s * 1.3, f1); for (let j = 0; j < 9; j++) k(.12, .12, .1, x - 1.6 + j * .4, S + 3.82, z + s * 1.3, 0xfff0b8);
      for (let j = 0; j < 6; j++) k(.34, .34, .3, x - 1.7 + j * .68, S + 1.45 + .4 * (j % 2), z + s * .9, [0xe86a5a, 0x6ab0e8, 0xf0d060, 0x80c878][(i + j) % 4]);
      fest(x - 2.6, x + 2.6, z - 1.65, z + 1.65, 0, S + 2.95); });
    for (const x of [-350, -360.5, -372]) { o.laterne(x, 13.6, -Math.PI / 2); o.laterne(x, 36.4, Math.PI / 2); } for (const x of [-376, -380.5]) for (const q of [-1, 1]) o.bank(x, S, 25 + q * 10.6, false, undefined, q);
    /* Riesenrad: Stuetzen fest, Rad und Gondeln drehen sich */
    const rohr = (a, b, r, farbe, L2) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q); L2.push({ geo: new T.CylinderGeometry(r, r, l, 6, 1, true), farbe, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: e.x, ry: e.y, rz: e.z }); };
    const st = []; for (const s of [-1, 1]) for (const q of [-1, 1]) rohr([R.x + s * 2.6, S, R.z + q * 7.4], [R.x + s * 1.7, R.y, R.z], .28, 0xe9ecee, st); rohr([R.x - 2.2, R.y, R.z], [R.x + 2.2, R.y, R.z], .5, 0xc8a24a, st); ding(o.mergeTeile(st), vf, 'Riesenrad Stuetzen', true);
    k(9, .7, 17.4, R.x, S + .3, R.z, 0x7c8894); k(9.4, .12, 17.8, R.x, S + .68, R.z, 0xc0463a); fest(R.x - 4.7, R.x + 4.7, R.z - 8.9, R.z + 8.9, 0, S + .74); for (const s of [-1, 1]) for (const q of [-1, 1]) fest(R.x + s * 2.5 - .35, R.x + s * 2.5 + .35, R.z + q * 7 - .5, R.z + q * 7 + .5, 0, S + 4);
    const rad = new T.Group(); rad.position.set(R.x, R.y, R.z); rad.name = 'Westufer · Riesenrad'; G.add(rad); const rt = [], bl = [], NG = 16;
    for (const s of [-1.35, 1.35]) { for (let i = 0; i < 32; i++) { const w = i / 32 * 6.2832, v = (i + 1) / 32 * 6.2832; rohr([s, Math.sin(w) * R.r, Math.cos(w) * R.r], [s, Math.sin(v) * R.r, Math.cos(v) * R.r], .12, 0xdfe5ea, rt); if (i % 2 === 0) { rohr([s * .5, 0, 0], [s, Math.sin(w) * R.r, Math.cos(w) * R.r], .055, 0xb9c4cc, rt); rohr([s, Math.sin(w) * R.r * .55, Math.cos(w) * R.r * .55], [s, Math.sin(v + .196) * R.r * .55, Math.cos(v + .196) * R.r * .55], .05, 0xb9c4cc, rt); } }
      for (let i = 0; i < 64; i++) { const w = i / 64 * 6.2832; bl.push({ w: .16, h: .30, d: .30, x: s * 1.10, y: Math.sin(w) * R.r, z: Math.cos(w) * R.r, farbe: [0xff5a4a, 0xffd25a, 0x5ac8ff, 0xffffff][i % 4], ry: 0, rz: 0, rx: -w }); }
      for (let i = 0; i < 16; i++) for (let j = 2; j < 9; j++) { const w = i / 16 * 6.2832, r = j / 9 * R.r; bl.push({ w: .10, h: .16, d: .16, x: s * (.55 + .5 * j / 9) * 1.08, y: Math.sin(w) * r, z: Math.cos(w) * r, farbe: j % 2 ? 0xffc65a : 0xff7ab0, ry: 0, rz: 0, rx: -w }); } }
    const rm = new T.Mesh(o.mergeTeile(rt), vf); rm.castShadow = true; rad.add(rm); const bm = new T.MeshBasicMaterial({ vertexColors: true }), birnen = new T.Mesh(o.merge(bl), bm); rad.add(birnen);
    const gt = o.merge([{ w: 2.0, h: .9, d: 1.5, x: 0, y: -1.75, z: 0, farbe: 0xffffff }, { w: 2.1, h: .16, d: 1.6, x: 0, y: -.25, z: 0, farbe: 0xffffff }, { w: .1, h: 1.2, d: .1, x: .9, y: -.8, z: .65, farbe: 0xdddddd }, { w: .1, h: 1.2, d: .1, x: -.9, y: -.8, z: .65, farbe: 0xdddddd }, { w: .1, h: 1.2, d: .1, x: .9, y: -.8, z: -.65, farbe: 0xdddddd }, { w: .1, h: 1.2, d: .1, x: -.9, y: -.8, z: -.65, farbe: 0xdddddd }].map((q) => Object.assign({ ry: 0, rz: 0 }, q)));
    const gondeln = new T.InstancedMesh(gt, new T.MeshLambertMaterial({ vertexColors: true }), NG); gondeln.name = 'Westufer · Gondeln'; gondeln.frustumCulled = false; gondeln.castShadow = true; G.add(gondeln); const FG = [0xd8433a, 0xe9a63a, 0x3f8f5e, 0x2f6fb0], c = new T.Color(); for (let i = 0; i < NG; i++) gondeln.setColorAt(i, c.setHex(FG[i % 4]));

    /* ---- Schiffe: eine Faehre am Pier, eine unterwegs, zwei Segler ---- */
    const faehre = (f) => { const l = [], q = (w, h, d, x, y, z, farbe) => l.push({ w, h, d, x, y, z, farbe, ry: 0, rz: 0 }); q(8.4, 2.2, 30, 0, .6, 0, f); q(7.4, 2.2, 3.4, 0, .6, 16.2, f); q(5.2, 2.2, 2.8, 0, .6, 18.6, f); q(7.4, 2.2, 3.4, 0, .6, -16.2, f); q(8.7, .3, 31, 0, 1.8, 0, 0xf4f1e6); q(7.6, 2.5, 25, 0, 3.2, 0, 0xf4f1e6); q(7.66, 1.0, 22, 0, 3.4, 0, 0x2c3e4c); q(8.2, .25, 27, 0, 4.6, 0, 0xc9ced0); q(6.4, 2.3, 17, 0, 5.8, 0, 0xf4f1e6); q(6.46, .9, 15, 0, 6.0, 0, 0x2c3e4c); q(6.9, .22, 18.4, 0, 7.0, 0, f); q(4.2, 1.9, 4, 0, 8.0, 6, 0xf4f1e6); q(4.3, .8, 4.1, 0, 8.3, 6, 0x24323c); q(1.7, 3.4, 2, 0, 8.6, -3, f); q(1.75, .6, 2.05, 0, 9.6, -3, 0x23272c); return o.merge(l); };
    const segler = (f) => { const l = [{ geo: new T.CylinderGeometry(.09, .12, 13, 5), farbe: 0xd8d2c4, x: 0, y: 7, z: .4 }, { geo: new T.BoxGeometry(2.3, 1.1, 7), farbe: f, x: 0, y: .5, z: 0 }, { geo: new T.ConeGeometry(1.15, 3, 4), farbe: f, x: 0, y: .5, z: 4.6, rx: Math.PI / 2, ry: Math.PI / 4 * 0 }]; const s = new T.BufferGeometry(), P = [0, 1.9, .2, 0, 13.2, .3, 0, 1.9, -4.6, 0, 1.6, .7, 0, 11.6, .5, 0, 1.6, 5.6], N = []; for (let i = 0; i < 6; i++) N.push(1, .1, 0); s.setAttribute('position', new T.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); l.push({ geo: s, farbe: 0xf6f2e6 }); return o.mergeTeile(l); };
    const vd = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), boot = (geo, name) => { const m = new T.Mesh(geo, vd); m.name = 'Westufer · ' + name; m.castShadow = false; G.add(m); return m; };
    const liegt = boot(faehre(0x2f6fb0), 'Faehre am Pier'); liegt.position.set(-392, W + .1, HALLEN[1].z1 + 6.4); liegt.rotation.y = Math.PI / 2;
    const flotte = [[boot(faehre(0xd9622e), 'Faehre'), -418, 5.2, .1], [boot(segler(0x24476b), 'Segler'), -452, 2.6, .55], [boot(segler(0x8c2f2a), 'Segler'), -398, -2.1, .8]];

    /* ---- Suedkai ----
       Hinter der letzten Strasse kam nur noch leere Flaeche, ueber die man
       mit dem Auto ins Nichts fahren konnte. Dort ist jetzt der Hafen. */
    if (o.sued) {
      const { von, rand, ost } = o.sued, xa = BORD, l = ost - xa, mx = (xa + ost) / 2, ende = rand + 230;
      streif(xa, ost, 0, o.pflaster, 4, 0xeae4da, 'Suedkai', von, rand); k(l, .5, 3.6, mx, -.27, rand + 1.7, 0x6a6f74); k(l, 4.4, .9, mx, -2.5, rand + 3.2, 0x50565c);
      for (const [h, d] of [[1.06, .075], [.74, .035], [.42, .035]]) k(l, d, d, mx, h, rand + .1, 0x2f4a45); for (let x = xa + 1; x < ost; x += 2.4) k(.07, 1.08, .07, x, .54, rand + .1, 0x2a403c);
      const st2 = []; for (let i = 0; i < l / 1.35; i++) for (let j = 0; j < 2; j++) { const q = i * 2 + j; st2.push({ geo: bg[q % 3], farbe: [0x5d615f, 0x6b6e6a, 0x4d5254, 0x747068][(hash(q, 61) * 4) | 0], x: xa + i * 1.35 + hash(q, 62) * .9, y: W + .35 + (1 - j) * .7 + hash(q, 63) * .4, z: rand + 4.0 + j * 1.5 + hash(q, 64) * .7, ry: hash(q, 65) * 6, sx: .6 + hash(q, 66) * .55, sy: .5 + hash(q, 67) * .4, sz: .6 + hash(q, 68) * .5 }); }
      ding(o.mergeTeile(st2), vf, 'Steine');
      const wg2 = new T.PlaneGeometry(l + 34, ende - rand - 3); wg2.rotateX(-Math.PI / 2); wg2.translate(mx - 2, W + .09, (rand + 3 + ende) / 2); ding(wg2, fluss, 'Hafen').receiveShadow = false; k(l + 40, 4.4, 2, mx, -2.2, ende + .6, 0x5a5f68);
      const L3 = [[], []]; for (let x = xa + 12, i = 0; x < ost - 6; x += 12.5, i++) { const g = .60 + .18 * hash(i, 71); L3[i % 2].push([x, -.05, von + 4.6, g, hash(i, 72) * 6.28]); fest(x - .22, x + .22, von + 4.38, von + 4.82, 0, 3.6); k(1.5, .03, 1.5, x, .016, von + 4.6, 0x3a3128);
        if (i % 2 === 0) o.laterne(x + 6.2, von + 1.6, Math.PI / 2); if (i % 2) o.bank(x + 6.2, 0, rand - 1.9, false, undefined, 1); }
      L3.forEach((q, i) => { if (q.length && o.pflanze) o.pflanze(i ? 2 : 0, q, 'Suedkai'); });
      /* Bojen und eine Ausflugsfaehre vor Anker */
      const anker = boot(faehre(0x2c6e63), 'Ausflugsschiff'); anker.position.set(mx + 40, W + .1, rand + 74); anker.rotation.y = 1.2; for (let i = 0; i < 9; i++) k(.8, 1.6, .8, xa + 40 + i * 54, W + .5, rand + 34 + 22 * hash(i, 73), i % 2 ? 0xc8402f : 0x2f8a55);
    }

    ding(o.merge(K), vf, 'Bauten', true).receiveShadow = false;
    /* Je Bild: Wasser, Rad, Schiffe */
    const M = new T.Matrix4(); let t = 0;
    return { fluss, gondeln, rad, stand: () => ({ baeume: baeume[0].length + baeume[1].length, teile: K.length }),
      takt(dt, spieler, nacht) {
        t += dt; U.zeit.value = t; U.nah.value = o.nebel.near; U.fern.value = o.nebel.far; const weit = spieler.x > 40; if (weit) return;
        const w = t * .075; rad.rotation.x = -w; for (let i = 0; i < NG; i++) { const a = i / NG * 6.2832 + w; gondeln.setMatrixAt(i, M.makeTranslation(R.x, R.y + Math.sin(a) * R.r, R.z + Math.cos(a) * R.r)); } gondeln.instanceMatrix.needsUpdate = true;
        const b = .55 + 1.1 * nacht * (.82 + .18 * Math.sin(t * 5)); bm.color.setRGB(b, b, b); const l = .78 + .22 * nacht; for (const m of leuchtet) m.material.color.setRGB(l, l, l);
        liegt.position.y = W + .1 + .05 * Math.sin(t * .8); for (const [m, x, v, p] of flotte) { const L2 = 620, s = ((t * Math.abs(v) + p * L2) % L2), k2 = Math.min(1, s / 40, (L2 - s) / 40); m.position.set(x + 4 * Math.sin(t * .05 + p * 9), W - .1 - 9 * (1 - k2) * (1 - k2) + .10 * Math.sin(t * 1.1 + p * 5), v > 0 ? -300 + s : 320 - s); m.rotation.set(.012 * Math.sin(t * .9), v > 0 ? 0 : Math.PI, .03 * Math.sin(t * .7 + p)); }
      } };
  }
  /* Minikarte: Fluss, Piers, gruener Streifen */
  function karte(g, x, z, m) {
    g.fillStyle = '#1b5f86'; g.fillRect(x(DRUEBEN), z(-900), (KAI - DRUEBEN) * m, 1800 * m); g.fillStyle = '#3c7a56'; g.fillRect(x(KAI), z(Z0), (BORD - KAI) * m, (Z1 - Z0) * m);
    g.fillStyle = '#8d8a80'; for (const p of [RUMMEL, TRAINING, ...HALLEN]) g.fillRect(x(p.x), z(p.z0), (KAI - p.x) * m, (p.z1 - p.z0) * m);
  }
  window.CITY_WESTUFER = { KAI, BORD, DRUEBEN, Z0, Z1, RUMMEL, TRAINING, HALLEN, aufPier, imWasser, minX: RUMMEL.x - 3, bauen, flussStoff, karte,
    /* Boden westlich der letzten Strasse; null = nicht zustaendig */
    boden: (x, z, slab, wasser) => x > BORD ? null : x > KAI ? (z > Z0 && z < Z1 ? slab : 0) : aufPier(x, z) ? slab : x > DRUEBEN ? wasser : 0 };
})();
