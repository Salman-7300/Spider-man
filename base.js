/* ======================= Die Heldenbase =======================
   Plattform mit Halle und Terrasse auf dem Glasturm in Midtown. Sie steht
   mitten in der Welt: hinschwingen, landen, hineingehen - kein Ladebild.
   Modell und Lampenlicht stammen aus Blender (tools/blender/base.py).

   Aufruf: window.CITY_BASE({ T, ... }) - siehe game.js. */
(function () {
  'use strict';
  const UEBER = 3.9;                                     // Fussboden ueber dem Turmdach
  /* Podeste im Bogen: Ort und Blickwinkel, wie in base.py */
  const PODEST = [-76, -38, 0, 38, 76].map((w) => { const a = w * Math.PI / 180; return { x: 6.9 * Math.sin(a), z: -3.4 - 6.3 * Math.cos(a), w: a }; });
  const PLATZ = { haupt: 2, kobalt: 1, orkan: 3, sehne: 0, basalt: 4 };
  const AUFZUG = { x: -9.0, z: -.2 };

  window.CITY_BASE = function (o) {
    /* Lage: der Turm, den newyork.js in dieser Stadt ausgesucht hat. Jeder
       Spielstand hat eine andere Stadt - eine feste Stelle schwebte bei den
       meisten Spielern in der Luft. */
    const L = o.turm, X = L.x, Y = L.dach + UEBER, Z = L.z;
    const T = o.T, B = { X, Y, Z, PODEST, PLATZ, turm: L, da: false, drin: false, nah: false };
    const G = new T.Group(); G.name = 'Heldenbase'; G.position.set(X, Y, Z); B.gruppe = G;
    const H = o.helden, schilder = {}, figuren = {}, zeit = { t: 0, bild: 0 };

    B.helden = () => {};
    /* ---- Hindernisse ---- */
    const bau = { name: 'Heldenbase' };
    const k = (x0, x1, y0, y1, z0, z1, mehr) => o.addCollider(Object.assign({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1, y0: Y + y0, h: Y + y1, bau, base: true }, mehr));
    const W = { keinKlettern: true };
    B.kollider = function () {
      k(-11.1, 11.1, -.62, 0, -13.6, 13.6); k(-10.9, 10.9, 5.36, 5.95, -13.3, 2.6);
      k(-10.4, 10.4, 0, 5.4, -13.0, -12.74, W); k(-10.62, -10.28, 0, 5.4, -13.0, 1.95, W); k(10.28, 10.62, 0, 5.4, -13.0, 1.95, W);
      k(-1.15, 1.15, 0, .88, -3.75, -1.45, Object.assign({ klein: true }, W));
      k(-10.3, -9.35, 0, .93, -4.3, -1.75, W); k(9.0, 10.28, 0, .90, -3.6, .75, Object.assign({ klein: true }, W)); k(7.6, 9.0, 0, .55, -.35, .78, Object.assign({ klein: true }, W));
      k(7.5, 8.4, 0, .40, -2.2, -1.3, Object.assign({ klein: true }, W));
      for (const x of [-9.7, 9.7]) k(x - .42, x + .42, 0, 1.2, -12.3, -11.5, W);
      for (const s of [-1, 1]) {
        const a = (p, q) => [Math.min(s * p, s * q), Math.max(s * p, s * q)];
        k(...a(9.75, 10.75), 0, .95, 3.3, 6.5, Object.assign({ klein: true }, W)); k(...a(9.75, 10.75), 0, .95, 10.3, 12.9, Object.assign({ klein: true }, W));
        k(...a(10.82, 10.94), 0, 1.10, 6.7, 10.1, W); k(...a(8.2, 9.4), 0, .47, 4.0, 6.0, Object.assign({ klein: true }, W));
      }
      for (const p of PODEST) {
        k(p.x - .45, p.x + .45, 0, 2.1, p.z - .45, p.z + .45, W); k(p.x - .95, p.x + .95, 0, .26, p.z - .95, p.z + .95, Object.assign({ klein: true }, W));
        for (const d of [-.68, 0, .68]) { const a = Math.PI - p.w + d, x = p.x + Math.sin(a) * 1.42, z = p.z + Math.cos(a) * 1.42; k(x - .26, x + .26, 0, 3.05, z - .26, z + .26, W); }
      }
      k(6.35, 6.85, 0, 1.2, 11.35, 11.85, W);
    };

    /* ---- Modell und Lampenlicht ---- */
    const mats = [];
    function bild(datei) {
      const t = new T.TextureLoader().load(datei); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
    }
    B.lade = function (loader, fertig) {
      loader.load('assets/base.glb', (g) => {
        o.optik(() => {
          const licht = bild('assets/base-licht.jpg'), ao = bild('assets/base-ao.jpg'); licht.encoding = T.sRGBEncoding;
          g.scene.traverse((q) => {
            if (!q.isMesh) return; const m = q.material, n = m.name; mats.push(m);
            q.receiveShadow = !/Leucht|Lampe|Rot|Glas/.test(n); q.castShadow = /Paneel|Metall|Dunkel|SteinDunkel|Holz|Stoff|Blatt/.test(n);
            m.metalness = Math.min(m.metalness, .15); m.side = /Glas/.test(n) ? T.DoubleSide : T.FrontSide;
            if (/Leucht|Lampe|Rot/.test(n)) { m.emissive = m.color.clone(); m.emissiveIntensity = /Lampe/.test(n) ? 1.5 : 1.25; m.color.multiplyScalar(.2); return; }
            if (/Glas/.test(n)) { m.transparent = true; m.depthWrite = false; m.opacity = /Milch/.test(n) ? .42 : .16; q.renderOrder = 4; }
            const ton = { Stein: .60, Paneel: .62, Boden: 1.7, Dunkel: 1.9 }[n]; if (ton) m.color.multiplyScalar(ton);
            m.lightMap = licht; m.lightMapIntensity = 2.5; m.aoMap = ao; m.aoMapIntensity = .8;
          });
          G.add(g.scene); strebenWeg(g.scene); if (LIFT) freiSchneiden(g.scene); sockelBauen(); schilderBauen(); stadtModell(); fahrstuhlUnten(); B.da = true;
        });
        if (fertig) fertig();
      }, undefined, () => { if (fertig) fertig(); });
    };

    /* ---- Sockel zwischen Turmdach und Plattform ----
       Die Streben im Modell passen nur auf ein einziges Dach. Sie kommen weg,
       dafuer wird hier ein Trichter in der Groesse des wirklichen Daches gebaut. */
    function strebenWeg(wurzel) {
      wurzel.updateMatrixWorld(true); const inv = new T.Matrix4().copy(G.matrixWorld).invert(), M = new T.Matrix4(), v = new T.Vector3();
      wurzel.traverse((q) => {
        if (!q.isMesh || !q.geometry.index || !/Metall|Dunkel/.test(q.material.name)) return; const ix = q.geometry.index, p = q.geometry.attributes.position, neu = []; M.multiplyMatrices(inv, q.matrixWorld); const y = new Float32Array(p.count); for (let i = 0; i < p.count; i++) y[i] = v.fromBufferAttribute(p, i).applyMatrix4(M).y;
        /* zusammenhaengende Teile: eine Strebe reicht von der Plattform bis -3,9 m */
        const el = new Int32Array(p.count).map((_, i) => i), wur = (i) => { while (el[i] !== i) { el[i] = el[el[i]]; i = el[i]; } return i; }, ort = new Map(); for (let i = 0; i < p.count; i++) { const s = p.getX(i) + '|' + p.getY(i) + '|' + p.getZ(i), a = ort.get(s); if (a === undefined) ort.set(s, i); else el[wur(i)] = wur(a); }
        for (let i = 0; i < ix.count; i += 3) { const a = wur(ix.getX(i)); el[wur(ix.getX(i + 1))] = a; el[wur(ix.getX(i + 2))] = a; } const tief = new Map(); for (let i = 0; i < p.count; i++) { const w = wur(i); tief.set(w, Math.min(tief.has(w) ? tief.get(w) : 9, y[i])); }
        for (let i = 0; i < ix.count; i += 3) if (tief.get(wur(ix.getX(i))) > -1.6) neu.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); if (neu.length < ix.count) { q.geometry.setIndex(neu); B.streben = (B.streben || 0) + (ix.count - neu.length) / 3; }
      });
    }
    /* Wo die Glaskabine auf der Terrasse steht, kommt weg, was hindurchragt (Gelaender, Randleiste). */
    function freiSchneiden(wurzel) {
      wurzel.updateMatrixWorld(true); const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
      wurzel.traverse((q) => { if (!q.isMesh || !q.geometry.index) return; const ix = q.geometry.index, p = q.geometry.attributes.position, neu = []; for (let i = 0; i < ix.count; i += 3) { let x = 0, z = 0, y = 0; for (let j = 0; j < 3; j++) { v[j].fromBufferAttribute(p, ix.getX(i + j)).applyMatrix4(q.matrixWorld); const l = LIFT.lokal(v[j]); x += l.x / 3; y += (v[j].y - Y) / 3; z += l.z / 3; } if (Math.abs(x) < 1.35 && Math.abs(z) < 1.35 && y > .04 && y < 3.2) continue; neu.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); } if (neu.length < ix.count) q.geometry.setIndex(neu); });
    }
    function sockelBauen() {
      const a = [L.bw / 2 - .15, L.bd / 2 - .15, -UEBER + .04], b = [9.7, 12.2, -.60], pos = [], far = [], C = new T.Color(), eck = (q, i) => [q[0] * (i === 0 || i === 3 ? -1 : 1), q[2], q[1] * (i < 2 ? -1 : 1)], misch = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u);
      const drei = (p, q, s, f) => { pos.push(...p, ...q, ...s); C.setHex(f).convertSRGBToLinear(); for (let i = 0; i < 3; i++) far.push(C.r, C.g, C.b); }, vier = (p, q, s, t, f) => { drei(p, q, s, f); drei(p, s, t, f); };
      const licht = [];
      for (let k = 0; k < 4; k++) {
        const u0 = eck(a, k), u1 = eck(a, (k + 1) % 4), o0 = eck(b, k), o1 = eck(b, (k + 1) % 4), lang = Math.hypot(o1[0] - o0[0], o1[2] - o0[2]), n = Math.round(lang / 1.5);
        /* Felder mit Schattenfuge, dazwischen Rippen, die nach aussen stehen */
        const na = [k === 1 ? 1 : k === 3 ? -1 : 0, 0, k === 0 ? -1 : k === 2 ? 1 : 0], raus = (p, d) => [p[0] + na[0] * d, p[1], p[2] + na[2] * d];
        for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
          const s0 = i / n, s1 = (i + 1) / n, h0 = j / 3, h1 = (j + 1) / 3, P = (s, h) => misch(misch(u0, u1, s), misch(o0, o1, s), h), ton = [0x74828f, 0x7f8d9a, 0x8a98a5][(i * 7 + j * 5) % 3];
          vier(P(s0, h0), P(s0, h1), P(s1, h1), P(s1, h0), 0x2a3138); const e = .07, f = .045; vier(raus(P(s0 + (s1 - s0) * e, h0 + (h1 - h0) * f), .05), raus(P(s0 + (s1 - s0) * e, h1 - (h1 - h0) * f), .05), raus(P(s1 - (s1 - s0) * e, h1 - (h1 - h0) * f), .05), raus(P(s1 - (s1 - s0) * e, h0 + (h1 - h0) * f), .05), ton);
        }
        for (let i = 0; i <= n; i += 2) { const s = i / n, un = misch(u0, u1, s), ob = misch(o0, o1, s), t = [na[2] * .09, 0, -na[0] * .09]; const p1 = [un[0] - t[0], un[1], un[2] - t[2]], p2 = [un[0] + t[0], un[1], un[2] + t[2]], p3 = [ob[0] + t[0], ob[1], ob[2] + t[2]], p4 = [ob[0] - t[0], ob[1], ob[2] - t[2]], A_ = [p1, p2, p3, p4].map((p) => raus(p, .34)); vier(A_[0], A_[3], A_[2], A_[1], 0xb2bec9); vier(p1, p4, A_[3], A_[0], 0x7f8b97); vier(A_[1], A_[2], p3, p2, 0x7f8b97); vier(A_[0], A_[1], p2, p1, 0x2a3037); }
        /* Lichtband rundum unter der Plattform und an der Dachkante */
        licht.push([raus(misch(o0, o1, .02), .40), raus(misch(o0, o1, .98), .40), .10], [raus(misch(u0, u1, .03), .42), raus(misch(u0, u1, .97), .42), .07]);
      }
      /* Unterseite der Plattform zwischen Trichter und Rand */
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(far, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x0b1a1c })); m.name = 'Base-Sockel'; m.castShadow = m.receiveShadow = true; G.add(m);
      const lm = new T.MeshBasicMaterial({ color: 0x39e6dc, toneMapped: false }); for (const [p, q, d] of licht) { const x = new T.Mesh(new T.BoxGeometry(Math.abs(q[0] - p[0]) || d, d, Math.abs(q[2] - p[2]) || d), lm); x.position.set((p[0] + q[0]) / 2, p[1] + (d > .08 ? -.12 : .10), (p[2] + q[2]) / 2); x.name = 'Base-Lichtband'; G.add(x); }
    }

    /* ---- Schilder an den Podesten ---- */
    function tafel(b, h, mal) {
      const c = document.createElement('canvas'); c.width = b; c.height = h; const g = c.getContext('2d'); mal(g, b, h);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.userData = { g, mal }; return t;
    }
    const css = (f) => '#' + f.toString(16).padStart(6, '0');
    function malSchild(g, b, h, held) {
      const offen = H.offen(held.id), da = H.fertig(held.id), aktiv = H.jetzt === held.id, f = css(held.farbe);
      g.clearRect(0, 0, b, h); g.fillStyle = 'rgba(6,10,15,.78)'; g.fillRect(0, 0, b, h); g.fillStyle = f; g.fillRect(0, 0, b, 7); g.fillRect(0, h - 3, b, 3);
      g.textAlign = 'center'; g.fillStyle = offen && da ? '#f3f8fb' : '#8d9aa6'; g.font = '800 74px system-ui,sans-serif'; g.fillText(held.name, b / 2, 92, b - 40);
      g.fillStyle = '#d5e4ea'; g.font = '600 36px system-ui,sans-serif'; g.fillText(held.rolle, b / 2, 146, b - 40);
      g.fillStyle = aktiv ? f : '#a9b6c1'; g.font = '500 30px system-ui,sans-serif';
      g.fillText(aktiv ? '● Spielst du gerade' + (held.ruestungen ? ': ' + H.ruestungVon(held.id).name : '') : !offen ? '🔒 ' + held.schloss : !da ? held.fehlt : 'Bereit', b / 2, 204, b - 40);
    }
    function schilderBauen() {
      for (const h of H.LISTE) {
        const p = PODEST[PLATZ[h.id]], t = tafel(560, 232, (g, b, hh) => malSchild(g, b, hh, h));
        const m = new T.Mesh(new T.PlaneGeometry(1.75, .725), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
        const a = Math.PI - p.w; m.position.set(p.x + Math.sin(a) * 1.18, 2.62, p.z + Math.cos(a) * 1.18); m.rotation.y = -p.w; m.renderOrder = 6;
        G.add(m); schilder[h.id] = t;
      }
    }
    B.schilderNeu = function () { for (const h of H.LISTE) { const t = schilder[h.id]; if (!t) continue; malSchild(t.userData.g, 560, 232, h); t.needsUpdate = true; } };

    /* ---- Figuren auf den Podesten ----
       Erst wenn man in die Naehe kommt, eine nach der anderen. Gesperrte
       Helden stehen nur als Umriss da. Wen man gerade spielt, dessen
       Podest zeigt beim Haupthelden den anderen Anzug, sonst nichts. */
    let reihe = null, baut = false;
    function wunsch(h) {
      const offen = H.offen(h.id) && H.fertig(h.id);
      if (h.id === 'haupt') return 'haupt:' + (H.jetzt === 'haupt' ? H.naechsterAnzug().id : H.anzug);
      if (h.ruestungen) return h.id + ':' + (H.jetzt === h.id ? H.naechsteRuestung(h.id).id : H.ruestung);
      if (H.jetzt === h.id) return '';
      return h.id + (offen ? ':da' : ':umriss');
    }
    function figurenTakt() {
      if (baut) return;
      for (const h of H.LISTE) {
        const w = wunsch(h), f = figuren[h.id] || (figuren[h.id] = { was: '', g: null, lager: {} });
        if (f.was === w) continue;
        if (f.g) f.g.visible = false; f.g = null;
        if (!w) { f.was = w; continue; }
        if (f.lager[w]) { f.g = f.lager[w]; f.g.visible = true; f.was = w; continue; }
        baut = true; const [, art] = w.split(':'), um = art === 'umriss', eigen = !um || H.fertig(h.id);
        /* Umriss: das eigene Modell, sobald es eines gibt, sonst der Anzug */
        H.statue(eigen ? h.id : 'haupt', { anzug: h.id === 'haupt' || h.ruestungen ? art : 'nachtfaden', umriss: um, farbe: h.farbe, clip: h.stand || 'idle', zeit: .07 + .13 * PLATZ[h.id], gross: h.gross })
          .then((g) => {
            baut = false; f.was = w; if (!g) return; const p = PODEST[PLATZ[h.id]]; o.optik(() => {
              g.position.set(p.x, .275, p.z); g.rotation.y = -p.w; G.add(g); if (um) g.traverse((q) => { if (q.material && q.material.userData !== undefined && q.isSkinnedMesh) q.castShadow = false; });
            }); f.lager[w] = g; f.g = g;
          }).catch(() => { baut = false; f.was = w; });
        return;
      }
    }

    /* ---- Die Stadt als Hologramm auf dem Tisch ---- */
    let holo = null;
    function stadtModell() {
      const s = .0043, liste = o.boxen.filter((b) => Math.hypot(b.x, b.z) < 285);
      const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { f: { value: new T.Color(0x2fd9cf) } },
        vertexShader: 'varying float h;varying vec3 c;void main(){h=position.y;c=vec3(1.);\n#ifdef USE_INSTANCING_COLOR\nc=instanceColor;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform vec3 f;varying float h;varying vec3 c;void main(){gl_FragColor=vec4(f*c*(.05+.36*h*h),1.);}' });
      const im = new T.InstancedMesh(geo, m, liste.length), q = new T.Matrix4(), f = new T.Color();
      liste.forEach((b, i) => { q.makeScale(b.w * s, b.h * s * 1.5, b.d * s); q.setPosition(b.x * s, 0, b.z * s); im.setMatrixAt(i, q); const turm = Math.abs(b.x - X) < 2 && Math.abs(b.z - Z) < 2; im.setColorAt(i, turm ? f.setRGB(9, 1.6, .5) : f.setRGB(1, 1, 1)); });
      im.frustumCulled = false; holo = new T.Group(); holo.position.set(0, .905, -2.6); holo.add(im); holo.renderOrder = 5; im.renderOrder = 5;
      const kegel = new T.Mesh(new T.CylinderGeometry(1.30, 1.25, .5, 48, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
        vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(vec3(.18,.85,.80)*.30*pow(1.-h,2.),1.);}' }));
      kegel.position.y = .25; kegel.renderOrder = 5; holo.add(kegel); G.add(holo);
      /* Bildschirme ueber der Werkbank */
      const gross = tafel(640, 500, malLage); const wand = new T.Mesh(new T.PlaneGeometry(2.32, 1.82), new T.MeshBasicMaterial({ map: gross, toneMapped: false })); wand.position.set(-10.215, 3.15, -2.85); wand.rotation.y = Math.PI / 2; G.add(wand); B.lagebild = gross;
      const klein = tafel(300, 200, (g, b, h) => { g.fillStyle = '#06131a'; g.fillRect(0, 0, b, h); g.strokeStyle = '#2ed6cb'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= b; x += 6) { const y = h * .5 + Math.sin(x * .07) * 26 * Math.sin(x * .013 + 1) + Math.sin(x * .31) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.fillStyle = '#1b5f66'; for (let i = 0; i < 9; i++) g.fillRect(14 + i * 31, h - 14 - (i * 37 % 41), 18, i * 37 % 41); });
      for (let i = 0; i < 3; i++) { const s2 = new T.Mesh(new T.PlaneGeometry(.80, .56), new T.MeshBasicMaterial({ map: klein, toneMapped: false })); s2.position.set(-10.16, 1.42, -3.9 + .9 * i); s2.rotation.y = Math.PI / 2; G.add(s2); }
    }
    function malLage(g, b, h) {
      g.fillStyle = '#050d13'; g.fillRect(0, 0, b, h); const s = .72, cx = 205, cy = h / 2 + 8;
      for (const q of o.boxen) { const x = cx + q.x * s * .62, y = cy + q.z * s; if (x < 8 || x > 400 || y < 54 || y > h - 8) continue; g.fillStyle = q.h > 45 ? '#2fa8a6' : '#174a55'; g.fillRect(x - q.w * s * .31, y - q.d * s * .5, Math.max(2, q.w * s * .62), Math.max(2, q.d * s)); }
      g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(cx + X * s * .62, cy + Z * s, 7, 0, 7); g.fill();
      g.fillStyle = '#e9f6f7'; g.font = '800 34px system-ui,sans-serif'; g.fillText('STADTLAGE', 18, 38);
      const d = o.lage ? o.lage() : []; g.font = '600 23px system-ui,sans-serif'; let y = 96; for (const [n, w] of d) { g.fillStyle = '#7fa3ad'; g.fillText(n, 418, y, 205); g.fillStyle = '#f3f8fb'; g.font = '800 30px system-ui,sans-serif'; g.fillText(String(w), 418, y + 33, 205); g.font = '600 23px system-ui,sans-serif'; y += 84; }
    }

    /* ---- Aufzug unten an der Strasse ---- */
    /* Tuer an der Strasse: die Seite des Turms, vor der man frei stehen kann */
    const U = (() => {
      let best = null; for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const v of [0, .22, -.22, .38, -.38]) {
        const x = X + nx * (L.w / 2 + .47) + nz * v * L.w, z = Z + nz * (L.d / 2 + .47) + nx * v * L.d, frei = o.platzFrei ? o.platzFrei(x + nx * 1.7, z + nz * 1.7) : true, w = (frei ? 0 : 10) + Math.abs(v) + (nz === 1 ? 0 : nz === -1 ? .1 : .2); if (!best || w < best.w) best = { x, z, nx, nz, w };
      } return best;
    })();
    B.unten = U;
    let LIFT = null;
    /* Der Panoramalift (lift.js). Nur wo aussen am Turm kein Platz ist, bleibt die einfache Tuer. */
    B.liftBauen = function () {
      if (!window.CITY_LIFT || !o.kollider) return; const ort = window.CITY_LIFT_PLATZ({ turm: L, boden: o.boden, platzFrei: o.platzFrei, kollider: o.kollider, oben: Y }); if (!ort) return;
      const halb = (y) => { let h = ort.nz ? L.d / 2 : L.w / 2; for (const s of L.stufen || []) if (y > s.y - .2) h = (ort.nz ? s.d : s.w) / 2; return h; }, nah = ort.nz ? L.d / 2 : L.w / 2;
      LIFT = B.lift = window.CITY_LIFT({ T, ort, turm: L, oben: Y, szene: o.szene, spieler: o.spieler, addCollider: o.addCollider, SFX: o.SFX, blick: o.blick, terrasseSeite: ort.nz ? (ort.x > X ? 1 : -1) * -1 : ort.nx * -1,
        luecke: (y) => ort.y + y > Y - 4.6 ? 0 : nah + .56 - halb(ort.y + y) });
      LIFT.hindernisse(); B.tuerUnten = LIFT.G;
    };
    function fahrstuhlUnten() {
      if (LIFT) return;
      const g = new T.Group(), mt = (c, r) => new T.MeshStandardMaterial({ color: c, roughness: r === undefined ? .5 : r, metalness: .1 });
      const kasten = (m, b, h, t, x, y, z) => { const q = new T.Mesh(new T.BoxGeometry(b, h, t), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
      const dunkel = mt(0x1c2229), metall = mt(0x8b949c, .4), leucht = new T.MeshBasicMaterial({ color: 0x47efe4, toneMapped: false });
      kasten(dunkel, 2.5, 3.3, .5, 0, 1.65, .25); kasten(metall, .86, 2.35, .06, -.45, 1.2, .52); kasten(metall, .86, 2.35, .06, .45, 1.2, .52);
      kasten(leucht, 2.3, .05, .04, 0, 2.52, .52); kasten(leucht, .05, 2.4, .04, -1.05, 1.25, .52); kasten(leucht, .05, 2.4, .04, 1.05, 1.25, .52);
      const t = tafel(512, 128, (c, b, h) => { c.fillStyle = '#0a1016'; c.fillRect(0, 0, b, h); c.fillStyle = '#5cf3e8'; c.textAlign = 'center'; c.font = '800 76px system-ui,sans-serif'; c.fillText('▲ BASE', b / 2, 92); });
      const s = new T.Mesh(new T.PlaneGeometry(2.1, .525), new T.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(0, 2.9, .515); g.add(s);
      g.position.set(U.x, o.boden(U.x + U.nx, U.z + U.nz), U.z); g.rotation.y = Math.atan2(U.nx, U.nz); g.name = 'BaseAufzug'; o.szene.add(g); B.tuerUnten = g;
      const q = U.nz ? [1.25, .28] : [.28, 1.25]; o.addCollider({ x0: U.x - q[0] + U.nx * .25, x1: U.x + q[0] + U.nx * .25, z0: U.z - q[1] + U.nz * .25, z1: U.z + q[1] + U.nz * .25, h: g.position.y + 3.3, bau: { name: 'BaseAufzug' }, keinKlettern: true });
    }

    /* ---- Was man tun kann (Taste C) ---- */
    const rel = { x: 0, y: 0, z: 0 };
    B.kandidat = function () {
      if (LIFT) { const k = LIFT.kandidat(); if (k) return k; if (LIFT.beschaeftigt()) return null; }
      if (!B.da) return null; const p = o.spieler; rel.x = p.pos.x - X; rel.y = p.pos.y - Y; rel.z = p.pos.z - Z;
      const d = Math.hypot(p.pos.x - (U.x + U.nx), p.pos.z - (U.z + U.nz));
      if (!LIFT && d < 1.9 && p.onGround && Math.abs(p.pos.y - B.tuerUnten.position.y) < 1.2) return { text: 'Mit dem Aufzug in die Base', tun: () => B.hoch() };
      if (Math.abs(rel.x) < 14 && Math.abs(rel.z) < 16 && rel.y < -2.5 && rel.y > -8 && p.onGround) return { text: 'Hinauf in die Base', tun: () => B.hoch() };
      if (!B.drin || !p.onGround || Math.abs(rel.y) > 1.2) return null;
      if (Math.hypot(rel.x - AUFZUG.x, rel.z - AUFZUG.z) < 1.5) return { text: LIFT ? 'Schnell zur Straße' : 'Mit dem Aufzug zur Straße', tun: () => B.runter() };
      if (o.kapitel && Math.hypot(rel.x, rel.z + 2.6) < 2.4) { const k = o.kapitel(); if (k) return k; }
      for (const h of H.LISTE) {
        const q = PODEST[PLATZ[h.id]]; if (Math.hypot(rel.x - q.x, rel.z - q.z) > 2.6) continue;
        if (!H.offen(h.id)) return { text: h.name + ' – wird mit ' + h.schloss + ' frei', tun: () => o.melde('🔒 ' + h.name + ' hilft dir in ' + h.schloss + '. Danach kannst du ihn spielen.') };
        if (!H.fertig(h.id)) return { text: h.name + ' – ' + h.fehlt, tun: () => o.melde(h.name + ': ' + h.text + '. ' + h.fehlt + '.') };
        if (H.jetzt === h.id) {
          if (h.ruestungen) { const r = H.naechsteRuestung(h.id); return { text: 'Rüstung wechseln: ' + r.name + ' (' + r.art + ')', tun: () => B.wechsel(h.id, r.id) }; }
          if (h.id !== 'haupt') return { text: o.baum ? 'Ausrüstung von ' + h.name + ' verbessern' : 'Du spielst ' + h.name, tun: () => o.baum ? o.baum(h.id) : o.melde(h.text) };
          const a = H.naechsterAnzug(); return { text: 'Anzug wechseln: ' + a.name, tun: () => B.wechsel('haupt', a.id) };
        }
        return { text: 'Als ' + h.name + (h.ruestungen ? ' · ' + H.ruestungVon(h.id).name : '') + ' spielen', tun: () => B.wechsel(h.id) };
      }
      return null;
    };
    B.hoch = function () { return o.blende(() => { o.setze({ x: X + AUFZUG.x + 1.8, y: Y, z: Z + AUFZUG.z }, Math.PI * .86); B.takt(0, true); }); };
    B.runter = function () { if (LIFT) return o.blende(() => { const z = LIFT.welt(0, 0, 4.6); o.setze({ x: z.x, y: LIFT.unten.y, z: z.z }, Math.atan2(LIFT.unten.nx, LIFT.unten.nz)); }); return o.blende(() => { o.setze({ x: U.x + U.nx * 1.9, y: B.tuerUnten.position.y, z: U.z + U.nz * 1.9 }, Math.atan2(U.nx, U.nz)); }); };

    /* ---- Der Wechsel: ein Lichtring faehrt hoch, dahinter wird getauscht ---- */
    let huelle = null, lauf = null;
    B.wechsel = function (id, anzug) {
      if (lauf) return false; const grund = o.gesperrt && o.gesperrt(); if (grund) { o.melde(grund); return false; }
      const h = H.held(id), f = id === 'haupt' && anzug === 'klassisch' ? 0xff5a4a : h.farbe;
      if (!huelle) o.optik(() => {
        huelle = new T.Group();
        const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { f: { value: new T.Color() }, s: { value: 0 }, a: { value: 1 }, z: { value: 0 } },
          vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: 'uniform vec3 f;uniform float s,a,z;varying vec2 u;void main(){float k=smoothstep(s,s-.03,u.y);float r=exp(-pow((u.y-s)*22.,2.));float l=.5+.5*sin(u.x*160.+u.y*30.-z*22.);float b=k*(.55+.45*l)*(.35+.65*u.y/max(s,.01))+r*2.2;gl_FragColor=vec4(f*b*a+vec3(r*.7*a),1.);}' });
        const q = new T.Mesh(new T.CylinderGeometry(.62, .62, 2.25, 36, 1, true), m); q.position.y = 1.12; huelle.add(q); huelle.m = m; huelle.renderOrder = 8; q.renderOrder = 8; o.szene.add(huelle);
      });
      huelle.visible = true; huelle.m.uniforms.f.value.setHex(f); lauf = { t: 0, da: false, fertig: false, h };
      H.waehle(id, anzug, B.warteAufRing).then((ok) => { if (lauf) { lauf.da = true; lauf.ok = ok; } });
      o.halte(true); o.klang('an'); return true;
    };
    /* Getauscht wird erst, wenn der Ring oben ist */
    B.warteAufRing = () => new Promise((ja) => { if (!lauf) return ja(); const w = () => { if (!lauf || lauf.t > .42) ja(); else setTimeout(w, 16); }; w(); });
    function wechselTakt(dt) {
      if (!lauf) return; const u = huelle.m.uniforms, L = lauf; L.t += dt; huelle.position.copy(o.spieler.pos); u.z.value = L.t;
      if (!L.oben) { u.s.value = Math.min(1.04, L.t / .42); u.a.value = 1; if (L.da && L.t > .5) { L.oben = L.t; if (L.ok) { o.klang('fertig'); o.titel(L.h, H.jetzt === 'haupt' ? H.ANZUEGE.find((a) => a.id === H.anzug).name : '', H.ruestungVon(H.jetzt)); } else o.melde('Das hat nicht geklappt. Versuch es gleich noch einmal.'); B.schilderNeu(); } else if (L.t > 20) { L.da = true; L.ok = false; } }
      else { const e = (L.t - L.oben) / .45; u.a.value = Math.max(0, 1 - e) ** 1.6; u.s.value = 1.04; if (e >= 1) { huelle.visible = false; lauf = null; o.halte(false); } }
    }
    B.beschaeftigt = () => !!lauf || !!LIFT && LIFT.beschaeftigt();
    B.fuehrt = (dt) => !!LIFT && LIFT.fuehrt(dt);
    B.kamera = (cam, dt) => !!LIFT && LIFT.kamera(cam, dt);

    /* ---- Je Bild ---- */
    B.takt = function (dt, sofort) {
      if (LIFT) LIFT.takt(dt); if (!B.da) return; const p = o.spieler.pos, dx = p.x - X, dz = p.z - Z, dy = p.y - Y; zeit.t += dt;
      const war = B.drin; B.drin = Math.abs(dx) < 11.6 && Math.abs(dz) < 14.1 && dy > -1 && dy < 7; B.innen = B.drin && dy < 1 && Math.abs(dx) < 9.4 && dz < 11.8 || !!LIFT && dy > -1 && dy < 1 && LIFT.nah();
      B.nah = dx * dx + dz * dz + dy * dy < 70 * 70;
      if (B.drin && !war) { B.schilderNeu(); if (B.lagebild) { malLage(B.lagebild.userData.g, 640, 500); B.lagebild.needsUpdate = true; } if (o.betreten) o.betreten(); }
      if ((zeit.bild++ & 7) === 0 || sofort) { if (B.nah) figurenTakt(); for (const q in figuren) if (figuren[q].g) figuren[q].g.visible = B.nah; if (holo) holo.visible = B.nah; }
      if (holo && holo.visible) holo.rotation.y += dt * .10;
      wechselTakt(dt);
    };
    /* Haus auf der Minikarte, am Rand festgehalten */
    B.karte = function (g, cx, cy, mp, f) {
      if (!B.da) return; let px = (X - o.spieler.pos.x) * mp, py = (Z - o.spieler.pos.z) * mp; const r = Math.hypot(px, py), R = cx - 11; if (r > R) { px *= R / r; py *= R / r; }
      if (f) [px, py] = f(px, py); px += cx; py += cy; g.fillStyle = 'rgba(6,12,18,.9)'; g.beginPath(); g.arc(px, py, 7.5, 0, 7); g.fill(); g.fillStyle = '#4df0e5'; g.beginPath(); g.moveTo(px, py - 5); g.lineTo(px + 5, py); g.lineTo(px + 3, py); g.lineTo(px + 3, py + 4); g.lineTo(px - 3, py + 4); g.lineTo(px - 3, py); g.lineTo(px - 5, py); g.fill();
    };
    B.figuren = figuren;
    return B;
  };
})();
