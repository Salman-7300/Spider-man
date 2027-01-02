/* ======================= Feuerwehr, Rettung und Abschleppdienst 3.13 =======================
   Bis 3.12 standen die Helfer um den Ort herum: Zwei Sanitaeter knieten sechs Sekunden, dann stand
   der Verletzte auf. Am Haus wartete die Feuerwehr nur, und Unfallwagen verschwanden, sobald
   niemand hinsah. Jetzt sieht man die Arbeit:

     Rettung     versorgen, Trage aus dem Wagen holen, umlagern, schieben, einladen, Tueren zu,
                 mit Sirene weg
     Feuerwehr   vier Leute: zwei am Schlauch, einer sichert mit Kegeln ab, einer am Wagen.
                 Am Haus loeschen zwei die Flammen, zwei graben im Schutt
     Abschlepper eigener Wagen: setzt zurueck, kippt die Pritsche, zieht das Wrack mit der
                 Winde hinauf und faehrt es weg

   Anfahrt, Halteplatz und Rueckfahrt fuehrt weiter RESP in game.js.
   window.CITY_EINSATZ313(THREE, o) -> { takt, wagenBauen, rtw, holen, vorOrt, ems, person, ... }
   Pruefungen: tools/test-einsatz313.cjs */
(function (root) {
  'use strict';
  const klemm = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, gl = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  /* ---- Rechnung der Pritsche: k 0 liegt auf, 1 ist ganz heraus und beruehrt den Boden ---- */
  const PR = { dreh: [.80, -3.55], deck: .18, hinten: -.60, vorn: 5.27, weg: 2.70, kipp: .276 };
  PR.stand = (k) => { const s = PR.weg * gl(0, .55, k), a = PR.kipp * gl(.45, 1, k), c = Math.cos(a), n = Math.sin(a), z = PR.hinten - s; return { s, a, fuss: PR.dreh[1] - PR.deck * n + z * c, fussY: PR.dreh[0] + PR.deck * c + z * n }; };
  /* Hoehe der Fahrbahn unter einem Rad: Boden, dann Rampe */
  PR.hoehe = (z, S) => z <= S.fuss ? 0 : Math.max(0, S.fussY + (z - S.fuss) * Math.tan(S.a));
  /* ---- Weg des Abschleppers neben dem Wrack vorbei. s laengs, q quer; w: { s, q, halb } ---- */
  /* erste: Heck des ersten Wagens, der auf der Spur davor wartet; auch an dem geht es vorbei */
  function plan(s0, q0, w, seite, L = 4.2, erste) {
    const ziel = w.s + w.halb + .55 - PR.stand(1).fuss, eng = Math.abs(w.q - q0) < 2.35 || erste !== undefined, Q = eng ? (erste !== undefined ? q0 : w.q) + seite * 2.95 : q0, a1 = Math.min(w.s - w.halb, erste === undefined ? 1e9 : erste) - L - .4, a0 = Math.min(a1 - 1, Math.max(s0, a1 - 9)), b0 = w.s + w.halb + L + .5, b1 = b0 + 9.5;
    if (s0 >= ziel - .5) { const q = (s) => mix(w.q, q0, gl(ziel, Math.max(ziel + 2, s0), s)); return { ziel, ende: s0, vor: false, q, rueck: q }; }
    if (s0 > a1 + 1.5) return null;      // steht schon daneben oder zu dicht dahinter
    return { ziel, ende: Math.max(b1 + .6, ziel + 2.5), vor: true, rueck: () => w.q, q: (s) => s < a1 + .01 ? mix(q0, Q, gl(a0, a1, s)) : mix(Q, w.q, gl(b0, b1, s)) };
  }
  const fabrik = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), HOCH = V(0, 1, 0), E = { zaehler: { abgeschleppt: 0, gefahren: 0, eingeladen: 0, gegraben: 0, kegel: 0, abgebrochen: 0 }, auftraege: [] };
    /* ---- Kleinteile zu einem Netz mit Eckfarben ---- */
    function sammel() {
      const P = [], N = [], C = [], F = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), p = V(), n = V();
      const Z = { dazu(g, f, x, y, z, rx, ry, rz) { F.setHex(f); Q.setFromEuler(EU.set(rx || 0, ry || 0, rz || 0)); M.compose(V(x, y, z), Q, V(1, 1, 1)); const G = g.index ? g.toNonIndexed() : g, a = G.attributes.position, b = G.attributes.normal; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(M); n.fromBufferAttribute(b, i).applyQuaternion(Q); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(F.r, F.g, F.b); } return Z; },
        kasten: (w, h, d, x, y, z, f, rx, ry, rz) => Z.dazu(new T.BoxGeometry(w, h, d), f, x, y, z, rx, ry, rz), zyl: (r0, r1, h, x, y, z, f, rx, rz, s) => Z.dazu(new T.CylinderGeometry(r0, r1, h, s || 14), f, x, y, z, rx, 0, rz),
        netz(name, mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); const m = new T.Mesh(g, mat || o.optik(() => new T.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: 0x333333 }))); m.name = name; m.castShadow = m.receiveShadow = true; return m; } };
      return Z;
    }
    const leuchte = (f) => new T.MeshBasicMaterial({ color: f });
    function schrift(b, h, mal) { const c = document.createElement('canvas'); c.width = b; c.height = h; mal(c.getContext('2d'), b, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
    const welt = (m, x, z, y) => { const r = m.rotation.y, c = Math.cos(r), s = Math.sin(r); return V(m.position.x + x * c + z * s, (m.position.y || 0) + (y || 0), m.position.z - x * s + z * c); };
    const lokal = (m, q) => { const r = m.rotation.y, c = Math.cos(r), s = Math.sin(r), x = q.x - m.position.x, z = q.z - m.position.z; return { x: x * c - z * s, z: x * s + z * c }; };

    /* ================= Der Abschleppwagen ================= */
    /* Fahrgestell und Kabine vom Laster, der Koffer faellt weg */
    function ohneKoffer(g) { const P = g.attributes.position, ix = g.index && g.index.array, n = ix ? ix.length : P.count, neu = []; for (let i = 0; i < n; i += 3) { const d = [0, 1, 2].map((j) => ix ? ix[i + j] : i + j); if (!(d.every((k) => P.getZ(k) < 2.0 && P.getY(k) > .48) && d.some((k) => P.getY(k) > .78))) neu.push(...d); } const h = new T.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(neu); h.boundingSphere = g.boundingSphere; return h; }
    const form = {}; let aufschrift = null;
    E.wagenBauen = function () {
      const m = o.lkw(); if (!m) return null; const ORANGE = 0xd9691a, DUNKEL = 0x1c2126, GRAU = 0x7d858c, HELL = 0xb9c0c4;
      for (const k of m.children.slice()) { if (k.name === 'Aufdruck' || k.name === 'FleetSign') { k.visible = false; continue; } if (k.name === 'Trim') { const key = k.name; if (!form[key] || form[key].aus !== k.geometry) form[key] = { aus: k.geometry, neu: ohneKoffer(k.geometry) }; k.geometry = form[key].neu; } }
      if (!aufschrift) aufschrift = o.optik(() => new T.MeshLambertMaterial({ map: schrift(1024, 128, (g, b, h) => { g.fillStyle = '#d9691a'; g.fillRect(0, 0, b, h); g.fillStyle = '#14181c'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 30 + 6, h); g.lineTo(i * 30 + 40, 0); g.lineTo(i * 30 + 54, 0); g.lineTo(i * 30 + 20, h); g.fill(); } g.fillStyle = '#fff7e8'; g.font = '900 74px Arial'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('ABSCHLEPPDIENST', 312, h * .54); }) }));
      if (!form.fest) {
        const Z = sammel(); for (const s of [-1, 1]) { Z.kasten(.16, .16, 5.9, s * .46, .72, -1.18, DUNKEL); Z.kasten(.30, .42, 1.15, s * .96, .55, .95, ORANGE); Z.kasten(.012, .34, 1.05, s * 1.115, .55, .95, HELL); Z.kasten(.02, .05, .22, s * 1.125, .60, .95, DUNKEL); Z.kasten(.30, .42, 1.0, s * .96, .55, -1.30, ORANGE); Z.kasten(.012, .34, .9, s * 1.115, .55, -1.30, HELL); Z.kasten(.02, .05, .22, s * 1.125, .60, -1.30, DUNKEL); for (const z of [-3.52, -2.06]) Z.kasten(.34, .42, .03, s * .99, .56, z, DUNKEL); Z.kasten(.34, .03, 1.5, s * .99, .955 - .05, -2.79, DUNKEL); }
        /* Schutzgitter hinter der Kabine, Blinkbalken, Heckbalken, Stuetzen */
        Z.kasten(2.16, .10, .10, 0, .92, 1.80, ORANGE); for (const s of [-1, 1]) Z.kasten(.09, 1.42, .09, s * 1.03, 1.60, 1.80, ORANGE); Z.kasten(2.16, .09, .09, 0, 2.32, 1.80, ORANGE); for (let i = 0; i < 9; i++) Z.kasten(.030, 1.36, .030, -.84 + i * .21, 1.62, 1.80, GRAU); for (const y of [1.3, 1.66, 2.0]) Z.kasten(2.0, .028, .028, 0, y, 1.80, GRAU);
        Z.kasten(2.12, .14, .12, 0, .50, -4.02, DUNKEL); for (const s of [-1, 1]) { Z.kasten(.10, .30, .12, s * .6, .62, -3.96, DUNKEL); Z.kasten(.36, .13, .03, s * .84, .50, -4.09, 0x5a0d0c); }
        Z.zyl(.055, .055, 2.0, .24, .78, -2.3, HELL, Math.PI / 2 - .03); Z.zyl(.055, .055, 2.0, -.24, .78, -2.3, HELL, Math.PI / 2 - .03); Z.kasten(.16, .26, .10, 1.16, .60, -2.95, 0xe7c21d); for (let i = 0; i < 4; i++) Z.zyl(.012, .009, .16, 1.20, .80, -3.00 + i * .035, 0x0c0e10, 0, 0, 6);
        form.fest = Z.netz('Abschleppaufbau'); const B = sammel(), h = PR.hinten, v = PR.vorn, l = v - h, mz = (h + v) / 2, y = PR.deck;
        /* Pritsche: Riffelblech in Streifen, Borde, Winde vorn, Auffahrlippe hinten */
        B.kasten(2.26, .07, l, 0, y - .035, mz, 0x4e555b); for (let i = 0; i < 26; i++) B.kasten(2.10, .014, .035, 0, y + .005, h + .12 + i * (l - .24) / 25, 0x6a7279); for (const s of [-1, 1]) { B.kasten(.07, .20, l, s * 1.13, y + .02, mz, ORANGE); B.kasten(.14, .10, l - .3, s * .46, y - .11, mz, DUNKEL); for (let i = 0; i < 7; i++) B.kasten(.075, .05, .16, s * 1.135, y + .12, h + .6 + i * .78, 0x23292e); B.kasten(.075, .07, .30, s * 1.135, y + .02, h + .25, 0xe7c21d); }
        B.kasten(2.24, .035, .36, 0, y - .075, h - .15, 0x3c4349, -.20); B.kasten(2.24, .62, .07, 0, y + .30, v - .02, ORANGE); B.kasten(1.9, .05, .09, 0, y + .62, v - .02, GRAU); B.zyl(.13, .13, .52, 0, y + .20, v - .42, GRAU, 0, Math.PI / 2, 18); for (const s of [-1, 1]) { B.zyl(.19, .19, .03, s * .27, y + .20, v - .42, DUNKEL, 0, Math.PI / 2, 18); B.kasten(.05, .22, .34, s * .33, y + .10, v - .42, DUNKEL); } for (let i = 0; i < 7; i++) B.zyl(.145, .145, .030, -.21 + i * .07, y + .20, v - .42, 0x9aa2a8, 0, Math.PI / 2, 14); B.kasten(.26, .22, .22, .52, y + .16, v - .42, 0x2d5a8c);
        form.bett = B.netz('Pritsche');
      }
      const fest = form.fest.clone(); m.add(fest); const dreh = new T.Group(), innen = new T.Group(); dreh.position.set(0, PR.dreh[0], PR.dreh[1]); dreh.add(innen); innen.add(form.bett.clone()); m.add(dreh);
      for (const s of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(3.3, .19), aufschrift); q.position.set(s * 1.168, PR.deck + .02, 2.25); q.rotation.y = s * Math.PI / 2; innen.add(q); }
      const bl = new T.Group(); for (const s of [-1, 1]) { const g = new T.Group(), q = new T.Mesh(new T.CylinderGeometry(.10, .13, .17, 14), leuchte(0xffa21a)); q.position.set(s * .72, 2.72, 2.78); g.add(q); const r = new T.Mesh(new T.BoxGeometry(.18, .10, .05), leuchte(0xffa21a)); r.position.set(s * .95, 2.40, 1.74); g.add(r); bl.add(g); } m.add(bl); const br = new T.Mesh(new T.BoxGeometry(1.7, .07, .24), new T.MeshLambertMaterial({ color: 0x1c2126 })); br.position.set(0, 2.61, 2.78); m.add(br);
      m.userData.blaulicht = bl; m.userData.pritsche = { dreh, innen, k: 0 }; m.userData.visualKind = 'abschlepper'; m.name = 'Abschleppwagen'; return m;
    };
    function pritsche(m, k) { const p = m.userData.pritsche, S = PR.stand(k); p.k = k; p.dreh.rotation.x = -S.a; p.innen.position.z = -S.s; return S; }

    /* ================= Der Rettungswagen bekommt Tueren und einen Innenraum ================= */
    const rtwForm = new Map(); let rtwInnen = null;
    E.rtw = function (m) {
      const sch = o.schneide; if (!sch || m.userData.tueren313) return m; const y0 = .57, y1 = 2.17, w = .87, z0 = -2.9, z1 = -2.36; m.updateMatrixWorld(true);
      const tuer = [-1, 1].map((s) => { const g = new T.Group(); g.position.set(s * w, 0, -2.46); return g; });
      for (const k of m.children.slice()) {
        if (!k.isMesh || k.isInstancedMesh || !k.geometry.attributes.position) continue; const alt = k.geometry; if (!rtwForm.has(alt)) { const teil = [-1, 1].map((s) => { const q = new T.Mesh(alt, k.material); q.matrixAutoUpdate = true; k.updateMatrix(); q.applyMatrix4(k.matrix); q.updateMatrixWorld(true); return sch(q, { x0: s < 0 ? -w : 0, x1: s < 0 ? 0 : w, y0, y1, z0, z1 }, true) ? q.geometry : null; }); const q = new T.Mesh(alt, k.material); q.applyMatrix4(k.matrix); q.updateMatrixWorld(true); const ganz = sch(q, { x0: -w, x1: w, y0, y1, z0, z1 }, false) ? q.geometry : null; rtwForm.set(alt, { teil, ganz }); }
        const F = rtwForm.get(alt); if (!F.ganz) continue; k.geometry = F.ganz; k.geometry.userData.schnitt = false; tuer.forEach((g, i) => { if (!F.teil[i]) return; const q = new T.Mesh(F.teil[i], k.material); q.name = 'Hecktuer'; q.applyMatrix4(k.matrix); q.position.x -= g.position.x; q.position.z -= g.position.z; q.castShadow = true; g.add(q); });
      }
      if (!rtwInnen) { const Z = sammel(), W = .96, L = 2.9, zm = -2.40 + L / 2; Z.kasten(W * 2, .05, L, 0, .58, zm, 0x5a6a72); for (const s of [-1, 1]) Z.kasten(.04, 1.62, L, s * W, 1.38, zm, 0xdfe6e4); Z.kasten(W * 2, .04, L, 0, 2.18, zm, 0xe9eeec); Z.kasten(W * 2, 1.62, .05, 0, 1.38, -2.40 + L, 0xcfd8d6); Z.kasten(.44, .44, 1.9, .70, .82, zm + .35, 0x2f6a78); Z.kasten(.42, .07, 1.9, .70, 1.07, zm + .35, 0x274f5c); Z.kasten(.34, .52, 2.2, -.76, 1.84, zm + .2, 0xf2f4f2); for (let i = 0; i < 3; i++) Z.kasten(.012, .42, .58, -.585, 1.84, zm - .5 + i * .70, 0xa9c4cc); Z.kasten(.30, .52, .55, -.78, .86, zm + .95, 0xf2f4f2); Z.kasten(.26, .24, .10, -.66, 1.34, zm + 1.0, 0x1c242a); Z.kasten(.20, .17, .012, -.66, 1.35, zm + .945, 0x3fd6a8); Z.zyl(.08, .08, .55, -.62, .88, zm + .48, 0x2f7fc0, 0, 0, 12); rtwInnen = Z.netz('Patientenraum'); const l = new T.Mesh(new T.BoxGeometry(.5, .02, 2.2), leuchte(0xf4fbff)); l.position.set(0, 2.155, zm); rtwInnen.add(l); rtwInnen.castShadow = false; }
      m.add(rtwInnen.clone()); for (const g of tuer) { const Z = sammel(); Z.kasten(w - .02, y1 - y0 - .02, .03, -Math.sign(g.position.x) * (w / 2), (y0 + y1) / 2, .055, 0xdfe6e4); g.add(Z.netz('Innenseite')); m.add(g); } m.userData.tueren313 = { l: tuer, k: 0 }; return m;
    };
    E.tueren = (m, k) => { const t = m.userData.tueren313; if (!t) return; t.k = k; const a = gl(0, 1, k) * 1.95; t.l[0].rotation.y = -a; t.l[1].rotation.y = a; };
    /* Trage: Gestell auf Rollen, Matratze, Kopfteil, Decke */
    let trageForm = null;
    function trageBauen() {
      if (!trageForm) trageForm = o.optik(() => { const g = new T.Group(), A = sammel(), B = sammel(), D = sammel(); for (const s of [-1, 1]) { A.kasten(.035, .035, 1.96, s * .27, .78, 0, 0xc4cace); A.kasten(.02, .14, .9, s * .30, .90, .1, 0xc4cace); } for (const z of [-.96, .96]) A.kasten(.56, .035, .035, 0, .78, z, 0xc4cace); A.kasten(.52, .09, 1.20, 0, .84, -.32, 0x2b3a44); A.kasten(.52, .09, .72, 0, .935, .60, 0x2b3a44, -.28); A.kasten(.36, .07, .24, 0, 1.02, .76, 0xeef2f2, -.28);
        for (const s of [-1, 1]) for (const z of [-.62, .62]) { B.kasten(.03, .74, .03, s * .25, .42, z, 0x9aa3a9, z * .18); B.zyl(.075, .075, .04, s * .25, .075, z * 1.11, 0x15181b, 0, Math.PI / 2, 12); } B.kasten(.50, .03, .03, 0, .34, .62, 0x9aa3a9); B.kasten(.50, .03, .03, 0, .34, -.62, 0x9aa3a9);
        const gD = new T.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); gD.scale(.27, .20, .66); D.dazu(gD, 0xe8a13a, 0, .88, -.30); D.kasten(.54, .03, 1.30, 0, .885, -.30, 0xe8a13a); for (const z of [-.62, .12]) D.kasten(.55, .215, .05, 0, .985, z, 0x24303a);
        const a = A.netz('Trage'), b = B.netz('Beine'), d = D.netz('Decke'); g.add(a, b, d); return g; });
      const g = trageForm.clone(); g.name = 'Trage'; g.userData = { beine: g.children[1], decke: g.children[2] }; g.userData.decke.visible = false; return g;
    }

    /* ================= Leute fuehren ================= */
    const HALT = { b: 0, h: [0, 0, .93, .04, 0, 0], s: [.06, 0, 0], k: [0, 0], kopf: [.08, 0], hl: [.06, .27, .84], hr: [.06, -.27, .84], fl: [.03, .11, .10, 0], fr: [-.03, -.11, .10, 0] }, H = (q) => Object.assign({}, HALT, q);
    const POSE = {
      knien: H({ h: [-.05, 0, .47, .42, 0, 0], s: [.40, 0, 0], kopf: [.36, 0], hl: [.52, .16, .30], hr: [.52, -.14, .30], fl: [.24, .13, .10, 0], fr: [-.42, -.11, .13, 1.15] }),
      schieben: H({ h: [.03, 0, .92, .10, 0, 0], s: [.10, 0, 0], hl: [.50, .26, 1.02], hr: [.50, -.26, 1.02] }),
      seit: H({ hr: [.16, -.34, 1.00], kopf: [.14, -.25] }), heben: H({ h: [-.10, 0, .74, .50, 0, 0], s: [.36, 0, 0], kopf: [.10, 0], hl: [.50, .22, .62], hr: [.50, -.22, .62], fl: [.12, .16, .10, 0], fr: [-.12, -.16, .10, 0] }),
      pult: H({ h: [.02, 0, .92, .08, 0, 0], kopf: [.22, .2], hl: [.34, .10, .98], hr: [.36, -.10, 1.00] }), tragen: H({ hl: [.34, .16, 1.0], hr: [.34, -.16, 1.0] }), halt: H({ hr: [.40, -.34, 1.52], hl: [.06, .27, .84] }), wink: H({ hr: [.30, -.52, 1.28], hl: [.08, .28, .86] }),
      schlauch: { b: 0, fest: true, h: [-.04, 0, .90, .10, 0, 0], s: [.08, .10, 0], k: [0, 0], kopf: [.06, 0], hl: [.46, .06, 1.10], hr: [.18, -.16, 1.00], fl: [.24, .14, .10, 0], fr: [-.26, -.16, .10, 0], hand: { l: ['faust', [1, -.2, 0], [0, 0, -1]], r: ['faust', [1, .3, 0], [0, 0, -1]] } } };
    /* Eine Figur zeigen: Bewegung, Boden, Haltung darueber */
    function bild(ein, p, anim, tempo, dt, pose, g) {
      const v = p.visual; if (!v || !v.root) return; if (ein.fern) { v.root.visible = false; return; } v.root.visible = true; if (v.gelegt && o.zurueck) o.zurueck(v);
      p.pos.y = o.boden(p.pos.x, p.pos.z, 2); v.root.position.set(p.pos.x, p.pos.y, p.pos.z); v.root.rotation.set(0, p.facing, 0); v.play(anim, { phase: p.phase, speed01: klemm(tempo / 5.2, 0, 1), speed: tempo, t: o.zeit() + p.phase }, dt);
      if (v.bodenAusgleich && !(pose && pose.h[2] < .88)) { v.bodenAusgleich(Math.min(1, dt * 12)); if (v.zehenAusgleich) v.zehenAusgleich(o.boden(p.pos.x, p.pos.z, p.pos.y), 1); }
      if (pose) { v.root.updateMatrixWorld(true); o.lege(v, pose, p.pos, p.facing, g === undefined ? 1 : g); }
    }
    const dreh = (p, zu, dt, k) => { p.facing += klemm(winkel(zu - p.facing), -1.6, 1.6) * Math.min(1, dt * (k || 7)); };
    /* Gehen bis an den Punkt; true, wenn er steht */
    function gehe(ein, p, ziel, v, dt, opt) {
      const q = opt && opt.gerade ? ziel : o.umweg(ein, p, ziel), d = Math.hypot(ziel.x - p.pos.x, ziel.z - p.pos.z), nah = opt && opt.nah || .28; if (d < nah) { if (opt && opt.blick !== undefined) dreh(p, opt.blick, dt); bild(ein, p, 'idle', 0, dt, opt && opt.pose, opt && opt.g); return true; }
      const dx = q.x - p.pos.x, dz = q.z - p.pos.z, l = Math.hypot(dx, dz) || 1, s = Math.min(v * dt, l); p.pos.x += dx / l * s; p.pos.z += dz / l * s; if (!(opt && opt.fest)) dreh(p, Math.atan2(dx, dz), dt, 9); bild(ein, p, v > 2.9 ? 'run' : 'walk', v, dt, opt && opt.pose, opt && opt.g); return false;
    }
    const steht = (ein, p, zu, dt, pose, g) => { if (zu) dreh(p, Math.atan2(zu.x - p.pos.x, zu.z - p.pos.z), dt); bild(ein, p, 'idle', 0, dt, pose, g); };

    /* ================= Abschleppen ================= */
    /** Ein Wrack soll weg. fertig(true) heisst: Es ist verladen und c gehoert wieder dem Verkehr. */
    E.holen = function (c, q) { if (!c || !c.mesh) return null; let J = E.auftraege.find((j) => j.c === c); if (J) return J; J = Object.assign({ c, zustand: 'ruf', t: 0, cd: .6, mal: 0 }, q || {}); E.auftraege.push(J); return J; };
    E.hat = (c) => E.auftraege.some((j) => j.c === c);
    function ende(J, gut) { const i = E.auftraege.indexOf(J); if (i >= 0) E.auftraege.splice(i, 1); if (!gut) E.zaehler.abgebrochen++; if (J.seil) { o.szene.remove(J.seil); J.seil = null; } if (J.fertig) J.fertig(gut); }
    /* Strassenrahmen des Abschleppers: s in seiner Fahrtrichtung, q nach rechts */
    function rahmen(car) { const h = car.axis === 'x' ? (car.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (car.dir > 0 ? 0 : Math.PI), u = V(Math.sin(h), 0, Math.cos(h)), r = V(Math.cos(h), 0, -Math.sin(h)), O = car.mesh.position.clone(); return { h, u, r, O, zu: (p) => ({ s: (p.x - O.x) * u.x + (p.z - O.z) * u.z, q: (p.x - O.x) * r.x + (p.z - O.z) * r.z }), ort: (s, q) => V(O.x + u.x * s + r.x * q, 0, O.z + u.z * s + r.z * q) }; }
    /* Frei ist die Bahn, wenn im Streifen, den der Abschlepper wirklich befaehrt, niemand steht oder gleich ankommt.
       Vorher zaehlte jeder Wagen in 22 m Umkreis, auch die Schlange hinter dem Unfall - und die faehrt nie weg. */
    const bahnFrei = E.bahnFrei = (R, W, von, autos) => !autos.some((a) => { const P = R.zu(a.ort), v = Math.abs(a.tempo || 0), weit = a.halb + (v > .5 ? Math.min(14, 3 + v * 1.6) : .4); for (let s = von; s <= W.ende; s += 1.2) if (P.s + weit > s - 2.4 && P.s - weit < s + 6.6 && Math.abs(P.q - W.q(s + 2)) < 2.25) return true; return false; });
    /* 3.14: Steht der Abschlepper mit Warnlicht da und will hinueber, laesst ihn die Nebenspur hinein:
       Wer noch davor ist, haelt an; wer schon auf gleicher Hoehe ist, faehrt weiter. So raeumt sich
       die Luecke auch in dichtem Verkehr nach einer Ampelphase, statt dass der Einsatz nach 75 s aufgibt.
       Ergebnis: Meter bis zur gedachten Haltelinie, null ohne Linie. */
    E.linie = function (ort, rx, rz, halb) {
      let r = null; for (const J of E.auftraege) { if (!J.da || !(J.zustand === 'frei' && J.t > 2.5 || J.zustand === 'vor')) continue; const R = J.R, W = J.W, l = rx * R.u.x + rz * R.u.z; if (Math.abs(l) < .8) continue; const P = R.zu(ort); let a = 1e9, b = -1e9; for (let s = J.s; s <= W.ende; s += 1.2) if (Math.abs(P.q - W.q(s + 2)) < 2.25) { if (s < a) a = s; if (s > b) b = s; } if (b < a) continue;
        const d = l > 0 ? a - 4.2 - halb - P.s : P.s - (b + 8.4 + halb); if (d > -1.2 && d < 26) r = r === null ? d : Math.min(r, d); }
      return r;
    };
    /** Laeuft statt ANKUNFT, VOR_ORT und ARBEIT, sobald der Wagen angekommen ist. false: abgebrochen */
    E.vorOrt = function (ein, dt) {
      const J = ein.abschlepp, car = ein.wagen; if (!J || !car || !J.c.mesh || E.auftraege.indexOf(J) < 0) return false; { const b = car.mesh.userData.blaulicht, an = o.zeit() * 3 % 2 < 1; if (b) { b.children[0].visible = an; b.children[1].visible = !an; } } const m = car.mesh, c = J.c; J.t += dt; car.sirene = false;
      const weiter = (z) => { J.zustand = z; J.t = 0; }, P = ein.leute[0], ton = (art, alle) => { if ((J.tonT = (J.tonT || 0) - dt) <= 0) { J.tonT = alle; o.ton(art, m.position); } };
      if (!J.da) {
        car.notfallHalt = car.s; if (car.tempoJetzt > .3 && J.wartA === undefined) { if (J.t > 6) car.tempoJetzt = 0; return true; } J.wartA = 1;
        const R = J.R = rahmen(car), w = R.zu(c.mesh.position), dw = winkel(c.mesh.rotation.y - R.h), L = c.typ ? c.typ.laenge : 4.4, B = c.typ && c.typ.breite || 1.9, halb = Math.abs(Math.cos(dw)) * L / 2 + Math.abs(Math.sin(dw)) * B / 2; 
        const mitte = o.mitte(car), qm = R.zu(mitte).q, seite = Math.abs(qm - w.q) > .3 ? Math.sign(qm - w.q) : -1, schlange = o.schlange(car, c).filter((s) => s < w.s), erste = schlange.length ? Math.min(...schlange) : undefined, heck = Math.min(w.s - halb, erste === undefined ? 1e9 : erste), W = J.W = plan(J.zur = -Math.max(0, w.s < 0 ? 0 : Math.min(8, 9.6 - (heck - 4.2))), 0, { s: w.s, q: w.q, halb }, seite, 4.2, w.s > 0 ? erste : undefined); if (!W) { ende(J, false); return false; }
        J.da = true; J.s = 0; J.v = 0; J.ry = R.h; o.loesen(car); car.wrack = { x: m.position.x, z: m.position.z, ry: R.h }; weiter(W.vor ? 'frei' : 'zurueck'); return true;
      }
      const R = J.R, W = J.W, fahr = (ziel, vmax) => {
        const d = ziel - J.s, vz = Math.sign(d) || 1, wunsch = vz * Math.min(vmax, Math.sqrt(2 * 1.6 * Math.abs(d)) + .05); J.v += klemm(wunsch - J.v, -3.2 * dt, 2.2 * dt); const alt = J.s; J.s += J.v * dt; if (Math.abs(ziel - J.s) < .05 || (ziel - J.s) * vz < 0) { J.s = ziel; J.v = 0; }
        const bahn = J.zustand === 'zurueck' ? W.rueck : W.q, q = bahn(J.s), q1 = bahn(J.s + .25), q0 = bahn(J.s - .25), p = R.ort(J.s, q); J.ry += winkel(R.h + Math.atan2(q1 - q0, .5) - J.ry) * Math.min(1, dt * 5); m.position.set(p.x, 0, p.z); m.rotation.set(0, J.ry, 0); Object.assign(car.wrack, { x: p.x, z: p.z, ry: J.ry }); o.raeder(m, (J.s - alt) / Math.max(dt, .001), dt); return J.s === ziel;
      };
      const z = J.zustand;
      /* Zu dicht aufgefahren: erst ein Stueck zurueck, sonst streift er beim Ausscheren */
      if (z === 'frei' && J.zur < -.2 && !J.zurueckGesetzt) { const p = R.ort(-6.5, 0); if (J.hinten === undefined) J.hinten = o.frei(p, 5, car, c, true); if (J.hinten) { ton('piep', .95); if (!fahr(J.zur, 1.7)) return true; } J.zurueckGesetzt = true; J.t = 0; return true; }
      if (z === 'frei') { if (J.t > .6 && bahnFrei(R, W, J.s, o.verkehr(car, c))) weiter('vor'); else if (J.t > 110) { ende(J, false); return false; } return true; }
      if (z === 'vor') { const s = J.s + 7.2; if (!o.frei(R.ort(s, W.q(s)), 3.2, car, c, true)) { J.v = 0; if ((J.stehT = (J.stehT || 0) + dt) > 70) { ende(J, false); return false; } return true; } if (fahr(W.ende, 4.4)) weiter('zurueck'); return true; }
      if (z === 'zurueck') { ton('piep', .95); if (J.t > .5 && fahr(W.ziel, 1.6)) { m.rotation.y = J.ry = R.h; J.S1 = PR.stand(1); weiter('raus'); } return true; }
      if (!P) { const a = welt(m, 1.75, 3.05), p = o.person(ein, a.x, a.z, 'fuehrung'); p.facing = m.rotation.y + Math.PI / 2; ein.leute.push(p); return true; }
      const GERADE = { gerade: true }, pult = welt(m, 1.62, -2.95), ecke = welt(m, 1.62, PR.stand(1).fuss - .45), haken = () => welt(m, .62, J.S1.fuss - .45), blickM = m.rotation.y - Math.PI / 2;
      if (z === 'raus') { if (gehe(ein, P, pult, 1.5, dt, { blick: blickM, gerade: true }) && J.t > .5) weiter('ab'); return true; }
      if (z === 'ab') { const k = klemm((J.t - .4) / 4.6, 0, 1); pritsche(m, k); ton('hydraulik', .42); dreh(P, blickM, dt); bild(ein, P, 'idle', 0, dt, POSE.pult, gl(0, .4, J.t)); if (k >= 1 && J.t > 5.2) weiter('haken'); return true; }
      if (z === 'haken') {
        const h = haken(), da = Math.hypot(h.x - P.pos.x, h.z - P.pos.z) < .3; seil(J, m, c, J.hk ? 1 : 0); if (!da && !J.hk) { if (!J.ecke1) J.ecke1 = gehe(ein, P, ecke, 1.5, dt, GERADE); else gehe(ein, P, h, 1.5, dt, GERADE); J.t = 0; return true; } J.hk = true; steht(ein, P, c.mesh.position, dt, POSE.knien, gl(0, .35, J.t) * (1 - gl(1.5, 1.9, J.t))); if (J.t > 1.95) { const q = lokal(m, c.mesh.position); J.von = { x: q.x, z: q.z, a: winkel(c.mesh.rotation.y - m.rotation.y) }; J.nachA = Math.abs(J.von.a) < Math.PI / 2 ? 0 : Math.PI; c.mesh.rotation.order = 'YXZ'; o.griff && o.griff(c); weiter('zug'); } return true;
      }
      if (z === 'zug') {
        const da = J.ecke2 ? gehe(ein, P, pult, 1.5, dt, { blick: blickM, gerade: true }) : (J.ecke2 = gehe(ein, P, ecke, 1.5, dt, GERADE), false); if (!da && J.t > .1 && J.zugT === undefined) { seil(J, m, c, 1); return true; } J.zugT = (J.zugT || 0) + dt; if (da) bild(ein, P, 'idle', 0, dt, POSE.pult, gl(0, .4, J.zugT));
        const S = J.S1, u = gl(0, 1, klemm(J.zugT / 7.5, 0, 1)) * .35 + klemm(J.zugT / 7.5, 0, 1) * .65, zl = PR.dreh[1] - PR.deck * Math.sin(S.a) + (2.45 - S.s) * Math.cos(S.a), zz = mix(J.von.z, zl, u), x = J.von.x * (1 - gl(0, .40, u)), a = J.von.a + winkel(J.nachA - J.von.a) * gl(.02, .42, u); lade(J, m, c, x, zz, a, S); seil(J, m, c, 1); ton('winde', .30); if (Math.random() < dt * 5 && zz - 1.6 < S.fuss + .2) o.funken(welt(m, x + (Math.random() - .5), zz - 1.5, .1));
        if (J.zugT >= 7.5) { J.mesh = c.mesh; J.lang = c.typ ? c.typ.laenge : 4.4; o.verladen(c, J); m.userData.pritsche.innen.attach(J.mesh); weiter('hoch'); } return true;
      }
      if (z === 'hoch') { const k = 1 - klemm((J.t - .4) / 4.4, 0, 1); pritsche(m, k); seil(J, m, c, 1); ton('hydraulik', .42); dreh(P, blickM, dt); bild(ein, P, 'idle', 0, dt, POSE.pult, 1); if (k <= 0 && J.t > 5) { gurte(m, J); weiter('rein'); } return true; }
      if (z === 'rein') { const a = welt(m, 1.62, 3.05); if (gehe(ein, P, a, 1.6, dt, { blick: blickM, gerade: true })) { P.zustand = 'WEG'; if (P.visual && P.visual.root) P.visual.root.visible = false; weiter('los'); } return true; }
      if (z === 'los') { if (J.t < .9) return true; if (J.seil) { o.szene.remove(J.seil); J.seil = null; } car.wrack = null; o.einfaedeln(car, m); E.zaehler.abgeschleppt++; ende(J, true); return 'fort'; }
      return true;
    };
    /* Wrack auf Boden, Rampe und Pritsche: beide Achsen stehen auf ihrer Hoehe */
    function lade(J, m, c, x, z, a, S) { const h = 1.32, y1 = PR.hoehe(z + h, S), y2 = PR.hoehe(z - h, S), p = welt(m, x, z), n = Math.atan2(y1 - y2, 2 * h); c.mesh.position.set(p.x, (y1 + y2) / 2 + .01, p.z); c.mesh.rotation.set(-n * Math.cos(a), m.rotation.y + a, -n * Math.sin(a) * .5); if (c.wrack) { c.wrack.x = p.x; c.wrack.z = p.z; c.wrack.ry = m.rotation.y + a; } }
    function seil(J, m, c, an) {
      if (!an) return; if (!J.seil) { J.seil = new T.Mesh(new T.CylinderGeometry(.014, .014, 1, 6), new T.MeshLambertMaterial({ color: 0x2a2e32 })); J.seil.name = 'Windenseil'; o.szene.add(J.seil); }
      m.updateMatrixWorld(true); const a = m.userData.pritsche.innen.localToWorld(V(0, PR.deck + .24, PR.vorn - .52)), L = (J.lang || (c.typ ? c.typ.laenge : 4.4)) / 2, w = (J.mesh || c.mesh).getWorldPosition(V()), r = m.rotation.y, b = V(w.x + Math.sin(r) * L * .94, w.y + .46, w.z + Math.cos(r) * L * .94); const d = b.clone().sub(a), l = d.length() || .01; J.seil.position.copy(a).addScaledVector(d, .5); J.seil.scale.set(1, l, 1); J.seil.quaternion.setFromUnitVectors(HOCH, d.multiplyScalar(1 / l)); J.seil.visible = l > .25;
    }
    function gurte(m, J) { const Z = sammel(); for (const z of [1.15, 3.75]) for (const s of [-1, 1]) Z.kasten(.05, .44, .035, s * 1.04, PR.deck + .22, z, 0xe7c21d, 0, 0, s * .30); const g = Z.netz('Gurte'); m.userData.pritsche.innen.add(g); J.gurte = g; }
    E.hindernisse = () => { const l = []; for (const J of E.auftraege) if (J.ein && J.ein.wagen && J.da) l.push(J.ein.wagen); for (const k of kegel) if (k.sperre) l.push(k.sperre); return l; };

    /* ================= Rettungsdienst ================= */
    const taugt = (ein, c) => c && c.pos && c.hilfeBar && c.state === 'hurt' && !c.geisel && !c.getragen && !c.dachRettung && c.eventRolle !== 'eingeklemmt' && c.pos.y < 1.2 && c.pos.y > -.6 && c.visual && c.visual.root && !c.visual.procedural && Math.hypot(c.pos.x - ein.wagen.mesh.position.x, c.pos.z - ein.wagen.mesh.position.z) < 36;
    /** Einsatz uebernehmen, sobald die Sanitaeter am Patienten sind. true: laeuft noch */
    E.ems = function (ein, dt) {
      let L = ein.e313; const car = ein.wagen;
      if (!L) { if (ein.fern || ein.keinTransport || !car || !car.mesh.userData.tueren313 || ein.leute.length < 2) return false; const c = ein.ziele.find((q) => taugt(ein, q)); if (!c) return false; L = ein.e313 = { c, ph: 'versorgen', t: 0, tuer: 0, a: ein.leute[0], b: ein.leute[1] }; }
      L.t += dt; const { c, a, b } = L, m = car ? car.mesh : null, weiter = (p) => { L.ph = p; L.t = 0; };
      if (!m || ein.fern || L.t > 45) { E.emsEnde(ein, false); return false; }
      const seite = (k, r) => V(c.pos.x + Math.cos(L.wk + k) * r, 0, c.pos.z + Math.sin(L.wk + k) * r); if (L.wk === undefined) L.wk = Math.atan2(m.position.z - c.pos.z, m.position.x - c.pos.x) + 1.2;
      const heck = (z) => welt(m, 0, -2.5 - z), tuer = (ziel) => { const alt = L.tuer; L.tuer += klemm(ziel - L.tuer, -dt / .9, dt / .9); if (L.tuer !== alt) { E.tueren(m, L.tuer); if (alt === 0 || L.tuer === 0) o.ton('tuer', m.position); } return Math.abs(L.tuer - ziel) < .01; };
      car.notfallHalt = car.s;
      if (L.ph === 'versorgen') {
        /* Der Held kann bis hierher selbst helfen, dann bleibt es bei der Nachkontrolle */
        if (!c.hilfeBar || c.state !== 'hurt') { E.emsEnde(ein, false); return false; }
        if (!L.koffer) { const Z = sammel(); Z.kasten(.44, .26, .22, 0, .13, 0, 0xc42b22); Z.kasten(.445, .03, .225, 0, .15, 0, 0xf1f3f2); Z.kasten(.10, .03, .03, 0, .28, 0, 0x1c2126); Z.kasten(.13, .035, .004, 0, .19, .112, 0xf1f3f2); Z.kasten(.035, .13, .004, 0, .19, .112, 0xf1f3f2); L.koffer = Z.netz('Notfallkoffer'); const q = seite(.55, 1.15); L.koffer.position.set(q.x, o.boden(q.x, q.z, 2), q.z); o.szene.add(L.koffer); }
        const da = gehe(ein, a, seite(0, .72), 2.2, dt, { nah: .3, blick: 0 }), db = gehe(ein, b, seite(Math.PI, .72), 2.2, dt, { nah: .3, blick: 0 }); const arm = (p, k) => { const w = Math.sin(L.t * 5 + k) * .05, Q = Object.assign({}, POSE.knien); Q.hl = [Q.hl[0], Q.hl[1], Q.hl[2] + w]; Q.hr = [Q.hr[0] + .04 * Math.sin(L.t * 3 + k), Q.hr[1], Q.hr[2] - w]; steht(ein, p, c.pos, dt, Q, gl(0, .5, L.t)); }; if (!da || !db) { if (L.t > .5 && L.t < 9 && !L.knie) L.t = Math.min(L.t, .5); if (da) arm(a, 0); if (db) arm(b, 2); if ((L.weg = (L.weg || 0) + dt) < 12) return true; } L.knie = true; arm(a, 0); arm(b, 2);
        if (L.t > 6.2) { c.trage313 = L; c.hilfeBar = false; if (c.kreuz) c.kreuz.visible = false; o.erledige(ein); o.sag('Stabil', c.pos); weiter('holen'); } return true;
      }
      if (L.ph === 'holen') {
        steht(ein, a, c.pos, dt, POSE.knien, 1); const q = heck(1.75); if (!L.trage) { const da = gehe(ein, b, q, 2.9, dt, { nah: .3, blick: m.rotation.y }); if (Math.hypot(q.x - b.pos.x, q.z - b.pos.z) < 4) tuer(1); if (da && L.tuer > .98) { L.trage = trageBauen(); L.raus = 0; o.szene.add(L.trage); } return true; }
        if (L.raus < 1) { L.raus = Math.min(1, L.raus + dt / 1.5); trageStelle(L, m, 1 - L.raus); const g = heck(mix(.9, 2.35, L.raus)); b.pos.x = g.x; b.pos.z = g.z; dreh(b, m.rotation.y, dt); bild(ein, b, 'walk', .8, dt, POSE.schieben, 1); if (L.raus >= 1) { L.ry = m.rotation.y; L.tp = L.trage.position.clone(); } return true; }
        if (schieb(ein, L, b, seite(.2, 1.02), 2.1, dt)) { const r = c.visual.root; L.vonP = r.position.clone(); L.vonQ = r.quaternion.clone(); weiter('umladen'); } return true;
      }
      if (L.ph === 'umladen') {
        const r = c.visual.root, u = gl(.5, 2.0, L.t), k = Math.sin(Math.PI * klemm((L.t - .3) / 1.9, 0, 1)), q = liegen(L), fuss = V(L.tp.x - Math.sin(L.ry) * .55, 0, L.tp.z - Math.cos(L.ry) * .55), kopf = V(L.tp.x + Math.sin(L.ry) * .55, 0, L.tp.z + Math.cos(L.ry) * .55), an = (p, z, s) => V(z.x + Math.cos(L.ry) * .66 * s, 0, z.z - Math.sin(L.ry) * .66 * s), links = lokalSeite(L, c.pos) > 0 ? 1 : -1; for (const [p, z] of [[a, kopf], [b, fuss]]) { const w = an(p, z, links * 1.05); p.pos.x += (w.x - p.pos.x) * Math.min(1, dt * 3); p.pos.z += (w.z - p.pos.z) * Math.min(1, dt * 3); steht(ein, p, z, dt, POSE.heben, .35 + .65 * k); }
        if (c.visual.gelegt && o.zurueck) o.zurueck(c.visual); c.visual.play(u > .15 ? 'idle' : 'sit', { t: 0, phase: 0, speed: 0, speed01: 0 }, dt); r.position.lerpVectors(L.vonP, q.p, u); r.position.y += Math.sin(Math.PI * u) * .22; r.quaternion.copy(L.vonQ).slerp(q.q, u); r.visible = true; if (L.t > 2.15) { L.auf = true; L.trage.userData.decke.visible = true; if (L.koffer) { o.szene.remove(L.koffer); L.koffer = null; } weiter('schieben'); } return true;
      }
      if (L.ph === 'schieben') {
        const ziel = heck(1.9); if (!L.dort) { if (schieb(ein, L, b, ziel, 1.55, dt)) { L.dort = true; L.t = 0; } } else { L.ry += winkel(m.rotation.y - L.ry) * Math.min(1, dt * 3.4); L.tp.lerp(ziel, Math.min(1, dt * 3)); stelle(L); fuehre(ein, L, b, 0, dt); }
        const s = V(L.tp.x + Math.cos(L.ry) * .78 + Math.sin(L.ry) * .35, 0, L.tp.z - Math.sin(L.ry) * .78 + Math.cos(L.ry) * .35), d = Math.hypot(s.x - a.pos.x, s.z - a.pos.z); if (d > .12) { gehe(ein, a, s, Math.min(3.1, 1.5 + d * 1.2), dt, { nah: .08, pose: d < .6 ? POSE.seit : undefined }); } else { dreh(a, L.ry, dt); bild(ein, a, L.dort ? 'idle' : 'walk', L.dort ? 0 : 1.5, dt, POSE.seit, 1); }
        if (L.dort && L.t > 1.1 && Math.abs(winkel(m.rotation.y - L.ry)) < .06) { L.rein = 0; weiter('laden'); } return true;
      }
      if (L.ph === 'laden') {
        L.rein = Math.min(1, L.rein + dt / 2.2); trageStelle(L, m, L.rein); const g = heck(mix(2.95, 1.25, L.rein)); b.pos.x = g.x; b.pos.z = g.z; dreh(b, m.rotation.y, dt); bild(ein, b, L.rein < 1 ? 'walk' : 'idle', .8, dt, POSE.schieben, 1 - gl(.9, 1, L.rein)); const s = welt(m, .95, -3.5); gehe(ein, a, s, 1.8, dt, { nah: .2, blick: m.rotation.y }); if (L.rein >= 1 && L.t > 2.6) { m.attach(L.trage); weiter('zu'); } return true;
      }
      if (L.ph === 'zu') {
        /* Einer steigt hinten ein, der andere faehrt */
        if (!L.aDrin) { if (gehe(ein, a, heck(.45), 1.6, dt, { nah: .25, blick: m.rotation.y, gerade: true })) { L.aDrin = true; a.zustand = 'WEG'; if (a.visual.root) a.visual.root.visible = false; } steht(ein, b, m.position, dt); return true; }
        const zu = tuer(0); if (!zu) { steht(ein, b, m.position, dt, POSE.schieben, .8); return true; } if (c.visual && c.visual.root.visible) { c.visual.root.visible = false; L.trage.visible = false; } const q = welt(m, 1.62, 1.1); if (!L.ecke) { L.ecke = gehe(ein, b, welt(m, 1.85, -3.0), 2.4, dt, { nah: .3, gerade: true }); return true; } if (gehe(ein, b, q, 2.6, dt, { nah: .4, gerade: true })) { b.zustand = 'WEG'; if (b.visual.root) b.visual.root.visible = false; car.patient313 = { c, t: 0 }; E.zaehler.gefahren++; E.emsEnde(ein, true); return 'fort'; } return true;
      }
      return false;
    };
    const lokalSeite = (L, q) => (q.x - L.tp.x) * Math.cos(L.ry) - (q.z - L.tp.z) * Math.sin(L.ry);
    /* Ruecken auf der Matratze, Kopf am hochgestellten Teil */
    const _e = new T.Euler(), _q = new T.Quaternion(); function liegen(L) { _e.set(-Math.PI / 2, L.ry + Math.PI, 0, 'YXZ'); _q.setFromEuler(_e); const y = L.tp.y + .90 - (L.tief || 0), hoch = L.c.visual.root.scale.y || 1, d = .92 * hoch; return { p: V(L.tp.x - Math.sin(L.ry) * d, y, L.tp.z - Math.cos(L.ry) * d), q: _q.clone() }; }
    function patient(L) { if (!L.auf || !L.c.visual) return; const q = liegen(L), r = L.c.visual.root; r.position.copy(q.p); r.quaternion.copy(q.q); L.c.pos.set(L.tp.x, L.tp.y, L.tp.z); L.c.visual.play('idle', { t: 0, phase: 0, speed: 0, speed01: 0 }, 0); }
    function stelle(L) { L.tp.y = o.boden(L.tp.x, L.tp.z, 2); L.tief = 0; L.trage.position.copy(L.tp); L.trage.rotation.set(0, L.ry, 0); L.trage.userData.beine.scale.y = 1; L.trage.userData.beine.position.y = 0; patient(L); }
    /* Im Wagen und davor: k 1 ganz drin. Die Beine klappen ein, die Trage liegt auf dem Wagenboden. */
    function trageStelle(L, m, k) { const z = -3.95 + gl(0, 1, k) * 2.55, y = gl(.10, .42, k) * .02, b = gl(.18, .55, k), p = welt(m, -.12 * k, z); L.tp = V(p.x, o.boden(p.x, p.z, 2) * (1 - b) + b * ((m.position.y || 0) + .12) + y, p.z); L.ry = m.rotation.y; L.tief = 0; L.trage.position.copy(L.tp); L.trage.rotation.set(0, L.ry, 0); const B = L.trage.userData.beine; B.scale.y = 1 - .55 * b; B.position.y = .78 * .55 * b; patient(L); }
    /* Schieben: Die Trage laeuft vor der Figur, sie lenkt wie ein Wagen */
    function schieb(ein, L, p, ziel, v, dt) { const ps = { pos: L.tp, einsatz: ein }, q = o.umweg(ein, ps, ziel), d = Math.hypot(ziel.x - L.tp.x, ziel.z - L.tp.z); if (d < .30) { L.haengt = 0; stelle(L); fuehre(ein, L, p, 0, dt); return true; } const w = Math.atan2(q.x - L.tp.x, q.z - L.tp.z), ab = winkel(w - L.ry), dr = klemm(ab, -2.6 * dt, 2.6 * dt); L.ry += dr; const lauf = Math.abs(ab) > 1.0 ? .25 : 1, s = Math.min(d, v * lauf * dt); L.tp.x += Math.sin(Math.abs(ab) > 1 ? L.ry : w) * s; L.tp.z += Math.cos(Math.abs(ab) > 1 ? L.ry : w) * s; stelle(L); fuehre(ein, L, p, v * lauf, dt); L.haengt = (L.haengt || 0) + dt; return L.haengt > 26; }
    function fuehre(ein, L, p, v, dt) { const x = L.tp.x - Math.sin(L.ry) * 1.42, z = L.tp.z - Math.cos(L.ry) * 1.42; p.pos.x += (x - p.pos.x) * Math.min(1, dt * 12); p.pos.z += (z - p.pos.z) * Math.min(1, dt * 12); dreh(p, L.ry, dt, 10); bild(ein, p, v > .2 ? 'walk' : 'idle', Math.max(v, 0), dt, POSE.schieben, 1); }
    /* Aufraeumen; gut: Der Patient faehrt mit */
    E.emsEnde = function (ein, gut) { const L = ein.e313; if (!L) return; ein.e313 = null; ein.keinTransport = true; if (L.koffer) { o.szene.remove(L.koffer); L.koffer = null; } const c = L.c; if (!gut) { if (L.trage && L.trage.parent) L.trage.parent.remove(L.trage); if (ein.wagen && ein.wagen.mesh.userData.tueren313) E.tueren(ein.wagen.mesh, 0); for (const p of ein.leute) if (p.visual && p.visual.gelegt && o.zurueck) o.zurueck(p.visual); if (c.trage313) { c.trage313 = null; o.zivilFrei(c, false); } } };

    /* ================= Feuerwehr ================= */
    const kegel = []; let kegelForm = null;
    function kegelSetzen(x, z, id) { if (!kegelForm) { const Z = sammel(); Z.kasten(.34, .03, .34, 0, .015, 0, 0x1a1d20); Z.zyl(.035, .135, .56, 0, .31, 0, 0xe4541c, 0, 0, 14); Z.zyl(.084, .102, .10, 0, .33, 0, 0xf4f4f0, 0, 0, 14); Z.zyl(.058, .072, .08, 0, .46, 0, 0xf4f4f0, 0, 0, 14); kegelForm = Z.netz('Kegel'); } const g = kegelForm.clone(); g.position.set(x, o.boden(x, z, 2), z); o.szene.add(g); kegel.push({ g, id, t: 0, sperre: { mesh: g, typ: { laenge: 1.2, breite: .6 } } }); E.zaehler.kegel++; }
    const steine = []; let steinForm = null;
    function steinWurf(p, zu) { if (steine.length > 9) return; if (!steinForm) steinForm = [new T.IcosahedronGeometry(1, 0), o.optik(() => new T.MeshLambertMaterial({ color: 0x8d877d }))]; const m = new T.Mesh(steinForm[0], steinForm[1]); const r = .07 + Math.random() * .08; m.scale.set(r, r * .7, r); m.position.copy(p); m.castShadow = true; o.szene.add(m); steine.push({ m, v: V(zu.x * (1.4 + Math.random()), 2.4 + Math.random() * .8, zu.z * (1.4 + Math.random())), t: 0 }); }
    /** Fuehrt eine Kraft der Feuerwehr oder des Abschleppdienstes. true: erledigt fuer dieses Bild */
    E.person = function (ein, p, dt) {
      if (ein.art === 'abschlepp') return p.zustand !== 'ZURUECK'; if (ein.art === 'ems') return !!ein.e313; if (ein.art !== 'feuer' || p.zustand === 'ZURUECK' || p.zustand === 'WEG' || ein.fern) return false; const i = ein.leute.indexOf(p); p.t313 = (p.t313 || 0) + dt;
      if (ein.bergung) return amHaus(ein, p, i, dt); if (i < 2) return false; const S = o.unfall().liste.find((s) => s.e.id === ein.evId); if (!S) return false;
      /* ---- Absichern: vier Kegel hinter der Unfallstelle, dann den Verkehr vorbeiwinken ---- */
      if (i === 2) {
        if (!p.kegel) { const A = S.wracks[0]; if (!A) return false; const h = A.axis === 'x' ? (A.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (A.dir > 0 ? 0 : Math.PI), u = V(Math.sin(h), 0, Math.cos(h)), m = o.mitte(A), r = V(m.x - A.mesh.position.x, 0, m.z - A.mesh.position.z); const l = r.length(); if (l > .1) r.multiplyScalar(1 / l); else r.set(Math.cos(h), 0, -Math.sin(h)); const M = S.mitte; p.kegel = [[5.2, 1.5], [6.6, .8], [8.0, 0], [9.4, -.9]].map(([s, q]) => V(M.x - u.x * s + r.x * q, 0, M.z - u.z * s + r.z * q)); p.wink = V(M.x - u.x * 7.6 + r.x * 1.9, 0, M.z - u.z * 7.6 + r.z * 1.9); p.schau = Math.atan2(-u.x, -u.z); p.n = 0; }
        while (p.n < p.kegel.length && !p.setzT && o.autoBei(p.kegel[p.n], .9)) p.n++;      // da steht schon einer
        if (p.n < p.kegel.length) { const q = p.kegel[p.n], da = gehe(ein, p, q, 2.3, dt, { nah: .55, pose: POSE.tragen }); if (da) { p.setzT = (p.setzT || 0) + dt; steht(ein, p, q, dt, POSE.knien, Math.sin(Math.PI * klemm(p.setzT / .9, 0, 1))); if (p.setzT > .45 && !p.gesetzt) { kegelSetzen(q.x, q.z, ein.evId); p.gesetzt = true; } if (p.setzT > .9) { p.n++; p.setzT = 0; p.gesetzt = false; } } p.zustand = 'ARBEIT'; return true; }
        if (gehe(ein, p, p.wink, 2.0, dt, { nah: .3, blick: p.schau })) { const w = p.t313 % 5; const Q = w < 2.4 ? Object.assign({}, POSE.wink, { hr: [.30 + .16 * Math.sin(p.t313 * 4.2), -.52 + .22 * Math.cos(p.t313 * 4.2), 1.28] }) : POSE.halt; dreh(p, p.schau, dt); bild(ein, p, 'idle', 0, dt, Q, 1); } p.zustand = 'ARBEIT'; return true;
      }
      /* ---- Vierter Mann: Spreizer an der Tuer, solange jemand festsitzt, danach wird gefegt ---- */
      const A = S.wracks[0]; if (!A) return false; const klemmt = o.eingeklemmt(S.e), m = A.mesh; p.zustand = 'ARBEIT';
      if (klemmt) { const q = welt(m, 1.55, .35); if (gehe(ein, p, q, 2.4, dt, { nah: .35 })) { const Q = Object.assign({}, POSE.heben, { h: [0, 0, .86, .26, 0, 0], hl: [.46, .14, .92 + .01 * Math.sin(p.t313 * 30)], hr: [.34, -.16, .98] }); steht(ein, p, m.position, dt, Q, 1); geraet(p, 'spreizer'); if (Math.random() < dt * 6) o.funken(welt(m, 1.02, .35, .95)); if ((p.tonT = (p.tonT || 0) - dt) < 0) { p.tonT = .5; o.ton('spreizer', m.position); } } return true; }
      if (!p.fege || Math.hypot(p.fege.x - p.pos.x, p.fege.z - p.pos.z) < .3) { const a = (p.fw = (p.fw || 0) + 1.9), r = 1.9 + (p.fw * .37 % 1) * 1.4; p.fege = V(S.mitte.x + Math.cos(a) * r, 0, S.mitte.z + Math.sin(a) * r); } geraet(p, 'besen'); const w = Math.sin(p.t313 * 4.6); gehe(ein, p, p.fege, .55, dt, { nah: .28, pose: Object.assign({}, POSE.pult, { s: [.16, .16 * w, 0], hl: [.34, .10 - .10 * w, 1.06], hr: [.30, -.14 - .12 * w, .84] }) }); return true;
    };
    const geraetForm = {};
    function geraet(p, art) {
      if (p.geraet === art) return; if (p.gMesh && p.gMesh.parent) p.gMesh.parent.remove(p.gMesh); p.geraet = art; p.gMesh = null; if (!art || !p.visual.inDieHand) return;
      if (!geraetForm[art]) { const Z = sammel(); if (art === 'besen') { Z.zyl(.014, .014, 1.45, 0, -.35, 0, 0xb98a52, 0, 0, 8); Z.kasten(.36, .07, .08, 0, -1.07, 0, 0x8a3326); Z.kasten(.34, .09, .06, 0, -1.14, 0, 0x2c2a26); } else { Z.kasten(.14, .14, .40, 0, 0, .05, 0xe0a81c); Z.zyl(.05, .05, .28, 0, .09, -.02, 0x1b1f23, Math.PI / 2, 0, 10); for (const s of [-1, 1]) Z.kasten(.03, .06, .46, s * .05, 0, .44, 0xaab2b8, 0, s * .16); } geraetForm[art] = Z.netz(art); }
      p.gMesh = geraetForm[art].clone(); p.visual.inDieHand('R', p.gMesh, V(0, .08, .03));
    }
    /* ---- Am eingestuerzten oder brennenden Haus ---- */
    function amHaus(ein, p, i, dt) {
      const H_ = ein.haus313 || (ein.haus313 = { t: 0, nass: 0 }), O = ein.ort, w = ein.wagen ? ein.wagen.mesh.position : ein.halt; if (!w) return false; if (i === 0) H_.t += dt; const ab = Math.atan2(w.x - O.x, w.z - O.z); p.zustand = 'ARBEIT';
      if (i < 2) {
        let F = null, d0 = 24; for (const f of o.braende()) { const d = Math.hypot(f.kern.x - O.x, f.kern.z - O.z); if (f.brand > .04 && d < d0) { d0 = d; F = f; } } H_.feuer = !!F; const ziel = F ? F.kern : V(O.x, 1.1, O.z), r = F ? klemm(5 + Math.max(0, F.kern.y - 2) * .5, 5, 11) : 5.5, a = Math.atan2(w.x - ziel.x, w.z - ziel.z) + (i ? -.34 : .30), q = o.freiPlatz(V(ziel.x + Math.sin(a) * r, 0, ziel.z + Math.cos(a) * r), w);
        if (!gehe(ein, p, q, 2.5, dt, { nah: .5 })) { aus(4 + i); p.da = 0; return true; } p.da = (p.da || 0) + dt; steht(ein, p, ziel, dt, POSE.schlauch, gl(0, .6, p.da)); if (p.da < .9 || !F && H_.nass > 7) { aus(4 + i); return true; }
        const f = V(Math.sin(p.facing), 0, Math.cos(p.facing)), von = V(p.pos.x + f.x * .72, p.pos.y + 1.13, p.pos.z + f.z * .72), sw = Math.sin(p.t313 * 1.7 + i * 2) * .7, nach = V(ziel.x + f.z * sw, Math.max(.3, ziel.y + .25 * Math.sin(p.t313 * 2.1 + i)), ziel.z - f.x * sw), U = o.unfall(); U.spritze(4 + i, von, nach, .35 + r * .05, .024, .20, dt); H_.strahl = .2;
        if (i === 0) U.schlauch(welt(ein.wagen ? ein.wagen.mesh : { position: w, rotation: { y: 0 } }, 1.2, -2.2, 1.0), von); H_.nass += dt * .5; if (F) { F.brand = Math.max(0, F.brand - dt * .07); if (F.brand <= .04) { F.weg = true; F.brand = .03; } } if (Math.random() < dt * 9) U.wolke(V(nach.x + (Math.random() - .5), nach.y + .2, nach.z + (Math.random() - .5)), V((Math.random() - .5) * .6, 1.3 + Math.random(), (Math.random() - .5) * .6), 1.6 + Math.random(), .9, [.86, .89, .92], .34);
        if ((p.tonT = (p.tonT || 0) - dt) <= 0) { p.tonT = .55; o.ton('zisch', nach); } return true;
      }
      /* Zwei graben: knien, Steine wegwerfen, ein Stueck weiter */
      if (!p.grab) { p.gn = (p.gn || 0) + 1; const a = ab + (i === 2 ? .9 : -.9) + Math.sin(p.gn * 2.1 + i) * .5, r = 1.9 + .9 * Math.abs(Math.sin(p.gn * 1.3 + i)); p.grab = o.freiPlatz(V(O.x + Math.sin(a) * r, 0, O.z + Math.cos(a) * r), w); p.gT = 0; }
      if (!gehe(ein, p, p.grab, 2.1, dt, { nah: .4 })) return true; p.gT += dt; const k = p.gT % 1.15, heb = gl(.45, .85, k) * (1 - gl(.95, 1.15, k)); steht(ein, p, O, dt, Object.assign({}, POSE.knien, { hl: [.50 - .18 * heb, .16 + .14 * heb, .22 + .62 * heb], hr: [.50 - .18 * heb, -.14 + .10 * heb, .22 + .62 * heb], s: [.42 - .24 * heb, .30 * heb, 0] }), gl(0, .5, p.gT)); if (k > .84 && !p.wurf) { p.wurf = true; E.zaehler.gegraben++; const f = p.facing + 1.5; steinWurf(V(p.pos.x + Math.sin(p.facing) * .3, p.pos.y + .85, p.pos.z + Math.cos(p.facing) * .3), V(Math.sin(f), 0, Math.cos(f))); if (Math.random() < .5) o.unfall().wolke(V(p.pos.x + Math.sin(p.facing) * .5, p.pos.y + .3, p.pos.z + Math.cos(p.facing) * .5), V(0, .5, 0), 1.3, .5, [.62, .58, .52], .3); } else if (k < .5) p.wurf = false; if (p.gT > 5.6) p.grab = null; return true;
    }
    const aus = (i) => { const U = o.unfall(); if (U && U.spritzeAus) U.spritzeAus(i); };
    /** Wie lange bleibt der Trupp am Haus? Mindestens wie bisher, und bis die Flammen aus sind, hoechstens 75 s. */
    E.hausFertig = (ein, mind) => { const H_ = ein.haus313; if (ein.t < mind) return false; if (H_ && H_.feuer && ein.t < 75) return false; aus(4); aus(5); if (o.unfall().schlauchAus) o.unfall().schlauchAus(); return true; };

    /* ================= Je Bild ================= */
    E.takt = function (dt, cars) {
      for (const J of E.auftraege.slice()) {
        if (J.zustand !== 'ruf' && J.ein && (J.ein.weg313 || !J.ein.wagen && J.ein.gesamtZeit > 40)) { ende(J, false); continue; }
        if (J.zustand === 'ruf') { J.cd -= dt; if (J.cd > 0) continue; const ein = o.starte(J.c); if (ein) { ein.abschlepp = J; J.ein = ein; J.zustand = 'fahrt'; J.t = 0; } else if (++J.mal > 5) ende(J, false); else J.cd = 5; }
      }
      for (const c of cars) if (c.patient313) { const P = c.patient313; P.t += dt; if (P.t < 14 && (P.ton = (P.ton || 0) - dt) <= 0) { P.ton = .62; P.hoch = !P.hoch; o.sirene(c.mesh.position, P.hoch ? 640 : 480); } if (P.t > 20 && !P.frei) { P.frei = true; P.c.trage313 = null; o.zivilFrei(P.c, true); } }
      for (let i = kegel.length - 1; i >= 0; i--) { const k = kegel[i]; if (o.stelleOffen(k.id)) { k.t = 0; continue; } k.t += dt; if (k.t > 3 && !o.imBild(k.g.position) || k.t > 45) { o.szene.remove(k.g); kegel.splice(i, 1); } }
      for (let i = steine.length - 1; i >= 0; i--) { const s = steine[i]; s.t += dt; if (!s.ruht) { s.v.y -= 9.8 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 6; const y = o.boden(s.m.position.x, s.m.position.z, 2) + s.m.scale.y * .6; if (s.m.position.y < y) { s.m.position.y = y; s.ruht = true; } } if (s.t > 7) { o.szene.remove(s.m); steine.splice(i, 1); } }
    };
    E.lage = () => ({ auftraege: E.auftraege.map((j) => j.zustand), kegel: kegel.length, steine: steine.length });
    E.trage = trageBauen; E.pritsche = pritsche; E.POSE = POSE; return E;
  };
  fabrik.PR = PR; fabrik.plan = plan; root.CITY_EINSATZ313 = fabrik; if (typeof module !== 'undefined' && module.exports) module.exports = fabrik;
})(typeof window !== 'undefined' ? window : globalThis);
