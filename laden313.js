/* ======================= Der echte Laden hinter der Scheibe 3.13 =======================
   Bis 3.12 zeigte das Schaufenster einen gebauten Laden, aber nur als Bild. Schlug man
   ein Loch in die Front, lag dahinter irgendein Raum aus Kaesten: Aus der Pizzeria
   wurde eine Werkstatt.

   Jetzt steht dort derselbe Laden als echter Raum: gleiche Theke, gleiche Regale, an
   derselben Stelle. Die Formen stammen aus denselben Blender-Raeumen wie die Bilder
   (tools/werkstatt313), die Farbe liefert weiter das Bild (ladenraumPatch in
   city-visuals.js). Geoeffnet wird ein Laden erst beim ersten Bruch, vorher kostet er nichts.

     oeffnen   Bildscheibe weg, Fassade dahinter weg, Raum und echte Scheiben hinein,
               Kollision so ausgeschnitten, dass man hineingehen kann
     loch      der Bruch schneidet Rahmen, Scheiben und auf Wunsch die Decke auf
     seite     ein Loch in der Hauswand daneben oeffnet die Seitenwand des Ladens
     scheibe   ein einzelnes Schaufenster zerspringt
     Moebel    einzeln zerstoerbar, nahe am Bruch umgeworfen; grosse Koerper bleiben stehen

   Raumkoordinaten: x 0..8 nach rechts (von aussen), y 0..3,2 hoch, z 0..-6 hinein.
   window.CITY_LADEN313(THREE, o) -> { zu, an, oeffnen, loch, seite, scheibe, schliessen, offen, sichern, laden, bereit }
   Pruefungen: tools/test-laden313.cjs */
