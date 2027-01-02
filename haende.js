/* ======================= Haende und Dinge =======================
   Alles, was zwischen dem Helden und einem Passanten in den Haenden
   passiert: Beim Abklatschen treffen sich beide Handflaechen in EINEM
   Punkt, das Autogramm kommt mit Stift auf einen Block, das Handy liegt in
   der Hand, und wer sich setzt, stellt seine Tuete neben sich.

   window.CITY_HAENDE(THREE, o) -> { FORM, forme, start, rechne, arme, dinge, kamera, ende, block, stift, taschen, fege } */
(function () {
  'use strict';
  window.CITY_HAENDE = function (T, o) {
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), klemm = (x, a, b) => x < a ? a : x > b ? b : x, P = o.player, U = V(0, 1, 0);
    const gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, vor = (y) => V(Math.sin(y), 0, Math.cos(y)), links = (y) => V(Math.cos(y), 0, -Math.sin(y));
    const plus = (a, ...l) => { const r = a.clone(); for (let i = 0; i < l.length; i += 2) r.addScaledVector(l[i], l[i + 1]); return r; };
    const H = { zaehler: { klatsch: 0, abgestellt: 0 } };

    /* ---- Handform je Haltung: [Form, Finger, Handflaeche] in [vorn, links, hoch] ---- */
    const beide = (form, f, p) => ({ r: [form, f, p], l: [form, [f[0], -f[1], f[2]], [p[0], -p[1], p[2]]] });
    const LOCKER = { r: ['locker'], l: ['locker'] }, FLACH = ['flach', [.05, -.10, 1], [1, 0, 0]];
    H.FORM = {
      foto: { r: ['halten', [.05, .10, 1], [-1, .15, .05]], l: ['halten', [.12, -.30, 1], [-.35, -1, 0]] }, uhr: { l: ['faust', [.35, -1, .05], [0, 0, -1]], r: ['locker'] }, schuh: beide('halten', [.4, 0, -1], [0, 1, 0]), knien: beide('flach', [1, .1, -.45], [.1, 0, -1]),
      kaufen: { r: ['offen', [1, .12, .10], [0, .2, 1]], l: ['locker'] }, warm: beide('stuetzen', [.70, .16, .70], [0, 1, -.1]), schau: LOCKER, entsetzt: beide('flach', [-.30, .22, 1], [-1, .25, 0]), telefon: { r: ['halten', [-.30, .16, 1], [-.15, 1, -.05]], l: ['locker'] },
      winken: { r: FLACH, l: ['locker'] }, hoch: { r: ['flach', [.04, 0, 1], [1, 0, 0]], l: ['locker'] }, geben: beide('offen', [1, .15, .10], [0, .2, 1]), selfie: LOCKER, daumen: { l: ['daumen', [1, -.15, .05], [0, -1, 0]], r: ['locker'] },
      abwinken: { r: ['flach', [.25, 0, 1], [1, 0, 0]], l: ['locker'] }, schimpfen: { r: ['zeigen', [.55, .10, 1], [0, 1, 0]], l: ['faust'] }, bitte: beide('offen', [1, .15, .30], [0, .3, 1]), zeigen: { r: ['zeigen', [1, 0, .12], [0, .6, -1]], l: ['locker'] },
      block: { l: ['halten', [.75, -.65, .10], [-.15, 0, 1]], r: ['stift', [.70, .45, .30], [0, .6, -.75]] }, zeigHandy: { r: ['halten', [-.05, 0, 1], [-1, 0, 0]], l: ['flach', [.05, .12, 1], [1, 0, 0]] }
    };
    const welt = (q, y) => vor(y).multiplyScalar(q[0]).addScaledVector(links(y), q[1]).addScaledVector(U, q[2]);
    H.forme = function (v, hand, blick) { if (!v.handForm || !hand) return; for (const [s, k] of [['R', 'r'], ['L', 'l']]) { const q = hand[k]; if (q) v.handForm(s, q[0], q[1] ? welt(q[1], blick) : null, q[2] ? welt(q[2], blick) : null, 1); } };

    /* ================= Block und Stift ================= */
    const mat = (f) => new T.MeshLambertMaterial({ color: f });
    let blockTeile = null; const LINIE = (u) => { const x = -.046 + .092 * u, w = u * 21; return [x + .007 * Math.sin(w * .9), -.022 + (.018 + .010 * Math.sin(u * 7)) * Math.sin(w) * (1 - .55 * u) + (u > .9 ? -(u - .9) * .06 : 0)]; };   // die Unterschrift
    H.block = function () {
      return o.optik(() => {
        const g = new T.Group(); if (!blockTeile) blockTeile = { pappe: new T.BoxGeometry(.152, .212, .007), papier: new T.PlaneGeometry(.142, .198), ring: new T.TorusGeometry(.0062, .0014, 5, 9), m1: mat(0x2f4f7a), m2: mat(0xc9ced6) };
        const B = blockTeile; g.add(new T.Mesh(B.pappe, B.m1)); const blatt = new T.Mesh(new T.BoxGeometry(.143, .200, .006), mat(0xf4f1e8)); blatt.position.z = .006; g.add(blatt);
        const c = document.createElement('canvas'); c.width = 142; c.height = 198; const x = c.getContext('2d'), t = new T.CanvasTexture(c); g.userData.x = x; g.userData.t = t; g.userData.bis = -1; const p = new T.Mesh(B.papier, new T.MeshLambertMaterial({ map: t })); p.position.z = .0094; g.add(p);
        for (let i = 0; i < 7; i++) { const r = new T.Mesh(B.ring, B.m2); r.position.set(-.056 + i * .0187, .104, .004); r.rotation.y = Math.PI / 2; g.add(r); } g.userData.papier = p; male(g, 0); return g;
      });
    };
    function male(g, u) {
      if (Math.abs(g.userData.bis - u) < .012 && u < 1 || g.userData.bis === u) return; g.userData.bis = u; const x = g.userData.x; x.fillStyle = '#fbf9f1'; x.fillRect(0, 0, 142, 198); x.strokeStyle = '#c3d3e6'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(8, 34 + i * 20.5); x.lineTo(134, 34 + i * 20.5); x.stroke(); } x.strokeStyle = '#eaa39c'; x.beginPath(); x.moveTo(20, 6); x.lineTo(20, 192); x.stroke();
      if (u > 0) { x.strokeStyle = '#1b2a6b'; x.lineWidth = 2.6; x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 90 * u; i++) { const q = LINIE(i / 90), a = 71 + q[0] * 1000, b = 99 - q[1] * 1000; if (i) x.lineTo(a, b); else x.moveTo(a, b); } x.stroke(); if (u >= 1) { x.beginPath(); x.moveTo(26, 146); x.quadraticCurveTo(70, 152, 122, 139); x.stroke(); } } g.userData.t.needsUpdate = true;
    }
    let stiftTeile = null; H.stift = function () {      // Y zeigt von der Spitze zum Ende, die Spitze liegt im Ursprung
      return o.optik(() => { if (!stiftTeile) stiftTeile = [new T.CylinderGeometry(.0052, .0052, .112, 9), new T.ConeGeometry(.0052, .017, 9), new T.CylinderGeometry(.0056, .0056, .016, 9), new T.BoxGeometry(.0022, .040, .0032), mat(0x1f2430), mat(0xd8b45a)]; const S = stiftTeile, g = new T.Group(), t = (geo, m, y, x, r) => { const q = new T.Mesh(geo, m); q.position.set(x || 0, y, 0); if (r) q.rotation.x = r; g.add(q); }; t(S[0], S[4], .073); t(S[1], S[5], .0085, 0, Math.PI); t(S[2], S[5], .122); t(S[3], S[5], .108, .0066); return g; });
    };

    /* ================= Gemeinsame Szene ================= */
    const _a = V(), schulter = (v, y) => { const b = v && v.knochen && v.knochen.rightarm; return b ? klemm(b.getWorldPosition(_a).y - y, 1.02, 1.62) : 1.40; };
    /* So nah, dass beide Arme leicht gebeugt an den Treffpunkt kommen. */
    H.abstand = function (c) {
      const vP = o.heldFigur(), vC = c.visual; if (!vP || !vP.armLang || !vC.armLang) return .84; const sP = schulter(vP, P.pos.y), sC = schulter(vC, c.pos.y), h = Math.min(sP + .27, sC + .36) - .088, weit = (v, s) => Math.sqrt(Math.max(.05, Math.pow(v.armLang('R') * .955, 2) - (h - s) * (h - s) - .028)); return klemm(weit(vP, sP) + weit(vC, sC) - .065, .56, .95);
    };
    H.start = function (S) {
      if (S.H) return; const vC = S.c && S.c.visual; S.H = { P: {}, C: {} }; S.sP = schulter(o.heldFigur(), P.pos.y); S.sC = vC ? schulter(vC, S.c.pos.y) : S.sP; if (!S.c) return;
      const n = V(S.nx, 0, S.nz), l = V(n.z, 0, -n.x), m = V((S.zu.x + S.c.pos.x) / 2, P.pos.y, (S.zu.z + S.c.pos.z) / 2), k = o.kamera(), lieb = S.art === 'autogramm' ? 1 : (k.x - m.x) * l.x + (k.z - m.z) * l.z > 0 ? 1 : -1; S.seite = lieb;
      for (const s of [lieb, -lieb]) if (o.sicht(m.x, m.y + 1.4, m.z, m.x + l.x * s * 2.4, m.y + 1.5, m.z + l.z * s * 2.4) > .97) { S.seite = s; break; }
      if (S.art === 'autogramm') { S.block = H.block(); S.stift = H.stift(); S.block.visible = S.stift.visible = false; o.szene.add(S.block); o.szene.add(S.stift); }
      if (S.art === 'selfie') { const f = vor(S.blickC), lc = links(S.blickC); S.aussen = lc.dot(V(P.pos.x - S.c.pos.x, 0, P.pos.z - S.c.pos.z)) > 0 ? -1 : 1; S.f = f; S.hin = lc.multiplyScalar(-S.aussen); }      // hin: von ihm zum Helden
    };
    H.ende = function (S) { if (!S) return; if (S.block) { o.szene.remove(S.block); S.block.userData.t.dispose(); S.block.userData.papier.material.dispose(); S.block = null; } if (S.stift) { o.szene.remove(S.stift); S.stift = null; } rahmen(false); };
    const arm = (ort, form, f, p, w, hoch) => ({ ort, form, f, p, w: w === undefined ? 1 : w, hoch: hoch || 0 });
    /* Rechnet, wo die vier Haende gerade hingehoeren. Beide Figuren greifen
       auf dieselben Punkte zu - deshalb beruehren sie sich wirklich. */
    H.rechne = function (S) {
      if (!S.H) H.start(S); const t = S.t, A = S.H; A.P = {}; A.C = {}; if (!S.c) return; const pP = P.pos, pC = S.c.pos, n = V(pC.x - pP.x, 0, pC.z - pP.z); if (n.lengthSq() < .01) n.set(S.nx, 0, S.nz); n.normalize(); const y = (pP.y + pC.y) / 2, m = V((pP.x + pC.x) / 2, y, (pP.z + pC.z) / 2), l = V(n.z, 0, -n.x);
      if (S.art === 'abklatschen') {
        const M = plus(m, U, Math.min(S.sP + .27, S.sC + .36)), k = t < .30 ? 0 : t < S.t1 ? Math.pow((t - .30) / (S.t1 - .30), 2.1) : t < S.t1 + .11 ? 1 : 1 - .62 * gl(S.t1 + .11, S.t1 + .36, t); S.treff = M;
        const M2 = plus(m, U, Math.min(S.sP, S.sC) - .20), k2 = S.faust ? gl(S.t1 + .20, S.t2, t) - .5 * gl(S.t2 + .13, S.t2 + .32, t) : 0; if (S.faust && t > S.t1 + .20) S.treff = M2;
        for (const [wer, p, i, s] of [['P', pP, 1, S.sP], ['C', pC, -1, S.sC]]) {
          const v = n.clone().multiplyScalar(i), li = l.clone().multiplyScalar(i), aus = plus(V(p.x, p.y, p.z), v, .06, li, -.36, U, s + .20), f = plus(U, v, -.30 + .36 * k, li, -.10 * (1 - k)).normalize(), flach = plus(M, f, -.088, v, -.017), z = aus.lerp(flach, k); if (t < S.t1) z.addScaledVector(U, .07 * Math.sin(Math.PI * k));
          if (k2 > 0) { const fa = plus(M2, v, -.105); z.lerp(fa, k2); } A[wer].r = k2 > .25 ? arm(z, 'faust', v, li.clone(), 1) : arm(z, 'flach', f, v, 1);
        }
      } else if (S.art === 'autogramm') {
        /* Block: der Passant haelt ihn, die Seite zeigt zum Helden */
        const weg = gl(2.95, 3.45, t), h = (S.sP + S.sC) / 2 - .29, N = plus(U.clone().multiplyScalar(.90), n, -.44).normalize(), C = plus(m, U, h, n, .035), zuIhm = gl(0, .45, t); if (weg > 0) { N.lerp(plus(U.clone().multiplyScalar(.62), n, .78).normalize(), weg).normalize(); C.lerp(plus(V(pC.x, y, pC.z), n, -.27, U, S.sC - .20), weg); } C.lerp(plus(V(pC.x, y, pC.z), n, -.24, U, S.sC - .42), 1 - zuIhm);
        const oben = plus(n, N, -n.dot(N)).normalize(), X = V().crossVectors(oben, N).normalize(); S.B = { C, N, oben, X }; const auf = (q, h_) => plus(C, X, q[0], oben, q[1], N, .0098 + (h_ || 0));
        /* Stift: er reicht ihn, der Held schreibt und gibt ihn zurueck */
        const H1 = plus(C, U, .115, n, -.03, X, .045), su = klemm((t - 1.18) / 1.25, 0, 1), start = plus(V(pC.x, y, pC.z), n, -.22, l, .20, U, S.sC - .30), tipA = plus(X.clone().multiplyScalar(.42), N, .80, oben, -.42).normalize(), quer = plus(n.clone().multiplyScalar(.86), U, .35, X, .15).normalize(); let tip, ax;
        const uebergabe = plus(H1, quer, -.065); if (t < .50) { tip = start.clone().lerp(uebergabe, gl(.05, .50, t)); ax = quer; } else if (t < .78) { tip = uebergabe; ax = quer; }
        else if (t < 1.18) { const u = gl(.78, 1.18, t); tip = uebergabe.lerp(auf(LINIE(0), .0), u).addScaledVector(U, .03 * Math.sin(Math.PI * u)); ax = quer.clone().lerp(tipA, u).normalize(); } else if (t < 2.43) { tip = auf(LINIE(su), su >= 1 ? .012 : 0); ax = tipA; } else if (t < 2.72) { const u = gl(2.43, 2.72, t); tip = auf(LINIE(1), .012).lerp(uebergabe, u).addScaledVector(U, .03 * Math.sin(Math.PI * u)); ax = tipA.clone().lerp(quer, u).normalize(); } else { const u = gl(2.92, 3.3, t); tip = uebergabe.lerp(start, u); ax = quer; }
        S.S = { tip, ax }; S.su = su; const griff = plus(tip, ax, .040), ende = plus(tip, ax, .105);
        const fP = plus(n.clone().multiplyScalar(.62), U, -.48, X, -.42).normalize(), hP = plus(X.clone().multiplyScalar(-.62), U, -.55, n, -.35).normalize(), inHand = t > .60 && t < 2.86, ruheP = plus(V(pP.x, y, pP.z), n, .20, l, -.22, U, S.sP - .42);
        const wP = plus(griff, fP, -.098, hP, -.040); if (!inHand) wP.lerp(ruheP, t <= .60 ? 1 - gl(.18, .60, t) : gl(2.86, 3.15, t)); A.P.r = arm(wP, 'stift', fP, hP, 1 - gl(3.05, 3.30, t));
        A.P.l = arm(plus(C, X, -.058, oben, -.070, N, -.030, plus(n.clone().multiplyScalar(.7), X, .62).normalize(), -.085), 'stuetzen', plus(n.clone().multiplyScalar(.7), X, .62), N, gl(.45, .8, t) * (1 - gl(2.75, 2.95, t)));
        A.C.l = arm(plus(C, X, .022, oben, .030, N, -.034, plus(n.clone().multiplyScalar(-.62), X, -.58).normalize(), -.085), 'stuetzen', plus(n.clone().multiplyScalar(-.62), X, -.58), N, 1);
        const hatC = t < .74 || t > 2.74, fC = plus(n.clone().multiplyScalar(-.9), U, -.12, X, -.25).normalize(), hC = plus(U.clone().multiplyScalar(-.8), X, .55).normalize(), wHalt = plus(C, X, -.080, oben, .055, N, -.004, n, .080), wStift = plus(ende, fC, -.100, hC, -.030);
        if (t < .74) A.C.r = arm(wStift, 'stift', fC, hC, 1); else if (t < 2.74) { const u = gl(.74, 1.1, t) * (1 - gl(2.35, 2.72, t)); A.C.r = arm(wStift.clone().lerp(wHalt, u).addScaledVector(U, t < 1.5 ? .05 * Math.sin(Math.PI * u) : 0), 'halten', plus(n.clone().multiplyScalar(-1), X, .25), plus(X.clone().multiplyScalar(.95), U, .2), 1); } else A.C.r = arm(wStift, 'stift', fC, hC, 1); S.hatC = hatC;
      } else if (S.art === 'selfie') {
        const f = S.f, hin = S.hin, w = plus(hin, U, 0).multiplyScalar(-1), an = gl(.30, .85, t), schau = gl(2.75, 3.10, t), pc = V(pC.x, y, pC.z), Hd = plus(pc, f, .47 - .16 * schau, hin, .10 - .06 * schau, U, S.sC + .10 - .22 * schau), ruhe = plus(pc, f, .24, w, .24, U, S.sC - .30), wO = ruhe.lerp(Hd, an), bild = t > 1.55 && t < 2.65, zuG = V().copy(plus(pc, hin, .26, U, Math.max(S.sC, S.sP) + .17)).sub(wO).normalize(), fi = plus(U, hin, .10); S.arm = S.aussen > 0 ? 'L' : 'R'; if (bild) wO.copy(plus(pc, f, .50, w, .30, U, S.sC - .02)); A.C[S.aussen > 0 ? 'l' : 'r'] = arm(wO, 'halten', fi, zuG, 1, .05); S.zuG = zuG;
        /* Arm um die Schulter, der freie Daumen geht hoch */
        const nahS = plus(pc, hin, .165, U, S.sC), innen = S.aussen > 0 ? 'l' : 'r', um = gl(.35, .85, t) * (1 - gl(3.0, 3.3, t)); A.P[innen] = arm(plus(nahS, hin, .035, f, -.045, U, .118), 'locker', plus(w.clone().multiplyScalar(.42), f, .55, U, -.72), plus(U.clone().multiplyScalar(-1), w, -.45, f, -.1), um, .62); const au = innen === 'l' ? 'r' : 'l', pP0 = V(pP.x, y, pP.z); A.P[au] = arm(plus(pP0, f, .17, hin, .23, U, S.sP - .15), 'daumen', plus(f, w, .55), plus(w, f, -.4), gl(.55, .95, t) * (1 - gl(3.0, 3.3, t)));
        S.bildAn = bild;
      }
    };
    H.arme = function (S, wer, v) { const A = S && S.H && S.H[wer]; if (!A || !v.handAn) return; for (const [s, k] of [['R', 'r'], ['L', 'l']]) { const a = A[k]; if (!a || a.w < .01) continue; v.handAn(s, a.ort, a.w, a.hoch); v.handForm(s, a.form, a.f, a.p, a.w); } };
    /* Block und Stift folgen am Bildende, wenn beide Figuren stehen. */
    const _m = new T.Matrix4(), q0 = new T.Quaternion();
    H.dinge = function (S) {
      if (!S || !S.block || !S.B) return; const da = S.t > .12 && S.t < S.d - .12; S.block.visible = S.stift.visible = da; S.block.position.copy(S.B.C); S.block.quaternion.setFromRotationMatrix(_m.makeBasis(S.B.X, S.B.oben, S.B.N)); male(S.block, S.su); S.stift.position.copy(S.S.tip); S.stift.quaternion.setFromUnitVectors(U, S.S.ax);
    };
    /* ---- Bild ---- */
    let rand = null; function rahmen(an) { if (typeof document === 'undefined' || !an && !rand) return; if (!rand) { rand = document.createElement('div'); rand.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:39;box-sizing:border-box;border:min(3.2vw,30px) solid #f7f4ec;border-bottom-width:min(8vw,78px);box-shadow:inset 0 0 60px rgba(0,0,0,.35);display:none'; document.body.appendChild(rand); } const d = an ? 'block' : 'none'; if (rand.style.display !== d) rand.style.display = d; }
    H.kamera = function (S) {
      if (!S || !S.H || !S.c) { rahmen(false); return null; } const pP = P.pos, pC = S.c.pos, y = pP.y, m = V((pP.x + pC.x) / 2, y, (pP.z + pC.z) / 2), n = V(S.nx, 0, S.nz), l = V(n.z, 0, -n.x), s = S.seite; rahmen(S.art === 'selfie' && S.bildAn);
      if (S.art === 'abklatschen') return S.t < S.d - .35 ? { pos: plus(m, l, s * 1.95, n, -.62, U, 1.52), ziel: plus(m, U, 1.28), fov: 46, g: .88 } : null;
      if (S.art === 'autogramm') return S.t < S.d - .40 ? { pos: plus(m, l, s * 1.12, n, -.34, U, 1.60), ziel: plus(m, U, 1.24, n, .05), fov: 51, g: 1 } : null;
      if (S.art === 'selfie') { const f = S.f || vor(S.blickC); if (S.bildAn) { const h = Math.max(S.sP, S.sC); return { pos: plus(m, f, .70, U, h + .27), ziel: plus(m, U, h + .08), fov: 66, g: 1 }; } return S.t < S.d - .35 ? { pos: plus(m, f, 1.75, S.hin || l, .95, U, 1.62), ziel: plus(m, U, 1.30, f, .15), fov: 46, g: .95 } : null; }
      return null;
    };

    /* ================= Tueten abstellen ================= */
    const steht = new Map(), _w = V(), _z = V(), qa = new T.Quaternion(), qb = new T.Quaternion(), RUNTER = V(0, -1, 0);
    H.steht = (b) => !!b.userData.steht;
    function ziehe(b) { const g = b.geometry; if (!g) return { z: V(0, -1, 0), d: .375 }; if (!b.userData.zieht) { g.computeBoundingBox(); b.userData.zieht = g.boundingBox.getCenter(V()).normalize(); } const q = g.boundingBox, z = b.userData.zieht; let d = 0; for (const x of [q.min.x, q.max.x]) for (const y of [q.min.y, q.max.y]) for (const w of [q.min.z, q.max.z]) d = Math.max(d, x * z.x + y * z.y + w * z.z); return { z, d }; }
    function stelle(c, b, sitzt) {
      const e = b.parent, links_ = /left/i.test(e.name || '') || c.ding && c.ding.m === b && c.ding.seite === 'L'; b.updateWorldMatrix(true, false); const E = { b, e, p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone(), k: 0, wp: V(), wq: new T.Quaternion(), ws: V(), bp: V(), bq: new T.Quaternion() }; b.matrixWorld.decompose(E.wp, E.wq, E.ws); const Z = ziehe(b), f = vor(c.facing), l = links(c.facing), y = o.boden(c.pos.x, c.pos.z, c.pos.y + .6);
      E.bp.set(c.pos.x, Math.abs(y - c.pos.y) < .4 ? y : c.pos.y, c.pos.z).addScaledVector(l, (links_ ? 1 : -1) * (sitzt ? .39 : .29)).addScaledVector(f, sitzt ? -.02 : -.20).addScaledVector(U, Z.d * E.ws.x + .004); _z.copy(Z.z).applyQuaternion(E.wq); E.bq.copy(qa.setFromUnitVectors(_z, RUNTER)).multiply(E.wq); o.szene.add(b); b.userData.steht = true; H.zaehler.abgestellt++; return E;
    }
    function nimm(E) { const b = E.b; b.userData.steht = false; if (E.e) { E.e.add(b); b.position.copy(E.p); b.quaternion.copy(E.q); b.scale.copy(E.s); } else if (b.parent) b.parent.remove(b); }
    H.taschen = function (c, soll, dt) {
      let L = steht.get(c); if (!L) { if (!soll) return; const v = c.visual, l = (v.nurStehend || []).filter((b) => /Tuete|Aktentasche/.test(b.name) && b.visible && b.parent); if (c.ding && c.ding.art === 'tuete' && c.ding.m.parent) l.push(c.ding.m); if (!l.length) return; L = l.map((b) => stelle(c, b, soll === 2)); L.wo = V(c.pos.x, c.pos.y, c.pos.z); steht.set(c, L); }
      let fertig = !soll; for (const E of L) { E.k = klemm(E.k + (soll ? dt / .45 : -dt / .40), 0, 1); const u = gl(0, 1, E.k); if (!soll || E.k < 1) { E.e.updateWorldMatrix(true, false); _m.compose(E.p, E.q, E.s).premultiply(E.e.matrixWorld).decompose(E.wp, E.wq, _w); } E.b.position.copy(E.wp).lerp(E.bp, u); E.b.quaternion.copy(E.wq).slerp(E.bq, u); E.b.scale.copy(E.ws); if (E.k > 0) fertig = false; } if (fertig) { for (const E of L) nimm(E); steht.delete(c); }
    };
    /* Wer weggezaubert wurde, hat seine Tuete wieder in der Hand. */
    let fegT = 0; H.fege = function (dt) { if ((fegT -= dt) > 0) return; fegT = .5; for (const [c, L] of steht) if (o.leute.indexOf(c) < 0 || !c.visual || Math.hypot(c.pos.x - L.wo.x, c.pos.z - L.wo.z) > 2.4 || Math.abs(c.pos.y - L.wo.y) > 2 || c.ausser) { for (const E of L) nimm(E); steht.delete(c); } else { const s = c.visual.root.visible; for (const E of L) E.b.visible = s; } };
    return H;
  };
})();
