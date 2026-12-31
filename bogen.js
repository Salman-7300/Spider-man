/* ======================= Bogen und Schuetze =======================
   Der Bogen, die Pfeile und alles, was der Koerper damit tut: vom Ruecken
   nehmen, halten, Pfeil aus dem Koecher ziehen, auflegen, spannen, loslassen,
   nachschwingen, wieder wegstecken.

   Laeuft NACH der normalen Bewegung und dreht nur, was dafuer noetig ist -
   deshalb geht es im Stand, im Laufen, in der Luft und in der Filmszene
   gleich. Ein Schuetze gehoert zu einer Figur:

     const S = B.schuetze(gruppe);
     S.schuss({ d, fn, kant, halt })   ein Schuss; fn(ort, richtung) wenn der Pfeil geht
     S.bild(dt, v, C)                  je Bild, C sagt was sie gerade tut

   Der Pfeil verlaesst immer die Sehne: liegt keiner auf, greift sie erst in
   den Koecher.                                                            */
(function () {
  'use strict';
  window.CITY_BOGEN = function (T) {
    if (window.CITY_BOGEN.eins && window.CITY_BOGEN.eins.T === T) return window.CITY_BOGEN.eins;
    const V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), Qn = () => new T.Quaternion(), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), glatt = (u) => { u = klemm(u, 0, 1); return u * u * (3 - 2 * u); };
    const HOCH = V(0, 1, 0), RUHE = .168, B = { T, RUHE };

    /* ======================= Form ======================= */
    const M = {
      horn: new T.MeshPhongMaterial({ color: 0x20302a, shininess: 42, specular: 0x2c3a34 }), holz: new T.MeshPhongMaterial({ color: 0x5a4128, shininess: 34, specular: 0x4a3a2a }),
      leder: new T.MeshPhongMaterial({ color: 0x9a8156, shininess: 18, specular: 0x2c2820 }), licht: new T.MeshBasicMaterial({ color: 0xb6ff5a, toneMapped: false }), sehne: new T.MeshBasicMaterial({ color: 0xe6f6c8, toneMapped: false }),
      schaft: new T.MeshPhongMaterial({ color: 0x35403a, shininess: 46, specular: 0x55605a }), feder: new T.MeshPhongMaterial({ color: 0x7fae3f, shininess: 10, specular: 0x101410, side: T.DoubleSide }), stahl: new T.MeshPhongMaterial({ color: 0xb9c4c2, shininess: 90, specular: 0xffffff })
    }; B.M = M;
    /* Geschwungener Stab in der y/z-Ebene: Punkte [y, z, halbe Breite, halbe Tiefe] */
    function strang(P, fein) {
      const K = new T.CatmullRomCurve3(P.map((p) => V(0, p[0], p[1]))), n = 10, N = (P.length - 1) * (fein || 5), pos = [], nor = [], idx = [], t = V(), x = V(1, 0, 0), q = V();
      for (let i = 0; i <= N; i++) { const u = i / N, c = K.getPoint(u); K.getTangent(u, t); q.crossVectors(t, x).normalize(); const k = Math.min(P.length - 2, Math.floor(u * (P.length - 1))), r = u * (P.length - 1) - k, a = P[k][2] + (P[k + 1][2] - P[k][2]) * r, b = P[k][3] + (P[k + 1][3] - P[k][3]) * r;
        for (let j = 0; j < n; j++) { const w = j / n * 6.28319, co = Math.cos(w), si = Math.sin(w); pos.push(c.x + co * a, c.y + q.y * si * b, c.z + q.z * si * b); const m = V(co / a, q.y * si / b, q.z * si / b).normalize(); nor.push(m.x, m.y, m.z); if (i < N) { const p0 = i * n + j, p1 = i * n + (j + 1) % n; idx.push(p0, p1, p0 + n, p1, p1 + n, p0 + n); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
    }
    const FUSS = .125, FZ = .024, SPITZE = [.650, -.152];
    /* Wurfarm vom Mittelstueck aus gesehen (Drehpunkt = Null), nach oben */
    const ARM = [[0, 0, .0170, .0125], [.11, .018, .0190, .0098], [.22, .008, .0180, .0084], [.33, -.038, .0160, .0072], [.42, -.108, .0130, .0062], [.485, -.172, .0095, .0054], [.525, -.176, .0070, .0050], [.545, -.166, .0050, .0044]];
    const LINIE = [[.03, .0165, .0022, .0030], [.12, .0285, .0024, .0030], [.22, .0175, .0024, .0030], [.32, -.0255, .0020, .0028]];
    const spiegel = (P) => P.map((p) => [-p[0], p[1], p[2], p[3]]).reverse();
    const GEO = {
      mitte: strang([[-.150, .024, .0165, .0125], [-.105, .022, .0190, .0190], [-.060, .002, .0170, .0185], [0, -.006, .0165, .0175], [.045, -.002, .0165, .0180], [.066, .012, .0110, .0135], [.105, .022, .0185, .0185], [.150, .024, .0165, .0125]], 6),
      griff: strang([[-.055, .001, .0195, .0205], [-.020, -.006, .0200, .0205], [.018, -.006, .0195, .0205], [.042, -.002, .0190, .0205]], 4),
      arm: [strang(ARM), strang(spiegel(ARM))], linie: [strang(LINIE, 4), strang(spiegel(LINIE), 4)],
      faden: new T.CylinderGeometry(.0027, .0027, 1, 5), wickel: new T.CylinderGeometry(.0034, .0034, .075, 6), auflage: new T.BoxGeometry(.020, .006, .014),
      schaft: new T.CylinderGeometry(.0052, .0052, .74, 7), spitze: new T.ConeGeometry(.0135, .062, 4), huelse: new T.CylinderGeometry(.0072, .0066, .03, 8), nocke: new T.CylinderGeometry(.0068, .0062, .020, 7), ring: new T.CylinderGeometry(.0068, .0068, .010, 7)
    };
    { const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(.021, -.022); f.lineTo(.021, -.082); f.lineTo(0, -.098); GEO.feder = new T.ShapeGeometry(f); }
    B.bogen = function () {
      const b = new T.Group(); b.name = 'Bogen'; b.add(new T.Mesh(GEO.mitte, M.holz), new T.Mesh(GEO.griff, M.leder)); const a = new T.Mesh(GEO.auflage, M.licht); a.position.set(-.014, .055, .004); b.add(a);
      const arme = [], faeden = []; for (const s of [0, 1]) { const g = new T.Group(); g.position.set(0, s ? -FUSS : FUSS, FZ); g.add(new T.Mesh(GEO.arm[s], M.horn), new T.Mesh(GEO.linie[s], M.licht)); b.add(g); arme.push(g); const f = new T.Mesh(GEO.faden, M.sehne); b.add(f); faeden.push(f); }
      const w = new T.Mesh(GEO.wickel, M.licht); b.add(w); const t = V(), d = V(), n = V();
      /* zug: wie weit die Sehne ueber die Ruhelage hinaus nach hinten gezogen ist (m) */
      b.userData.sehne = function (zug, quer) {
        const a = zug * .44; arme[0].rotation.x = -a; arme[1].rotation.x = a; n.set(quer || 0, 0, -RUHE - zug); w.position.copy(n); w.visible = true;
        for (const s of [0, 1]) { const y = .525, z = SPITZE[1] - FZ, c = Math.cos(a), si = Math.sin(a); t.set(0, (y * c + z * si), (z * c - y * si)); t.y = (t.y + FUSS) * (s ? -1 : 1); t.z += FZ; d.copy(n).sub(t); const l = d.length(), f = faeden[s]; f.scale.y = l; f.position.copy(t).addScaledVector(d, .5); f.quaternion.setFromUnitVectors(HOCH, d.multiplyScalar(1 / l)); }
      }; b.userData.sehne(0); b.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.frustumCulled = false; } }); return b;
    };
    /* Pfeil: Ursprung an der Spitze, Schaft nach -y. Laenge .78, Nocke bei -.76 */
    const NOCKE = B.NOCKE = .76;
    B.pfeil = function (kopf) {
      const q = new T.Group(); const s = new T.Mesh(GEO.schaft, M.schaft), k = new T.Mesh(GEO.spitze, kopf || M.stahl), h = new T.Mesh(GEO.huelse, M.licht), n = new T.Mesh(GEO.nocke, M.licht), r = new T.Mesh(GEO.ring, M.leder);
      s.position.y = -.39; k.position.y = -.005; k.scale.z = .45; h.position.y = -.045; n.position.y = -NOCKE; r.position.y = -.64; q.add(s, k, h, n, r); for (let i = 0; i < 3; i++) { const f = new T.Mesh(GEO.feder, M.feder); f.position.y = -.652; f.rotation.y = i * 2.0944 + .52; q.add(f); } q.traverse((m) => { if (m.isMesh) m.frustumCulled = false; }); q.userData.kopf = k; return q;
    };

    /* ======================= Ein Schuetze ======================= */
    B.schuetze = function (wurzel) {
      const bogen = B.bogen(), auf = B.pfeil(); bogen.visible = auf.visible = false; wurzel.add(bogen, auf);
      const S = { bogen, auf, zh: 0, wz: 0, wb: 0, bein: 0, spann: 0, ph: 'leer', t: 0, kant: .20, nach: 9, halt: 0, auftrag: null, richt: V(0, 0, 1), griff: V(), nockO: V(), eile: 1, zahl: 1 };
      const alt = new Map(), dran = [], hp = { b: null, vor: V(), nach: V() };
      const q1 = Qn(), q2 = Qn(), q3 = Qn(), qI = Qn(), m4 = new T.Matrix4(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), b1 = V(), b2 = V(), b3 = V(), F = V(), L = V(), f = V(), li = V(), ob = V(), pL = V(), pR = V(), G = V(), N = V(), D = V(), kopf0 = Qn(), nack0 = Qn();
      /* ---- Was wir drehen, geben wir vor dem naechsten Bild zurueck ----
         Manche Bewegungen schreiben einen stehenden Knochen nicht neu; ohne das
         wuerde sich unsere Drehung von Bild zu Bild aufaddieren. */
      S.vorher = function () { for (const b of dran) { const r = alt.get(b); if (b.quaternion.equals(r.nach)) b.quaternion.copy(r.vor); r.an = false; } dran.length = 0; if (hp.b) { if (hp.b.position.equals(hp.nach)) hp.b.position.copy(hp.vor); hp.b = null; } };
      function fass(b) { let r = alt.get(b); if (!r) alt.set(b, r = { vor: Qn(), nach: Qn(), an: false }); if (!r.an) { r.an = true; r.vor.copy(b.quaternion); dran.push(b); } }
      const fertig = () => { for (const b of dran) alt.get(b).nach.copy(b.quaternion); if (hp.b) hp.nach.copy(hp.b.position); };
      /* Loslassen, Griff zum Koecher, Auflegen: die Arme folgen zuegig, aber ohne von Bild zu Bild umzuklappen.
         Laeuft, bevor Bogen und Pfeil an die Haende kommen, sonst loesten sie sich voneinander. */
      const folgt = new Map();
      function folge(kn, seite, dt) {
        for (const n of ['arm', 'forearm', 'hand']) {
          const b = kn[seite + n], r = b && alt.get(b); if (!b) continue; let M = folgt.get(b); if (!M) folgt.set(b, M = { q: Qn(), bild: -9 });
          const war = S.bildNr - M.bild === 1, an = r && r.an;
          if (!an) { if (!war || M.q.angleTo(b.quaternion) < .02) continue; fass(b); }   // losgelassen: zurueck in die Grundbewegung gleiten
          else if (!war) M.q.copy(r.vor);
          M.bild = S.bildNr;
          const w = M.q.angleTo(b.quaternion), u = Math.min(1 - Math.exp(-dt * 40), w > 1e-4 ? .46 * dt * 60 / w : 1); M.q.slerp(b.quaternion, u); b.quaternion.copy(M.q); b.updateMatrixWorld(true);
        }
      }
      const ort = (b, z) => { b.updateWorldMatrix(true, false); return z.setFromMatrixPosition(b.matrixWorld); };
      function dreh(b, q, w) { if (!b) return; fass(b); b.getWorldQuaternion(q1); q1.premultiply(q); b.parent.getWorldQuaternion(q2); q2.invert().multiply(q1); if (w === undefined || w >= 1) b.quaternion.copy(q2); else b.quaternion.slerp(q2, w); b.updateMatrixWorld(true); }
      function setz(b, qw, w) { fass(b); b.parent.getWorldQuaternion(q2); q2.invert().multiply(qw); if (w >= 1) b.quaternion.copy(q2); else b.quaternion.slerp(q2, w); b.updateMatrixWorld(true); }
      function verteilt(liste, q) { const n = liste.length; for (const b of liste) { q3.copy(qI).slerp(q, 1 / n); dreh(b, q3); } }
      /* Zwei Glieder: Gelenk, Mittelgelenk, Ende - Ende auf ziel, Mittelgelenk Richtung pol */
      function glied(o1, u, h, ziel, pol, w) {
        if (!o1 || !u || !h || w <= .001) return; ort(o1, a1); ort(u, a2); ort(h, a3); const l1 = a1.distanceTo(a2), l2 = a2.distanceTo(a3); a4.copy(ziel).sub(a1); const l = klemm(a4.length(), Math.abs(l1 - l2) + .01, (l1 + l2) * .9985); a4.normalize(); const c = klemm((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), s = Math.sqrt(Math.max(0, 1 - c * c));
        b1.copy(pol).addScaledVector(a4, -pol.dot(a4)).normalize(); b2.copy(a1).addScaledVector(a4, l1 * c).addScaledVector(b1, l1 * s); b3.copy(a1).addScaledVector(a4, l); const k = V().copy(b2), e = V().copy(b3); q3.setFromUnitVectors(a2.sub(a1).normalize(), b2.sub(a1).normalize()); dreh(o1, q3, w); ort(u, a2); ort(h, a3); q3.setFromUnitVectors(a3.sub(a2).normalize(), (w >= 1 ? e.sub(a2) : e.sub(a2)).normalize()); dreh(u, q3, w); return k;
      }
      /* Achsen der Haende: Finger, Handflaeche (aus den Fingerknochen gelesen) */
      function basis(v) {
        if (v.bogenHand !== undefined) return v.bogenHand; const kn = v.knochen, H = {}; for (const s of ['left', 'right']) { const m = kn[s + 'handmiddle1'], z = kn[s + 'handindex1'], k = kn[s + 'handpinky1']; if (!m || !z || !k) return v.bogenHand = null; const fi = m.position.clone().normalize(), da = z.position.clone().sub(k.position); da.addScaledVector(fi, -da.dot(fi)).normalize(); const fl = s === 'left' ? V().crossVectors(fi, da) : V().crossVectors(da, fi); m4.makeBasis(s === 'left' ? fi : da, s === 'left' ? da : fi, fl); H[s] = { fi, da, fl, q: Qn().setFromRotationMatrix(m4).invert(), l: m.position.length() }; }
        return v.bogenHand = H;
      }
      function hand(kn, H, s, fi, fl, w) { if (w <= .001) return; const p = V().copy(fl).addScaledVector(fi, -fl.dot(fi)).normalize(), d = s === 'left' ? V().crossVectors(p, fi) : V().crossVectors(fi, p); m4.makeBasis(s === 'left' ? fi : d, s === 'left' ? d : fi, p); q3.setFromRotationMatrix(m4).multiply(H[s].q); setz(kn[s + 'hand'], q3, w); }
      /* Lage einer Hand in der Welt: Finger, Flaeche, Daumen */
      function lies(kn, H, s, fi, fl, da) { kn[s + 'hand'].getWorldQuaternion(q1); fi.copy(H[s].fi).applyQuaternion(q1); fl.copy(H[s].fl).applyQuaternion(q1); da.copy(H[s].da).applyQuaternion(q1); }

      /* ---- Auftraege von aussen ---- */
      /* Pfeil liegt sofort auf (fuer Schlaege, bei denen keine Zeit zum Greifen bleibt) */
      S.zwinge = function () { S.zh = 1; if (S.ph !== 'bereit') { S.ph = 'bereit'; S.t = 0; S.spann = 0; } };
      S.bereit = () => S.ph === 'bereit' && S.zh > .92;
      S.schuss = function (A) { S.auftrag = Object.assign({ d: .10, t: 0, kant: .20, halt: .32, eile: 1 }, A); S.halt = Math.max(S.halt, S.auftrag.halt + S.auftrag.d); return S.auftrag; };
      /* sofort loslassen, was gerade gespannt ist */
      S.los = function () { if (S.ph !== 'bereit') return false; S.ph = 'los'; S.t = 0; S.nach = 0; S.spann = 0; S.halt = Math.max(S.halt, .30); return true; };
      S.weg = function () { S.auftrag = null; S.halt = 0; S.spann = 0; };
      S.aus = function () { S.weg(); bogen.visible = auf.visible = false; S.zh = 0; S.wz = S.wb = 0; S.ph = 'leer'; };
      const ZEIT = { los: .085, greif: .125, auf: .150 };

      /* ======================= Je Bild =======================
         C: yaw Blick der Figur, pos Fusspunkt, ziel Weltpunkt, zielt haelt gespannt, spann 0..1,
            kampf Bogen in der Hand und Pfeil bereit, inHand nur in der Hand, tempo m/s, boden,
            frei nur festhalten (Salto, Hieb, Seil), quer Bogen ueber dem Kopf, dolch Pfeil in der Faust */
      const zuf = { r: V(), z: V(), g: V(), n: V(), f2: V(), l2: V(), o2: V() };
      S.bild = function (dt, v, C) {
        const kn = v && v.knochen; if (!kn || !kn.lefthand || !kn.righthand || !kn.spine2 || !kn.head || !kn.hips || C.aus) { bogen.visible = auf.visible = false; return; } const H = basis(v); if (!H) { bogen.visible = auf.visible = false; return; }
        S.vorher(); S.bildNr = (S.bildNr || 0) + 1; v.root.updateMatrixWorld(true); const A = S.auftrag; S.nach += dt; if (S.halt > 0) S.halt -= dt;
        F.set(Math.sin(C.yaw), 0, Math.cos(C.yaw)); L.set(Math.cos(C.yaw), 0, -Math.sin(C.yaw));
        const zielt = !C.frei && !!C.ziel && (C.zielt || !!A || S.halt > 0), hat = C.kampf || C.inHand || zielt || C.frei && C.inHand !== false || !!A;
        S.zh = klemm(S.zh + (hat ? dt / (A && A.eile > 2 ? .13 : A || C.zielt ? .20 : .30) : -dt / .42), 0, 1); if (C.sofort) S.zh = 1; S.wz = klemm(S.wz + (zielt && S.zh > .5 ? dt / .11 : -dt / .24), 0, 1); S.wb = klemm(S.wb + (C.kampf && !C.frei && C.boden && (C.tempo || 0) < 2.6 && S.zh > .7 ? dt / .22 : -dt / .14), 0, 1);

        /* ---- Die rechte Hand: loslassen, Koecher, auflegen ---- */
        const ei = (A && A.eile) || S.eile; S.t += dt * ei; if (S.ph === 'los' && S.t >= ZEIT.los) { S.ph = 'leer'; S.t = 0; } if (S.ph === 'leer' && !C.frei && !C.nachhalten && S.zh > .75 && (C.kampf || zielt)) { S.ph = 'greif'; S.t = 0; } if (S.ph === 'greif' && S.t >= ZEIT.greif) { S.ph = 'auf'; S.t = 0; } if (S.ph === 'auf' && S.t >= ZEIT.auf) { S.ph = 'bereit'; S.t = 0; }
        if (!hat && S.zh < .7 || C.frei) { if (S.ph !== 'los') { S.ph = 'leer'; S.t = 0; } }
        if (S.ph === 'bereit') { const soll = A ? glatt(A.t / A.d) * (A.zug || 1) : C.zielt ? klemm(C.spann === undefined ? 1 : C.spann, 0, 1) : 0; S.spann = A ? Math.max(S.spann, soll) : S.spann + (soll - S.spann) * (1 - Math.exp(-dt * 30)); if (A && S.wz > .55) A.t += dt; } else if (S.ph !== 'los') S.spann = 0;

        const w = glatt(S.wz), wb = glatt(S.wb) * (1 - w), wa = Math.max(w, glatt(S.wb)), u1 = kn.neck || kn.head;
        /* ---- Richtung ---- */
        if (C.ziel) { ort(kn.leftarm, a1); ort(kn.rightarm, a2); a1.add(a2).multiplyScalar(.5); a2.copy(C.ziel).sub(a1); if (a2.lengthSq() > .04) S.richt.lerp(a2.normalize(), S.neu ? 1 : 1 - Math.exp(-dt * (S.wz > .9 ? 26 : 60))).normalize(); S.neu = false; }
        if (S.wz <= 0) { S.richt.copy(F); S.neu = true; }
        f.copy(S.richt); if (Math.abs(f.y) > .985) { f.y = Math.sign(f.y) * .985; f.x += F.x * .1; f.z += F.z * .1; f.normalize(); } li.crossVectors(HOCH, f).normalize(); ob.crossVectors(f, li);

        /* ---- Rumpf: aufrichten, seitlich eindrehen, in die Schusslinie neigen ---- */
        const ruecken = [kn.spine, kn.spine1, kn.spine2].filter(Boolean);
        if (wa > .001 && !C.frei && !C.nurArme) {
          kn.head.getWorldQuaternion(kopf0); if (kn.neck) kn.neck.getWorldQuaternion(nack0);
          if (C.boden && (C.tempo || 0) < 1.2 && C.beine !== false) S.bein = klemm(S.bein + dt / .18, 0, 1); else S.bein = klemm(S.bein - dt / .16, 0, 1);
          const beinW = glatt(S.bein) * Math.max(w, wb * .8); if (beinW > .01) stand(kn, C, beinW, w);
          ort(kn.hips, a1); ort(u1, a2); a3.copy(a2).sub(a1).normalize(); a4.copy(HOCH).applyAxisAngle(li, -Math.asin(klemm(f.y, -.95, .95)) * .42 * w).addScaledVector(F, .05 * wb).normalize(); q3.setFromUnitVectors(a3, a4); const q = Qn().slerp(q3, .86 * wa); verteilt(ruecken, q);
          ort(kn.leftarm, a1); ort(kn.rightarm, a2); a1.sub(a2); /* Schulterlinie, zeigt nach links */ const ist = Math.atan2(a1.x, a1.z), zs = Math.atan2(f.x, f.z) + (Math.PI / 2 - 1.22), bs = C.yaw + Math.PI / 2 - .62, dA = kreis(zs - ist), dB = kreis(bs - ist), wi = klemm(w > .001 ? dA * w + dB * wb : dB * wb, -1.75, 1.75); verteilt(ruecken, Qn().setFromAxisAngle(HOCH, wi));
          if (w > .001 && Math.abs(f.y) > .03) verteilt(ruecken, Qn().setFromAxisAngle(li, -Math.asin(klemm(f.y, -.95, .95)) * .50 * w));
          /* Der Kopf bleibt beim Ziel */ const ky = Math.atan2(f.x, f.z) - C.yaw, zq = Qn().setFromAxisAngle(HOCH, kreis(ky) * w); zq.premultiply(Qn().setFromAxisAngle(li, -Math.asin(klemm(f.y, -.95, .95)) * .75 * w)); if (kn.neck) setz(kn.neck, Qn().copy(zq).multiply(nack0), .5 * wa); zq.multiply(kopf0); setz(kn.head, zq, wa);
        } else S.bein = Math.max(0, S.bein - dt / .16);

        /* ---- Linker Arm ---- */
        const greifB = S.zh < .5 ? glatt(S.zh / .38) : 1 - glatt((S.zh - .5) / .34); // zum Ruecken und zurueck
        ort(kn.leftarm, D); const kant = S.kant += ((A ? A.kant : C.kant === undefined ? .20 : C.kant) - S.kant) * (1 - Math.exp(-dt * 20));
        const ruck = S.nach < .5 ? Math.sin(Math.min(1, S.nach / .34) * Math.PI) * Math.exp(-S.nach * 4) : 0, Hl = H.left, Hr = H.right;
        ort(kn.leftarm, a1); ort(kn.leftforearm, a2); ort(kn.lefthand, a3); const reich = (a1.distanceTo(a2) + a2.distanceTo(a3)), nLang = .105;
        let zugMax = .42;
        if (!C.frei && wa > .001) {
          /* Haltung im Ziel: Mundwinkel, Pfeil und Bogenhand liegen auf einer Linie */
          ort(kn.head, zuf.z); zuf.z.addScaledVector(ob, .006).addScaledVector(f, .115).addScaledVector(li, -.086); const co = Math.cos(kant), si = Math.sin(kant); pL.copy(li).multiplyScalar(-co).addScaledVector(ob, -si);
          a1.copy(zuf.z).addScaledVector(f, -.078).addScaledVector(pL, -.026).sub(D); const df = a1.dot(f), R = reich * .988, wu = df * df - a1.lengthSq() + R * R, lang = -df + Math.sqrt(Math.max(.02, wu)); G.copy(zuf.z).addScaledVector(f, lang + .015 * ruck); zugMax = klemm(lang - RUHE, .22, NOCKE - RUHE - .05); zuf.f2.copy(f); if (ruck > 0) zuf.f2.applyAxisAngle(li, .30 * ruck).normalize();
          /* Bereit: Bogen tief vor dem Koerper, Pfeil liegt auf und zeigt schraeg nach unten */
          if (wb > .001 || w < 1) { const at = Math.sin((S.zeit = (S.zeit || 0) + dt) * 1.9) * .008; a2.copy(D).addScaledVector(F, .31).addScaledVector(HOCH, -.36 + at).addScaledVector(L, -.05); a3.copy(F).multiplyScalar(.80).addScaledVector(HOCH, -.50).addScaledVector(L, .22).normalize(); a4.copy(L).multiplyScalar(-Math.cos(.95)).addScaledVector(HOCH, -Math.sin(.95)); const m = w; G.lerpVectors(a2, G.clone(), m); zuf.f2.lerpVectors(a3, zuf.f2.clone(), m).normalize(); pL.lerpVectors(a4, pL.clone(), m).normalize(); }
          pL.addScaledVector(zuf.f2, -pL.dot(zuf.f2)).normalize(); a4.copy(G).addScaledVector(zuf.f2, -.078).addScaledVector(pL, -.026); a3.copy(HOCH).multiplyScalar(-1).addScaledVector(li, .45); const wl = wa * (1 - greifB * (S.zh < 1 ? 1 : 0)); glied(kn.leftarm, kn.leftforearm, kn.lefthand, a4.clone(), a3.clone(), wl); hand(kn, H, 'left', zuf.f2, pL, wl);
        } else if (!C.frei && S.zh > .5) {
          /* Unterwegs: Bogen locker an der Seite, der Arm schwingt halb mit */
          const wl = .72 * glatt((S.zh - .5) / .4), sw = a3.sub(D).dot(F); a4.copy(D).addScaledVector(F, .10 + .45 * sw).addScaledVector(HOCH, -reich * .86).addScaledVector(L, .13); glied(kn.leftarm, kn.leftforearm, kn.lefthand, a4.clone(), a2.copy(F).multiplyScalar(-1).addScaledVector(L, .5).clone(), wl); a3.copy(F).multiplyScalar(.42).addScaledVector(HOCH, -.88).addScaledVector(L, .10).normalize(); hand(kn, H, 'left', a3.clone(), a4.copy(L).multiplyScalar(-1).addScaledVector(F, .18).clone(), wl);
        }
        if (greifB > .01 && S.zh > 0 && S.zh < 1 && !C.frei) { ort(u1, a1); ort(kn.hips, a2); a2.sub(a1).normalize().multiplyScalar(-1); a4.copy(a1).addScaledVector(L, .15).addScaledVector(a2, .13).addScaledVector(F, -.12); glied(kn.leftarm, kn.leftforearm, kn.lefthand, a4.clone(), a3.copy(L).addScaledVector(HOCH, .9).addScaledVector(F, .3).clone(), greifB); }
        folge(kn, 'left', dt);
        if (S.zh > .4) v.handForm?.('L','bogen',null,null,.98);

        /* ---- Bogen: in der Hand starr mit ihr verbunden, sonst flach auf dem Ruecken ---- */
        bogen.visible = true; const wo = zuf.g; lies(kn, H, 'left', a1, a2, a3); ort(kn.lefthand, wo).addScaledVector(a1, .078).addScaledVector(a2, .026); m4.makeBasis(V().crossVectors(a3, a1), a3, a1); q3.setFromRotationMatrix(m4); const qH = q3.clone();
        if (C.quer) { ort(kn.lefthand, a1); ort(kn.righthand, a2); wo.copy(a1).add(a2).multiplyScalar(.5).addScaledVector(HOCH, .05); a3.copy(a1).sub(a2).normalize(); a4.copy(HOCH).multiplyScalar(-1).addScaledVector(a3, a3.y).normalize(); m4.makeBasis(V().crossVectors(a3, a4), a3, a4); qH.setFromRotationMatrix(m4); }
        if (S.zh < .82) { ort(kn.spine2, a1); ort(kn.hips, a2); const auf_ = V().copy(ort(u1, a3)).sub(a2).normalize(); ort(kn.leftarm, a3); ort(kn.rightarm, a4); const lk = a3.sub(a4).normalize(), hi = V().crossVectors(auf_, lk).normalize(); const br = V().copy(a1).addScaledVector(hi, .205).addScaledVector(auf_, .02).addScaledVector(lk, -.015), yb = V().copy(auf_).addScaledVector(lk, .60).normalize(), zb = V().crossVectors(yb, hi).normalize(); m4.makeBasis(V().crossVectors(yb, zb), yb, zb); q3.setFromRotationMatrix(m4); const u = S.zh < .42 ? 0 : glatt((S.zh - .42) / .40); bogen.position.lerpVectors(br, wo, u); if (u > 0 && u < 1) bogen.position.addScaledVector(HOCH, Math.sin(u * Math.PI) * .16); bogen.quaternion.copy(q3).slerp(qH, u); } else { bogen.position.copy(wo); bogen.quaternion.copy(qH); }
        S.griff.copy(bogen.position); zuf.f2.set(0, 0, 1).applyQuaternion(bogen.quaternion); zuf.o2.set(0, 1, 0).applyQuaternion(bogen.quaternion); zuf.l2.set(1, 0, 0).applyQuaternion(bogen.quaternion);

        /* ---- Rechter Arm und Pfeil ---- */
        const zug = S.ph === 'los' ? 0 : S.spann * zugMax; auf.visible = false; bogen.userData.sehne(zug, S.nach < .35 ? Math.sin(S.nach * 150) * .012 * Math.exp(-S.nach * 13) : 0);
        N.copy(bogen.position).addScaledVector(zuf.f2, -RUHE - zug).addScaledVector(zuf.o2, .012);
        if(S.ph==='bereit' && w>.7){
          // Mittelpunkt des sichtbaren Pfeils vor der Freigabe merken.
          (v.pfeilStart||(v.pfeilStart=V())).copy(N).addScaledVector(zuf.f2,.4115);
        } const wr = C.frei ? 0 : Math.max(w, wb) * glatt((S.zh - .75) / .2);
        if (wr > .001) {
          pR.copy(zuf.l2).multiplyScalar(1); /* Handflaeche der Zughand zeigt zur Sehne hin nach innen */ const Wn = V().copy(N).addScaledVector(zuf.f2, -nLang).addScaledVector(pR, -.010);
          ort(kn.rightarm, a1); ort(kn.hips, a2); const cu = V().copy(ort(u1, a3)).sub(a2).normalize(), cl = V().copy(ort(kn.leftarm, a3)).sub(a1).normalize(), ch = V().crossVectors(cu, cl).normalize(); // Koerper: hoch, links, hinten
          const K = V().copy(a1).addScaledVector(cu, .235).addScaledVector(ch, .055).addScaledVector(cl, .015), ziel = V(), fi = V(), po = V().copy(cl).multiplyScalar(-1).addScaledVector(HOCH, .30 + .25 * w).addScaledVector(zuf.f2, -.35); let faust = .52, bogenweg = 0;
          const fK = V().copy(ch).multiplyScalar(.75).addScaledVector(cu, -.55).normalize(), Wl = V().copy(Wn).addScaledVector(f, -(S.zugAlt || 0) - .10).addScaledVector(cl, -.10).addScaledVector(HOCH, .02);
          if (S.ph === 'bereit') { ziel.copy(Wn); fi.copy(zuf.f2); S.zugAlt = zug; }
          else if (S.ph === 'los') { const u = glatt(S.t / ZEIT.los); ziel.copy(Wn).addScaledVector(f, -(S.zugAlt || 0)).lerp(Wl, u); fi.copy(zuf.f2).lerp(ob, .35 * u).normalize(); faust = .52 - .40 * u; }
          else if (S.ph === 'greif') { const u = glatt(S.t / ZEIT.greif); ziel.lerpVectors(Wl, K, u).addScaledVector(cl, -.10 * Math.sin(u * Math.PI)).addScaledVector(cu, .06 * Math.sin(u * Math.PI)); fi.copy(ob).lerp(fK, u).normalize(); po.lerp(V().copy(cl).multiplyScalar(-.7).addScaledVector(cu, .9).addScaledVector(ch, -.35), u); faust = .15 + .30 * u; }
          else if (S.ph === 'auf') { const u = glatt(S.t / ZEIT.auf); ziel.lerpVectors(K, Wn, u).addScaledVector(cl, -.20 * Math.sin(u * Math.PI)).addScaledVector(ch, -.10 * Math.sin(u * Math.PI)); fi.copy(fK).lerp(zuf.f2, Math.min(1, u * 1.3)).normalize(); po.lerp(V().copy(cl).multiplyScalar(-.7).addScaledVector(cu, .9), 1 - u); bogenweg = 1 - u; }
          else { ziel.copy(ort(kn.righthand, a2)); fi.copy(zuf.f2); faust = .3; }
          if (S.ph !== 'leer') { glied(kn.rightarm, kn.rightforearm, kn.righthand, ziel, po, wr); // Die Zughand folgt dem Unterarm, nur die Finger haken in die Sehne ein.
            if (S.ph==='bereit') {
              const arm=ort(kn.righthand,a2).clone().sub(ort(kn.rightforearm,a1)).normalize();
              const d=klemm(arm.dot(fi),-1,1);
              if(d<.97) {
                fi.lerp(arm,klemm(1-.24/Math.acos(d),0,.84)*w).normalize();
                const haken=N.clone().addScaledVector(fi,-nLang).addScaledVector(pR,-.010);
                glied(kn.rightarm,kn.rightforearm,kn.righthand,haken,po,wr);
              }
            }
            hand(kn, H, 'right', fi, V().copy(pR).lerp(cl, bogenweg).normalize(), wr);
            if(S.ph==='bereit'){
              v.handForm?.('R','zug',null,null,.98);
              // Die Nocke gehört zwischen die zwei Fingerhaken. Nur den Restfehler
              // nach der ersten IK korrigieren, dabei nie den Unterarm verlängern.
              if(wr>.6 && kn.righthandindex2 && kn.righthandmiddle2){
                const punkt=ort(kn.righthandindex2,V()).lerp(ort(kn.righthandmiddle2,V()),.5);
                const korrektur=V().subVectors(N,punkt).clampLength(0,.039).multiplyScalar(glatt((wr-.6)/.4));
                const neu=ort(kn.righthand,V()).add(korrektur);
                glied(kn.rightarm,kn.rightforearm,kn.righthand,neu,po,wr);
                hand(kn,H,'right',fi,V().copy(pR).normalize(),wr);
              }
            }
            else if(S.ph==='los'&&v.handForm){
              const frei=glatt(S.t/.071);
              v.handForm('R','zug',null,null,1-frei);
              v.handForm('R','locker',null,null,frei);
            }
            else if(v.faust)v.faust('R',faust); }
          folge(kn, 'right', dt);
          if (S.ph === 'bereit' || S.ph === 'auf') {
            auf.visible = true; if (S.ph === 'bereit' && wr > .9) { auf.quaternion.setFromUnitVectors(HOCH, zuf.f2); auf.position.copy(N).addScaledVector(zuf.f2, NOCKE); }
            else { lies(kn, H, 'right', a1, a2, a3); const h = V().copy(ort(kn.righthand, a4)).addScaledVector(a1, nLang).addScaledVector(a2, .010), u = S.ph === 'auf' ? glatt((S.t / ZEIT.auf - .15) / .85) : 1, r0 = V().copy(cu).multiplyScalar(-.92).addScaledVector(ch, .28).addScaledVector(cl, .28).normalize(); q3.setFromUnitVectors(HOCH, r0); auf.quaternion.copy(q3).slerp(q2.setFromUnitVectors(HOCH, zuf.f2), u); r0.copy(HOCH).applyQuaternion(auf.quaternion); auf.position.copy(h).addScaledVector(r0, NOCKE); }
          }
        } else folge(kn, 'right', dt);
        if (C.dolch && kn.righthand) { lies(kn, H, 'right', a1, a2, a3); auf.visible = true; a4.copy(a3).multiplyScalar(-1).addScaledVector(a1, .25).normalize(); auf.quaternion.setFromUnitVectors(HOCH, a4); auf.position.copy(ort(kn.righthand, b1)).addScaledVector(a1, .08).addScaledVector(a2, .025).addScaledVector(a4, .42); if (v.faust) v.faust('R', .92); }
        S.zugMax = zugMax; fertig();
        /* ---- Der Pfeil geht ---- */
        if (A && S.ph === 'bereit' && A.t >= A.d) { S.auftrag = null; const h = V().copy(bogen.position).addScaledVector(zuf.f2, .06); S.ph = 'los'; S.t = 0; S.nach = 0; S.spann = 0; S.halt = Math.max(S.halt, A.halt); auf.visible = false; if (A.fn) A.fn(h, zuf.f2.clone()); }
      };
      const kreis = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      /* Schuetzenstand: linker Fuss zum Ziel, rechter zurueck, Becken halb eingedreht */
      function stand(kn, C, w, wz) {
        if (!kn.leftfoot || !kn.rightfoot || !kn.leftleg) return; const yaw = C.yaw + kreis(Math.atan2(f.x, f.z) - C.yaw) * wz, vor = V(Math.sin(yaw), 0, Math.cos(yaw)), qu = V(Math.cos(yaw), 0, -Math.sin(yaw)), P = {}; for (const s of ['left', 'right']) { const fu = kn[s + 'foot'], p = ort(fu, V()), z = fu.getWorldQuaternion(Qn()); P[s] = { p, q: z }; }
        const hip = kn.hips; hp.b = hip; hp.vor.copy(hip.position); fass(hip); const mitte = ort(hip, V()), bein = ort(kn.leftupleg, a1).distanceTo(ort(kn.leftleg, a2)) + a2.distanceTo(ort(kn.leftfoot, a3)), hoch = C.pos.y + .10 + Math.sqrt(Math.max(.2, bein * bein * .965 - .075)) + (mitte.y - a1.y);
        dreh(hip, Qn().setFromAxisAngle(HOCH, -.50 * w)); mitte.x += (C.pos.x - .02 * vor.x - mitte.x) * w * .8; mitte.z += (C.pos.z - .02 * vor.z - mitte.z) * w * .8; if (Math.abs(hoch - mitte.y) < .5) mitte.y += (hoch - mitte.y) * w; hip.position.copy(hip.parent.worldToLocal(mitte)); hip.updateMatrixWorld(true);
        for (const s of ['left', 'right']) { const i = s === 'left' ? 1 : -1, r = P[s], z = V(C.pos.x, r.p.y, C.pos.z).addScaledVector(vor, i > 0 ? .25 : -.27).addScaledVector(qu, i * .075), b = C.bodenY ? C.bodenY(z.x, z.z, C.pos.y) : C.pos.y; z.y = r.p.y * 0 + Math.max(b + .092, r.p.y - .06); if (Math.abs(b - C.pos.y) > .4) z.y = r.p.y; const p = r.p.lerp(z, w); glied(kn[s + 'upleg'], kn[s + 'leg'], kn[s + 'foot'], p, V().copy(vor).addScaledVector(qu, i > 0 ? .10 : -.55), 1); const q = Qn().setFromAxisAngle(HOCH, (i > 0 ? -.18 : -1.05) * w).multiply(r.q); setz(kn[s + 'foot'], q, 1); }
      }
      return S;
    };
    return window.CITY_BOGEN.eins = B;
  };
})();