(function (root) {
  'use strict';
  const ART = [0, .25, -.25];   // fest, Buendel aus Kleinkram, Schrift
  const RB = 8, RH = 3.2, RT = 6, WAND = .45, NR = 700000;
  /* Datei: 'R313', Laenge des Kopfs, JSON, dann je Laden Punkte (12 Byte) und Dreiecke, gepackt mit meshopt */
  function lies(puffer, entpacker) {
    const b = new Uint8Array(puffer), d = new DataView(b.buffer, b.byteOffset); if (String.fromCharCode(...b.subarray(0, 4)) !== 'R313') throw new Error('raeume313: falsche Datei');
    const n = d.getUint32(4, true), K = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), o = 8 + n;
    return K.map((k) => {
      const v = new Uint8Array(k.v * 12), ix = new Uint8Array(k.i * 4); entpacker.decodeVertexBuffer(v, k.v, 12, b.subarray(o + k.va[0], o + k.va[0] + k.va[1])); entpacker.decodeIndexBuffer(ix, k.i, 4, b.subarray(o + k.ia[0], o + k.ia[0] + k.ia[1]));
      const u = new Uint16Array(v.buffer), ort = new Float32Array(k.v * 3), farbe = new Float32Array(k.v * 4), satz = new Uint16Array(k.v), m = [RB, RH, -RT];
      for (let i = 0; i < k.v; i++) { for (let j = 0; j < 3; j++) { ort[i * 3 + j] = (u[i * 6 + j] / 65535 * 1.1 - .05) * m[j]; farbe[i * 4 + j] = v[i * 12 + 8 + j] / 255; } farbe[i * 4 + 3] = ART[v[i * 12 + 11]] || 0; satz[i] = u[i * 6 + 3]; }
      /* Saetze kommen als [x0, y0, z0, x1, y1, z1, fest] mit y in den Raum hinein und z nach oben */
      return { name: k.n, ort, farbe, satz, index: new Uint32Array(ix.buffer), saetze: k.saetze.map((s) => ({ x0: s[0], x1: s[3], y0: s[2], y1: s[5], z0: -s[4], z1: -s[1], fest: !!s[6] })), huelle: k.huelle };
    });
  }
  const zufall = (n) => { const x = Math.sin(n * 91.7 + 13.1) * 4375.5; return x - Math.floor(x); };
  const fabrik = function (T, o) {
    const fronten = o.fronten || [], masse = o.masse, je = new Map(), offen = new Map(), Q = new T.Vector3(), M = new T.Matrix4();
    let daten = null, lade = null;
    /* Welcher Laden gehoert zu welchem Haus? Die Fronten stehen 3 cm vor der Wand. */
    fronten.forEach((q, nr) => {
      const px = q.x - q.nx * .6, pz = q.z - q.nz * .6, i = o.haeuser.findIndex((h) => h.koll && px > h.koll.x0 && px < h.koll.x1 && pz > h.koll.z0 && pz < h.koll.z1); if (i < 0) return;
      const c = o.haeuser[i].koll, a = q.nx ? 'x' : 'z', t = q.nx ? 'z' : 'x', n = q.nx || q.nz, seite = a + (n > 0 ? '1' : '0'), m = masse(q), halle = !!(c.boden && c.boden.raster), tief = halle ? Math.min(4.2, (c[a + '1'] - c[a + '0']) * .45) : Math.min(RT, c[a + '1'] - c[a + '0'] - .6);
      /* laengs: Ort auf der Querachse zu einer Laenge l (nach rechts) */
      const rt = t === 'x' ? q.nz : -q.nx, L = { nr, i, q, m, a, t, n, halle, boden: !!c.boden, seite, rand: q[a] - n * .03, rt, mid: q[t], tief, y: q.y };
      const g = [q[t] + rt * m.g0, q[t] + rt * m.g1].sort((x, y) => x - y); L.l = g[0]; L.u = g[1];
      L.vol = { [t + '0']: g[0], [t + '1']: g[1], [a + '0']: Math.min(L.rand, L.rand - n * tief), [a + '1']: Math.max(L.rand, L.rand - n * tief), y0: q.y, y1: q.y + RH };
      if (!je.has(i)) je.set(i, []); je.get(i).push(L);
    });
    /* Haeuser auf Saeulen: Der Laden ist dort ein eigener Kasten in der offenen Halle. Bis 3.12 war er nur eine Front, von hinten sah und lief man hindurch. */
    function kaesten() {
      const P = [], N = [], C = [], F = new T.Color(); let zahl = 0;
      for (const l of je.values()) for (const L of l) {
        if (!L.halle) continue; zahl++; const m = L.m, w = [m.a, m.b], h = m.yG + m.schild + .08, t = L.tief + .14, f = o.rahmen ? o.rahmen(L.q.laden) : [.2, .2, .2];
        const ort = (x, y, d) => { const v = new T.Vector3(); v[L.t] = L.mid + L.rt * x; v[L.a] = L.rand - L.n * d; v.y = L.y + y; return v; };
        const viereck = (E, n, k) => { const V = E.map((e) => ort(...e)), nn = new T.Vector3(); nn[L.t] = L.rt * n[0]; nn.y = n[1]; nn[L.a] = -L.n * n[2]; const e1 = V[1].clone().sub(V[0]), e2 = V[2].clone().sub(V[0]), um = e1.cross(e2).dot(nn) < 0; for (const j of um ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { P.push(V[j].x, V[j].y, V[j].z); N.push(nn.x, nn.y, nn.z); C.push(f[0] * k, f[1] * k, f[2] * k); } };
        const kasten = (x0, x1, y0, y1, d0, d1, k) => { viereck([[x0, y0, d0], [x0, y0, d1], [x0, y1, d1], [x0, y1, d0]], [-1, 0, 0], k); viereck([[x1, y0, d0], [x1, y0, d1], [x1, y1, d1], [x1, y1, d0]], [1, 0, 0], k); viereck([[x0, y0, d1], [x1, y0, d1], [x1, y1, d1], [x0, y1, d1]], [0, 0, 1], k); viereck([[x0, y1, d0], [x1, y1, d0], [x1, y1, d1], [x0, y1, d1]], [0, 1, 0], k * .8); };
        kasten(w[0], w[1], 0, h, .0, t, 1.25); for (const [x0, x1, d0] of [[w[0] - .05, w[0], 0], [w[1], w[1] + .05, 0], [w[0], w[1], t]]) kasten(x0, x1, 0, .24, d0, t + .05, .7); kasten(w[0] - .06, w[1] + .06, h - .16, h + .06, .0, t + .06, 1.7);
        /* Felder und Hintertuer */
        const nx = Math.max(2, Math.round((w[1] - w[0]) / 1.5)), b = (w[1] - w[0]) / nx; for (let j = 0; j <= nx; j++) { const x = Math.max(w[0] + .04, Math.min(w[1] - .04, w[0] + j * b)); kasten(x - .04, x + .04, .24, h - .16, t, t + .035, 1.7); } const d = w[0] + b * .5; kasten(d - .48, d + .48, .03, 2.14, t, t + .06, 2.1); kasten(d - .42, d + .42, .1, 2.06, t + .05, t + .075, 1.45);
        for (const [x0, x1] of [[w[0] - .035, w[0]], [w[1], w[1] + .035]]) for (let j = 0; j <= 2; j++) { const z = .05 + j * (t - .1) / 2; kasten(x0, x1, .24, h - .16, Math.max(0, z - .04), z + .04, 1.7); }
        if (o.hallenkasten) { const r = { [L.t + '0']: Math.min(L.mid + L.rt * m.a, L.mid + L.rt * m.b), [L.t + '1']: Math.max(L.mid + L.rt * m.a, L.mid + L.rt * m.b), [L.a + '0']: Math.min(L.rand, L.rand - L.n * t), [L.a + '1']: Math.max(L.rand, L.rand - L.n * t), y0: -1, h: L.y + h }; o.hallenkasten(L, r); }
      }
      if (!zahl) return 0; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
      const mat = new T.MeshLambertMaterial({ vertexColors: true }), x = new T.Mesh(g, mat); x.name = 'Ladenkaesten313'; x.receiveShadow = true; x.castShadow = false; x.matrixAutoUpdate = false; o.szene.add(x); return zahl;
    }
    /* Die Formen: 530 kB, einmal fuer alle Laeden, geladen nach dem Start */
    function bereit() {
      if (daten) return Promise.resolve(daten); if (lade) return lade;
      const E = o.entpacker && o.entpacker();
      if (!E || !o.datei) return lade = Promise.resolve(null);
      if (o.leer) o.leer();
      return lade = Promise.all([E.ready, o.datei()]).then(([, b]) => { daten = lies(b, E); for (const L of offen.values()) fuelle(L); return daten; }).catch((e) => { lade = null; if (o.meldung) o.meldung(e); return null; });
    }
    const zu = (i) => je.get(i) || [];
    /** Welcher Laden liegt an dieser Hausseite hinter dem Bereich l..u? */
    function an(i, seite, l, u) { let best = null, w = .35; for (const L of zu(i)) { if (L.seite !== seite) continue; const d = Math.min(u, L.u) - Math.max(l, L.l); if (d > w) { w = d; best = L; } } return best; }
    /** Laeden, die hinter einer anderen Wand des Hauses liegen: Abstand der Seitenwand zur Hauswand und gemeinsame Strecke */
    function nebenan(i, seite, l, u) {
      const a = seite[0], t = a === 'x' ? 'z' : 'x', n = seite[1] === '1' ? 1 : -1, r = [];
      for (const L of zu(i)) { if (L.seite === seite) continue; const d = Math.min(u, L.vol[t + '1']) - Math.max(l, L.vol[t + '0']); if (d < .25) continue; r.push({ L, l: Math.max(l, L.vol[t + '0']), u: Math.min(u, L.vol[t + '1']), luecke: (o.haeuser[i].koll[seite] - L.vol[a + (n > 0 ? '1' : '0')]) * n }); }
      return r.sort((x, y) => x.luecke - y.luecke);
    }
    /* ---------- Bauen ---------- */
    const stoff = (L) => { const m = new T.MeshLambertMaterial({ side: T.DoubleSide }); m.name = 'Ladenraum'; if (o.raumStoff) o.raumStoff(m, L.q.laden, L.m.seed); return m; };
    function netz(ort, farbe, index, mat, name) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(ort.slice(), 3)); g.setAttribute('aOrt', new T.BufferAttribute(ort, 3)); g.setAttribute('aFarbe', new T.BufferAttribute(farbe, 4)); g.setIndex(new T.BufferAttribute(index, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
      const m = new T.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
    }
    /* Huelle: fuenf Flaechen und der Rahmen der Front von innen */
    function huelle(L, D) {
      const P = [], F = [], I = [], m = L.m, sx = RB / (m.g1 - m.g0), lx = (l) => (l - m.g0) * sx;
      const viereck = (E, f, w) => { const s = P.length / 3; for (const e of E) { P.push(...e); F.push(f[0], f[1], f[2], w); } I.push(s, s + 1, s + 2, s, s + 2, s + 3); };
      const z1 = -RT, H = (D && D.huelle) || [0, 1, 2, 3, 4].map(() => [.5, .46, .4]);
      viereck([[0, 0, z1], [RB, 0, z1], [RB, RH, z1], [0, RH, z1]], H[0], 1); viereck([[0, 0, 0], [0, 0, z1], [0, RH, z1], [0, RH, 0]], H[1], 1); viereck([[RB, 0, z1], [RB, 0, 0], [RB, RH, 0], [RB, RH, z1]], H[2], 1);
      viereck([[0, .012, 0], [RB, .012, 0], [RB, .012, z1], [0, .012, z1]], H[3], 1); viereck([[0, RH, 0], [0, RH, z1], [RB, RH, z1], [RB, RH, 0]], H[4], 1);
      const f = o.rahmen ? o.rahmen(L.q.laden) : [.2, .16, .13];
      const kasten = (l0, l1, y0, y1, d0, d1) => { const x0 = lx(l0), x1 = lx(l1), a = -d0, b = -d1, h = [f[0] * 1.15, f[1] * 1.15, f[2] * 1.15], u = [f[0] * .6, f[1] * .6, f[2] * .6];
        viereck([[x1, y0, b], [x0, y0, b], [x0, y1, b], [x1, y1, b]], f, -1); viereck([[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]].reverse(), f, -1); viereck([[x1, y0, a], [x1, y0, b], [x1, y1, b], [x1, y1, a]], f, -1); viereck([[x0, y1, a], [x1, y1, a], [x1, y1, b], [x0, y1, b]], h, -1); viereck([[x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, b]].reverse(), u, -1); };
      for (const [c0, c1, y0] of m.felder) { kasten(c0, c1, 0, y0, .0, .16); for (const c of [c0, c1]) kasten(Math.max(m.g0, c - .03), Math.min(m.g1, c + .03), y0, m.yG, .0, .07); kasten(c0, c1, m.k, m.k + .055, .0, .07); }
      kasten(m.t0, m.t1, m.k, m.k + .07, .0, .08); kasten(m.g0, m.g1, m.yG - .02, RH, .0, .14);
      return netz(new Float32Array(P), new Float32Array(F), new Uint16Array(I), L.mat, 'Ladenraum');
    }
    /* Scheiben: dasselbe Glas wie im Rest der Stadt, hier aber wirklich durchsichtig */
    function glas(L) {
      const m = L.m, l = L.scheiben = [], sx = RB / (m.g1 - m.g0); m.felder.forEach((f, j) => l.push({ k: 'f' + j, f })); l.push({ k: 't', f: m.tuer }); m.ober.forEach((f, j) => l.push({ k: 'o' + j, f }));
      const P = [], N = [], A = { aIrLokal: [], aIrMass: [], aIrRaum: [], aIrLicht: [] }, I = [];
      l.forEach((s, j) => { const [l0, l1, y0, y1] = s.f, b = j * 4; for (const [x, y] of [[l0, y0], [l1, y0], [l1, y1], [l0, y1]]) { P.push((x - m.g0) * sx, y, .004); N.push(0, 0, 1); A.aIrLokal.push(x - l0, y - y0); A.aIrMass.push(l1 - l0, y1 - y0, 6, m.seed); A.aIrRaum.push(0, 3, 2, 3); A.aIrLicht.push(1, .95, .88); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); for (const k in A) g.setAttribute(k, new T.Float32BufferAttribute(A[k], k === 'aIrLokal' ? 2 : k === 'aIrLicht' ? 3 : 4)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox();
      const x = new T.Mesh(g, o.glas()); x.name = 'Ladenscheiben'; x.matrixAutoUpdate = false; x.renderOrder = 2; return x;
    }
    const welt = (L, x, y, z) => { const m = L.m, v = new T.Vector3(); v[L.t] = L.mid + L.rt * (m.g0 + x / RB * (m.g1 - m.g0)); v[L.a] = L.rand + L.n * .03 + L.n * z / RT * L.tief; v.y = L.y + y; return v; };
    /* Was der Bruch umgeworfen hat: kippt um seine Unterkante, je naeher am Loch, desto eher */
    function kippe(L, nr) {
      const s = L.D.saetze[nr]; if (s.fest || s.y0 > .5) return null; let k = 0; const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2, sx = (L.m.g1 - L.m.g0) / RB;
      for (const w of L.wucht) k = Math.max(k, w.r / (.6 + Math.hypot((cx - w.x) * sx, cz - w.z)));
      const z = zufall(nr + L.nr * 7); if (k < .55 + z * .9) return null; const hoch = s.y1 - s.y0; if (hoch < .35) return null;
      const vz = zufall(nr + 3) > .5 ? 1 : -1, quer = zufall(nr + 5) > .45; return { w: Math.min(1.45, .5 + k * .9) * vz, quer, px: quer ? cx : (vz > 0 ? s.x0 : s.x1), pz: quer ? (vz > 0 ? s.z1 : s.z0) : cz, y: s.y0 };
    }
    function stelle(L) {
      const D = L.D, g = L.moebelNetz.geometry, P = g.attributes.position, sx = (L.m.g1 - L.m.g0) / RB, K = D.saetze.map((s, nr) => kippe(L, nr)), A = P.array, O = D.ort; let anders = false;
      /* Steht alles noch genauso wie beim letzten Mal, gibt es nichts zu rechnen */
      const bild = K.map((k) => k ? k.w.toFixed(3) + k.quer : '').join(); if (bild === (L.kippbild || K.map(() => '').join())) { L.gekippt = K; return; } L.kippbild = bild;
      for (let i = 0, j = 0; i < D.satz.length; i++, j += 3) {
        const k = K[D.satz[i]], x = O[j], y = O[j + 1], z = O[j + 2]; if (!k) { A[j] = x; A[j + 1] = y; A[j + 2] = z; continue; } anders = true;
        const c = Math.cos(k.w), s = Math.sin(k.w), h = y - k.y; if (k.quer) { const d = z - k.pz; P.setXYZ(i, x, k.y + h * c - d * s + .01, k.pz + d * c + h * s); } else { const d = (x - k.px) * sx; P.setXYZ(i, k.px + (d * c - h * s) / sx, k.y + h * c + d * s + .01, z); }
      }
      P.needsUpdate = true; if (anders) { g.computeVertexNormals(); g.computeBoundingSphere(); } L.gekippt = K;
    }
    /* Ausgeschaltete Saetze fallen aus der Dreiecksliste */
    function liste(L) { const D = L.D, I = D.index, neu = new Uint32Array(I.length); let n = 0; for (let i = 0; i < I.length; i += 3) { if (L.weg.has(D.satz[I[i]])) continue; neu[n] = I[i]; neu[n + 1] = I[i + 1]; neu[n + 2] = I[i + 2]; n += 3; } const g = L.moebelNetz.geometry; g.index.array.set(neu); g.index.needsUpdate = true; g.setDrawRange(0, n); }
    function fuelle(L) {
      if (L.D || !daten) return; const D = L.D = daten[L.q.laden]; if (!D) return;
      for (const nr of L.defekt) if (nr >= NR) L.weg.add(nr % 1000);
      const f = D.farbe; L.moebelNetz = netz(D.ort, f, D.index.slice(), L.mat, 'Ladenmoebel'); L.moebelNetz.matrix.copy(L.netz.matrix); L.gruppe.add(L.moebelNetz); L.moebelNetz.updateMatrixWorld(true);
      D.saetze.forEach((s, nr) => {
        const p = welt(L, (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2), A = welt(L, s.x0, s.y0, s.z0), B = welt(L, s.x1, s.y1, s.z1), r = new T.Vector3(Math.abs(A.x - B.x), B.y - A.y, Math.abs(A.z - B.z)), k = { x0: Math.min(A.x, B.x), x1: Math.max(A.x, B.x), z0: Math.min(A.z, B.z), z1: Math.max(A.z, B.z), y0: A.y, h: B.y };
        if (s.fest) { if (s.y0 < .4 && s.y1 > .6 && r.y > .5) L.koerper.push(k); return; }
        let i = D.satz.indexOf(nr); const c = i < 0 ? 0x888888 : new T.Color(f[i * 4], f[i * 4 + 1], f[i * 4 + 2]).getHex();
        L.moebel.push({ position: p, scale: r, material: o.moebelStoff ? o.moebelStoff(c) : null, userData: { satz: NR + L.nr * 1000 + nr, kasten35: k }, get visible() { return !L.weg.has(nr); }, set visible(v) { if (v === !L.weg.has(nr)) return; if (v) L.weg.delete(nr); else L.weg.add(nr); liste(L); } });
      });
      /* Auch die Huelle kennt jetzt ihre Farben */
      stelle(L); liste(L); if (o.koerper && L.koerper.length) o.koerper(L);
    }
    /** Oeffnet einen Laden (nur beim ersten Mal). Gibt ihn zurueck. */
    function oeffnen(L) {
      if (offen.has(L.nr)) return L; offen.set(L.nr, L); bereit();
      Object.assign(L, { gruppe: new T.Group(), mat: stoff(L), moebel: [], koerper: [], zacken: {}, kippbild: '', energie: {}, weg: new Set(), defekt: L.defekt || [], wucht: [], kaputt: new Set(), D: null, zeit: L.zeit || Date.now(), ort: welt(L, RB / 2, 1.4, -1), stufe: 0 }); L.gruppe.name = 'Laden313';
      const { a, t, n, m } = L;
      /* Bildscheibe: eine hauchduenne Schicht 3,5 cm vor der Wand */
      const b = { [t + '0']: L.l - .01, [t + '1']: L.u + .01, y0: L.y + .09, y1: L.y + m.yG + .01 }, s0 = L.q[a] + n * .031, s1 = L.q[a] + n * .0352; b[a + '0'] = Math.min(s0, s1); b[a + '1'] = Math.max(s0, s1); o.scheibeWeg(b, L);
      /* Fassade und alles, was im Raum steht, in der offenen Halle auch Saeulen und Kern */
      const r = { [t + '0']: L.l, [t + '1']: L.u, y0: L.y + .04, y1: L.y + RH }, v = L.rand + n * .028, h = L.rand - n * (L.tief - .02); r[a + '0'] = Math.min(v, h); r[a + '1'] = Math.max(v, h); o.raumFrei(r, L);
      const g = { [t + '0']: L.l + .04, [t + '1']: L.u - .04, y0: -1.1, y1: L.y + RH - .04 }, k0 = L.rand - n * WAND, k1 = L.rand - n * (L.tief - .12); g[a + '0'] = Math.min(k0, k1); g[a + '1'] = Math.max(k0, k1); o.begehbar(L, [g]);
      L.netz = huelle(L, daten && daten[L.q.laden]); const sx = (m.g1 - m.g0) / RB, X = new T.Vector3(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(); X[t] = L.rt * sx; Z[a] = n * L.tief / RT; M.makeBasis(X, Y, Z); M.setPosition(welt(L, 0, 0, 0)); L.netz.matrix.copy(M); L.glas = glas(L); L.glas.matrix.copy(M);
      L.gruppe.add(L.netz, L.glas); o.szene.add(L.gruppe); L.gruppe.updateMatrixWorld(true); fuelle(L); return L;
    }
    const lokal = (L, q) => ({ x: ((q[L.t] - L.mid) * L.rt - L.m.g0) / (L.m.g1 - L.m.g0) * RB, y: q.y - L.y, z: (q[L.a] - L.rand) * L.n * RT / L.tief });
    function wucht(L, q, r) { const p = lokal(L, q); if (L.wucht.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < .6 && w.r >= r)) return; L.wucht.push({ x: p.x, z: p.z, r }); if (L.D) stelle(L); }
    /** Bruch in der Front: b wie in dynamik224 (mit Form), stufe 1 bis 4 */
    function loch(L, b, stufe) {
      oeffnen(L); const { a, t, n } = L, tief = (d0, d1) => { const x = L.rand + n * d0, y = L.rand - n * d1; return { [a + '0']: Math.min(x, y), [a + '1']: Math.max(x, y) }; };
      o.schneide(L.netz, { ...b, ...tief(.3, .22), y0: L.y + .05 }); o.schneide(L.glas, { ...b, ...tief(.3, .1) });
      for (const s of L.scheiben) { const x = L.mid + L.rt * (s.f[0] + s.f[1]) / 2, y = L.y + (s.f[2] + s.f[3]) / 2; if (x > b[t + '0'] && x < b[t + '1'] && y < b.y1) { L.kaputt.add(s.k); if (L.zacken[s.k]) { L.gruppe.remove(L.zacken[s.k]); L.zacken[s.k].geometry.dispose(); delete L.zacken[s.k]; } } }
      /* Ab Stufe 3 haengt auch die Decke vorn herunter */
      if (stufe >= 3) o.schneide(L.netz, { [t + '0']: Math.max(L.l + .3, b[t + '0'] + .3), [t + '1']: Math.min(L.u - .3, b[t + '1'] - .3), ...tief(.3, stufe > 3 ? 3.1 : 1.7), y0: L.y + RH - .3, y1: L.y + RH + .4, form: { t, mitte: (b[t + '0'] + b[t + '1']) / 2, y: L.y + RH, w: (b[t + '1'] - b[t + '0']) * .62, h: 2.4 } });
      const q = new T.Vector3(); q[t] = (Math.max(L.l, b[t + '0']) + Math.min(L.u, b[t + '1'])) / 2; q[a] = L.rand; q.y = 1; wucht(L, q, [0, .9, 1.7, 2.6, 3.6][stufe] || 1); L.stufe = Math.max(L.stufe, stufe); return L;
    }
    /** Haeuser auf Saeulen haben im Erdgeschoss keine Bruchstellen. Dort bricht nur die Front des Ladens, bis Stufe 3. */
    function front(i, q, weit) { for (const L of zu(i)) if (L.boden && Math.abs(q[L.a] - L.q[L.a]) < weit && q[L.t] > L.l - .5 && q[L.t] < L.u + .5 && q.y < L.y + L.m.H + .3) return L; return null; }
    function bruch(L, q, k, alt) {
      const vor = L.bruch, stufe = alt ? alt[1] : Math.min(3, (vor ? vor.stufe : 0) + Math.max(1, k)); if (vor && vor.stufe >= stufe) return null;
      const { a, t, n } = L, r = Math.min([0, 1.3, 2.1, 3][stufe], (L.u - L.l) / 2 + .1), mid = vor ? vor.mid : Math.max(L.l - .1 + r, Math.min(L.u + .1 - r, alt ? alt[0] : q[t])), l = Math.max(L.l - .1, mid - r), u = Math.min(L.u + .1, mid + r), y1 = L.y + [0, 2.9, 3.35, L.m.H + .12][stufe];
      const b = { [t + '0']: l, [t + '1']: u, y0: -1.1, y1 }, v = L.rand + n * 1.4, h = L.rand - n * .5; b[a + '0'] = Math.min(v, h); b[a + '1'] = Math.max(v, h); b.form = { t, mitte: (l + u) / 2, y: y1 * .29, w: (u - l) * .55, h: y1 * .83 };
      L.bruch = { mid, stufe }; loch(L, b, stufe); const g = { ...b, [t + '0']: l + .12, [t + '1']: u - .12, y1: y1 - .35 }; delete g.form; o.begehbar(L, [g]); return { L, b, l, u, stufe, mid };
    }
    /** Loch in einer Wand neben dem Laden: seine Seitenwand faellt mit */
    function seite(L, seite, b, stufe) {
      oeffnen(L); const a = seite[0], n = seite[1] === '1' ? 1 : -1, w = L.vol[a + (n > 0 ? '1' : '0')], s = { ...b, y0: Math.max(b.y0, L.y + .05), y1: Math.min(b.y1, L.y + RH - .06) }; s[a + (n > 0 ? '1' : '0')] = w + n * .3; s[a + (n > 0 ? '0' : '1')] = w - n * .3;
      o.schneide(L.netz, s); const g = { ...s, y0: -1.1 }; delete g.form; g[a + (n > 0 ? '1' : '0')] = w + n * 9; g[a + (n > 0 ? '0' : '1')] = w - n * .1; o.begehbar(L, [g], true);
      const t = a === 'x' ? 'z' : 'x', q = new T.Vector3(); q[a] = w; q[t] = (b[t + '0'] + b[t + '1']) / 2; q.y = 1; wucht(L, q, [0, .7, 1.4, 2.2, 3][stufe] || 1); return L;
    }
    /** Trifft q ein Schaufenster? Dann zerspringt genau dieses Feld. Liefert { L, s, t0, t1, y0, y1 } oder null. */
    function trifft(i, seite, q) {
      for (const L of zu(i)) { if (L.seite !== seite || q[L.t] < L.l || q[L.t] > L.u) continue; const l = (q[L.t] - L.mid) * L.rt, y = q.y - L.y, m = L.m, alle = [...m.felder.map((f, j) => ['f' + j, f]), ['t', m.tuer], ...m.ober.map((f, j) => ['o' + j, f])]; if (y < .1 || y > m.yG) continue;
        for (const [k, f] of alle) if (l > f[0] - .04 && l < f[1] + .04 && y > f[2] - .04 && y < f[3] + .04) { const p = [L.mid + L.rt * f[0], L.mid + L.rt * f[1]].sort((x, z) => x - z); return { L, k, heil: !(L.kaputt && L.kaputt.has(k)), t0: p[0], t1: p[1], y0: L.y + f[2], y1: L.y + f[3], tuer: k === 't', feld: k[0] === 'f' }; } return { L, k: null }; }
      return null;
    }
    /** Alle heilen Felder an einer Hausseite, fuer Druckwellen */
    function felder(i, seite) { const r = []; for (const L of zu(i)) if (L.seite === seite) { const m = L.m; [...m.felder.map((f, j) => ['f' + j, f]), ['t', m.tuer]].forEach(([k, f]) => { if (L.kaputt && L.kaputt.has(k)) return; const p = [L.mid + L.rt * f[0], L.mid + L.rt * f[1]].sort((x, z) => x - z); r.push({ t0: p[0], t1: p[1], y0: L.y + f[2], y1: L.y + f[3], laden: L }); }); } return r; }
    function scheibe(L, k) {
      oeffnen(L); if (L.kaputt.has(k)) return false; const j = L.scheiben.findIndex((s) => s.k === k); if (j < 0) return false; L.kaputt.add(k); const s = L.scheiben[j], p = [L.mid + L.rt * s.f[0], L.mid + L.rt * s.f[1]].sort((x, y) => x - y), { a, t, n } = L, b = { [t + '0']: p[0] - .005, [t + '1']: p[1] + .005, y0: L.y + s.f[2] - .005, y1: L.y + s.f[3] + .005 }; b[a + '0'] = L.rand + n * .03 - .03; b[a + '1'] = L.rand + n * .03 + .03;
      o.schneide(L.glas, b);
      /* Durch ein grosses Feld und die Tuer passt eine Figur */
      if (k[0] !== 'o') { const g = { [t + '0']: p[0] + .02, [t + '1']: p[1] - .02, y0: k === 't' ? -1.1 : L.y + .42, y1: L.y + s.f[3] }, x = L.rand + n * .4, y = L.rand - n * (WAND + .05); g[a + '0'] = Math.min(x, y); g[a + '1'] = Math.max(x, y); o.begehbar(L, [g]); }
      return true;
    }
    function schliessen(i) { for (const L of zu(i)) if (offen.has(L.nr)) { offen.delete(L.nr); o.szene.remove(L.gruppe); L.gruppe.traverse((m) => m.geometry && m.geometry.dispose()); L.mat.dispose(); L.moebel = []; L.koerper = []; L.zu = true; } }
    /** Wiederaufbau: Der Laden ist wieder zu und heil, beim naechsten Bruch faengt alles von vorn an */
    function heile(i) { schliessen(i); for (const L of zu(i)) { for (const k of ['gruppe', 'netz', 'glas', 'moebelNetz', 'D', 'bruch', 'zacken', 'energie', 'weg', 'kaputt', 'wucht', 'holz', 'gekippt']) L[k] = undefined; L.defekt = []; L.zeit = 0; L.stufe = 0; L.zu = false; } }
    /* ---------- Spielstand ---------- */
    const ALT = 1200000;   // 20 Minuten: Danach ist waehrend der Pause repariert worden
    const sichern = () => [...offen.values()].map((L) => [L.nr, [...L.kaputt], L.defekt.slice(0, 120), L.zeit, L.bruch ? [L.bruch.mid, L.bruch.stufe] : 0]);
    function laden(l, jetzt) {
      if (!Array.isArray(l)) return; for (const e of l.slice(0, 40)) {
        if (!Array.isArray(e) || !Number.isInteger(e[0]) || !Array.isArray(e[1]) || !Array.isArray(e[2]) || !Number.isFinite(e[3]) || (jetzt || Date.now()) - e[3] > ALT) continue; let L = null; for (const z of je.values()) for (const x of z) if (x.nr === e[0]) L = x; if (!L || o.zerstoert && o.zerstoert(L.i)) continue;
        const defekt = e[2].filter((x) => Number.isInteger(x) && Math.floor((x - NR) / 1000) === L.nr); if (!offen.has(L.nr)) { L.defekt = defekt; L.zeit = e[3]; oeffnen(L); } else { L.defekt.push(...defekt.filter((x) => !L.defekt.includes(x))); for (const x of L.defekt) L.weg.add(x % 1000); if (L.D) liste(L); }
        if (Array.isArray(e[4]) && Number.isFinite(e[4][0]) && [1, 2, 3].includes(e[4][1]) && L.boden && o.bruch) o.bruch(L, e[4]);
        for (const k of e[1]) if (typeof k === 'string') scheibe(L, k);
      }
    }
    const kastenZahl = kaesten();
    return { kastenZahl, zu, an, nebenan, oeffnen, loch, front, bruch, seite, trifft, scheibe, schliessen, heile, offen, felder, sichern, laden, bereit, welt, get daten() { return daten; } };
  };
  fabrik.lies = lies; root.CITY_LADEN313 = fabrik;
  if (typeof module !== 'undefined' && module.exports) module.exports = fabrik;
})(typeof window !== 'undefined' ? window : globalThis);
