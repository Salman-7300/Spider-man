/* ========================= K.O. mit Koerperphysik =========================
   Wer besiegt ist, spielt keine Fallbewegung mehr ab: Sein Koerper wird zu
   sechzehn Punkten, die durch Knochenlaengen verbunden sind und fallen,
   anstossen, rutschen und liegen bleiben. Jeder Sturz beginnt in der
   Haltung und mit dem Schwung, die der Gegner im Moment des Treffers hatte,
   und sieht deshalb jedes Mal anders aus.
   window.CITY_STURZ(THREE, { boden, waende })
     boden(x, z, y)       Hoehe unter dem Punkt
     waende(x, z, r)      Kaesten in der Naehe {x0,x1,z0,z1,y0,h}
     -> { start(knochen, wurzel, o), schritt(S, dt), zahl }                 */
(function () {
  'use strict';
  window.CITY_STURZ = function (T, o) {
    const V = () => new T.Vector3(), Q = () => new T.Quaternion();
    const NAMEN = ['hips', 'spine2', 'neck', 'head', 'leftarm', 'leftforearm', 'lefthand', 'rightarm', 'rightforearm', 'righthand', 'leftupleg', 'leftleg', 'leftfoot', 'rightupleg', 'rightleg', 'rightfoot'];
    const DICK = [.12, .13, .07, .11, .08, .05, .045, .08, .05, .045, .10, .065, .06, .10, .065, .06], N = NAMEN.length;
    const MASSE = [1.6, 1.7, 1, .9, 1, .6, .4, 1, .6, .4, 1.2, .8, .6, 1.2, .8, .6];
    /* a, b, Haerte (1 = Knochen), Art: 0 fest, -1 nur Mindestabstand, 1 anfangs fest, dann locker */
    const BAND = [[0, 1, .9, 0], [1, 2, 1, 0], [2, 3, 1, 0], [1, 4, 1, 0], [1, 7, 1, 0], [4, 7, 1, 0], [2, 4, 1, 0], [2, 7, 1, 0], [0, 10, 1, 0], [0, 13, 1, 0], [10, 13, 1, 0], [4, 10, .35, 0], [7, 13, .35, 0], [4, 13, .35, 0], [7, 10, .35, 0], [1, 10, .5, 0], [1, 13, .5, 0], [0, 2, .4, 0],
      [4, 5, 1, 0], [5, 6, 1, 0], [7, 8, 1, 0], [8, 9, 1, 0], [10, 11, 1, 0], [11, 12, 1, 0], [13, 14, 1, 0], [14, 15, 1, 0], [3, 1, .7, 0], [3, 4, .25, -1], [3, 7, .25, -1],
      [4, 6, .35, 1], [7, 9, .35, 1], [10, 12, .5, 1], [13, 15, .5, 1], [11, 14, .4, -2], [12, 15, .3, -2], [6, 0, .3, -3], [9, 0, .3, -3], [3, 0, .6, -1]];
    let saat = 97; const zf = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
    const a1 = V(), a2 = V(), a3 = V(), a4 = V(), m1 = new T.Matrix4(), q1 = Q(), q2 = Q(), q3 = Q(), eins = new T.Vector3(1, 1, 1);
    const aus = { zahl: 0 };

    function basis(ziel, hoch, quer) { a1.copy(hoch).normalize(); a2.copy(quer).addScaledVector(a1, -quer.dot(a1)).normalize(); a3.crossVectors(a2, a1).normalize(); m1.makeBasis(a2, a1, a3); return ziel.setFromRotationMatrix(m1); }

    /* wucht: { x, z, hoch, stoss, art } - Richtung, Hub, Staerke und wo es trifft */
    aus.start = function (kn, wurzel, w) {
      for (const n of NAMEN) if (!kn[n]) return null;
      wurzel.updateMatrixWorld(true);
      const S = { kn, wurzel, t: 0, ruhe: 0, still: false, p: [], v: [], alt: [], boden: new Float32Array(N), q0: {}, d0: {}, L: [], waende: null, wt: 0, hin: V(), blick: w.blick || 0 };
      /* 3.13: Vorn ist da, wo der Koerper hinzeigt, auch wenn er gerade gekippt in der Luft haengt. Mit der
         waagerechten Blickrichtung sperrten Knie und Ellenbogen dann falsch herum und schleuderten ihn weg. */
      if (wurzel.getWorldQuaternion) { const g = V().set(0, 0, 1).applyQuaternion(wurzel.getWorldQuaternion(Q())); if (Math.abs(g.y) > .30 && Number.isFinite(g.x)) S.vornStart = g; }
      for (let i = 0; i < N; i++) { S.p.push(kn[NAMEN[i]].getWorldPosition(V())); S.v.push(V()); S.alt.push(V()); }
      /* der Kopfpunkt liegt am Schaedel, nicht am Halsansatz */
      const kopf = S.p[3]; a4.subVectors(kopf, S.p[2]); S.kopfLang = a4.length(); kopf.addScaledVector(a4.lengthSq() > 1e-6 ? a4.normalize() : a4.set(0, 1, 0), .11);
      S.masz = Math.max(.6, S.p[0].distanceTo(S.p[1]) / .30);
      for (const n of ['hips', 'spine', 'spine1', 'spine2', 'neck', 'head', 'leftshoulder', 'rightshoulder', 'leftarm', 'leftforearm', 'lefthand', 'rightarm', 'rightforearm', 'righthand', 'leftupleg', 'leftleg', 'leftfoot', 'rightupleg', 'rightleg', 'rightfoot']) if (kn[n]) S.q0[n] = kn[n].getWorldQuaternion(Q());
      for (const [a, b] of [[2, 3], [4, 5], [5, 6], [7, 8], [8, 9], [10, 11], [11, 12], [13, 14], [14, 15]]) S.d0[a] = V().subVectors(S.p[b], S.p[a]).normalize();
      S.b0 = basis(Q(), a4.subVectors(S.p[1], S.p[0]).clone(), V().subVectors(S.p[13], S.p[10])).invert(); S.b1 = basis(Q(), V().subVectors(S.p[2], S.p[0]), V().subVectors(S.p[7], S.p[4])).invert();
      for (const [a, b, , art] of BAND) { const d = S.p[a].distanceTo(S.p[b]); S.L.push(art === -1 ? d * .72 : art === -2 ? .13 * S.masz : art === -3 ? .17 * S.masz : d); }
      /* ---- Schwung ----
         Grundbewegung fuer alle, dazu ein Stoss an der getroffenen Stelle
         und eine Drehung. Kleine Zufaelle halten zwei gleiche Treffer
         auseinander. */
      const s = w.stoss * (.85 + .3 * zf()), h = w.hoch * (.85 + .3 * zf()), qx = -w.z, qz = w.x, seite = w.seite || (zf() < .5 ? -1 : 1);
      const ORT = { kopf: [.9, 1.0, 1.1, 1.75, .9, -.25], brust: [.8, 1.35, 1.2, .8, 1.1, .1], bauch: [1.5, .9, .6, .3, .6, .5], beine: [.5, .1, -.1, -.35, 0, 1.9], alle: [1, 1, 1, 1, 1, 1] }[w.art] || [1, 1.1, 1.1, 1, 1, .5];
      const zu = [0, 1, 2, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5], mitte = S.p[0];
      const dreh = (w.dreh === undefined ? (zf() - .5) * 3 : w.dreh * (.8 + .4 * zf()));
      for (let i = 0; i < N; i++) {
        const f = ORT[zu[i]], v = S.v[i]; v.set(w.vx + w.x * s * f, w.vy + h * (.7 + .3 * f), w.vz + w.z * s * f);
        a4.subVectors(S.p[i], mitte); v.x += dreh * a4.z; v.z -= dreh * a4.x;                      // um die Hochachse
        const k = i > 3 && i < 10 ? 1.1 : .4; v.x += (zf() - .5) * k + qx * seite * .3 * zf(); v.y += (zf() - .4) * k; v.z += (zf() - .5) * k + qz * seite * .3 * zf();
      }
      /* Beginnt der Sturz schon im Boden (Schulterwurf), hebt ihn das Herausschieben
         sonst wie eine Feder in die Luft. */
      let tief = 0; for (let i = 0; i < N; i++) { const b = o.boden(S.p[i].x, S.p[i].z, S.p[i].y + .6); if (b !== null && b !== undefined) tief = Math.max(tief, b + DICK[i] * S.masz + .01 - S.p[i].y); }
      if (tief > 0 && tief < .8) for (const p of S.p) p.y += tief; S.hochMax = w.hochMax === undefined ? 26 : w.hochMax;
      if (w.ko244 && globalThis.CITY_PHYSIK237?.welt?.sturz244) {
        try {
          S.aktiv246=!!w.aktiv246;
          S.rig244=globalThis.CITY_PHYSIK237.welt.sturz244(T,S,o);
          S.rapier244=true;
        } catch(e) { console.warn('Sturz mit Punktmodell',e); }
      }
      aus.zahl++; return S;
    };

    function kaesten(S) { const c = S.p[0]; S.waende = o.waende ? o.waende(c.x, c.z, 3.2) : []; }
    aus.schritt = function (S, dt) {
      if (S.still) return false;
      dt = Math.min(dt, .05); S.t += dt; S.wt -= dt; if (S.wt <= 0) { S.wt = .12; kaesten(S); }
      for (let i = 0; i < N; i++) { const b = o.boden(S.p[i].x, S.p[i].z, S.p[i].y + .35); S.boden[i] = b === null || b === undefined ? -1e3 : b; }
      const n = Math.max(1, Math.ceil(dt / .0085)), h = dt / n, spann = Math.max(0, 1 - S.t / .42); let tempo = 0;
      if(S.rig244){
        let ok=false;
        try { ok=S.rig244.step(dt); } catch(e) { console.warn('Sturz mit Punktmodell',e); }
        if(!ok){ S.rig244.ende(); S.rig244=null; S.rapier244=false; }
      }
      if(!S.rig244)for (let k = 0; k < n; k++) {
        for (let i = 0; i < N; i++) { const p = S.p[i], v = S.v[i]; v.y -= 17.5 * h; v.multiplyScalar(1 - .35 * h); const l = v.length(); if (l > 26) v.multiplyScalar(26 / l); S.alt[i].copy(p); p.addScaledVector(v, h); }
        for (let r = 0; r < 7; r++) {
          for (let j = 0; j < BAND.length; j++) {
            const [a, b, hart, art] = BAND[j], A = S.p[a], B = S.p[b], L = S.L[j]; a4.subVectors(B, A); const d = a4.length() || 1e-5; let st = hart;
            if (art < 0) { if (d >= L) continue; } else if (art === 1) { if (d > L * .55 && d < L) { st = hart * .30 * spann; if (st < .01) continue; } else if (d < L * .55) { a4.multiplyScalar(1); const c = (d - L * .55) / d * .4, wa = MASSE[b] / (MASSE[a] + MASSE[b]); A.addScaledVector(a4, c * wa); B.addScaledVector(a4, -c * (1 - wa)); continue; } else continue; }
            const c = (d - L) / d * st, wa = MASSE[b] / (MASSE[a] + MASSE[b]); A.addScaledVector(a4, c * wa); B.addScaledVector(a4, -c * (1 - wa));
          }
          gelenke(S);
          for (let i = 0; i < N; i++) stoss(S, i, r === 6);
        }
        for (let i = 0; i < N; i++) {
          const v = S.v[i]; v.subVectors(S.p[i], S.alt[i]).multiplyScalar(1 / h); if (S.t < .35 && v.y > S.hochMax) v.y = S.hochMax;
          if (S.p[i].y <= S.boden[i] + DICK[i] * S.masz + .006) { const rb = Math.exp(-h * (i === 3 || i < 2 ? 13 : 9)); v.x *= rb; v.z *= rb; if (v.y > 0) v.y *= .6; }
        }
      }
      for (let i = 0; i < N; i++) tempo = Math.max(tempo, S.v[i].length());
      /* erster Bodenkontakt von Ruecken oder Huefte: fuer Staub und Ton */
      let auf = 0; if (!S.auf && (S.p[0].y < S.boden[0] + .2 || S.p[1].y < S.boden[1] + .2)) { S.auf = true; auf = 1; }
      S.ruhe = tempo < .35 ? S.ruhe + dt : 0; if (S.ruhe > .3 || S.t > 4) S.still = true;
      zeigen(S);
      if(S.still && S.rig244){ S.rig244.ende(); S.rig244=null; }
      return auf ? 'auf' : true;
    };
    /* Knie beugen nach vorn, Ellbogen nach hinten - sonst knicken sie falsch. */
    function gelenke(S) {
      const P = S.p; a1.subVectors(P[1], P[0]); a2.subVectors(P[13], P[10]); a3.crossVectors(a2, a1).normalize();          // vorn am Becken
      const vz = S.vz || (S.vz = Math.sign(a3.dot(vornVon(S))) || 1); a3.multiplyScalar(vz);
      for (const [h, k, f] of [[10, 11, 12], [13, 14, 15]]) { a4.addVectors(P[h], P[f]).multiplyScalar(.5); const d = (P[k].x - a4.x) * a3.x + (P[k].y - a4.y) * a3.y + (P[k].z - a4.z) * a3.z; if (d < .015) { const c = (.015 - d) * .35; P[k].addScaledVector(a3, c); P[h].addScaledVector(a3, -c * .4); P[f].addScaledVector(a3, -c * .6); } }
      for (const [s, e, h] of [[4, 5, 6], [7, 8, 9]]) { a4.addVectors(P[s], P[h]).multiplyScalar(.5); const d = (P[e].x - a4.x) * a3.x + (P[e].y - a4.y) * a3.y + (P[e].z - a4.z) * a3.z; if (d > .02) { const c = (d - .02) * .25; P[e].addScaledVector(a3, -c); P[h].addScaledVector(a3, c * .7); } }
    }
    function vornVon(S) { return S.vornStart || (S.vornStart = V().set(Math.sin(S.blick || 0), 0, Math.cos(S.blick || 0))); }
    function stoss(S, i) {
      const p = S.p[i], r = DICK[i] * S.masz, b = S.boden[i] + r; if (p.y < b) p.y = b;
      for (const c of S.waende) {
        const y0 = c.y0 || 0; if (p.y > c.h || p.y < y0 - .1 || p.x < c.x0 - r || p.x > c.x1 + r || p.z < c.z0 - r || p.z > c.z1 + r) continue;
        const l = p.x - c.x0 + r, re = c.x1 + r - p.x, u = p.z - c.z0 + r, v = c.z1 + r - p.z, ob = c.h - p.y, m = Math.min(l, re, u, v);
        if (ob < m && ob < .35) { p.y = c.h; continue; }                                  // liegt obenauf
        if (m === l) p.x = c.x0 - r; else if (m === re) p.x = c.x1 + r; else if (m === u) p.z = c.z0 - r; else p.z = c.z1 + r;
      }
    }

    /* ---- Punkte zurueck auf die Knochen ---- */
    const W = {}; for (const n of ['hips', 'spine', 'spine1', 'spine2', 'neck', 'head', 'leftshoulder', 'rightshoulder', 'leftarm', 'leftforearm', 'lefthand', 'rightarm', 'rightforearm', 'righthand', 'leftupleg', 'leftleg', 'leftfoot', 'rightupleg', 'rightleg', 'rightfoot', '_eltern']) W[n] = Q();
    const rH = Q(), rB = Q(), rK = Q(), d1 = V(), d2 = V(), tmp = V();
    function richte(ziel, eltern, S, a, b) { d1.copy(S.d0[a]).applyQuaternion(eltern); d2.subVectors(S.p[b], S.p[a]).normalize(); q3.setFromUnitVectors(d1, d2); return ziel.multiplyQuaternions(q3, eltern); }
    function setze(S, name, r) {
      const k = S.kn[name]; if (!k || !S.q0[name]) return; W[name].multiplyQuaternions(r, S.q0[name]);
      const e = k.parent, en = S.elternName || (S.elternName = {}); if (en[name] === undefined) { en[name] = ''; for (const n in S.q0) if (S.kn[n] === e) en[name] = n; }
      if (en[name]) q1.copy(W[en[name]]); else e.getWorldQuaternion(q1);
      k.quaternion.multiplyQuaternions(q1.invert(), W[name]);
    }
    function zeigen(S) {
      const P = S.p;
      if(S.rig244){
        const {rot,links}=S.rig244,hu=S.kn.hips;
        hu.parent.updateWorldMatrix(true,false); hu.position.copy(P[0]); hu.parent.worldToLocal(hu.position);
        setze(S,'hips',rot[0]);setze(S,'spine',q2.copy(rot[15]).slerp(rot[16],.5));
        setze(S,'spine1',rot[17]);setze(S,'spine2',rot[1]);setze(S,'neck',rot[18]);setze(S,'head',rot[2]);
        setze(S,'leftshoulder',rot[19]);setze(S,'rightshoulder',rot[20]);
        for(const {i,a,b,end} of links){
          setze(S,NAMEN[i],rot[a]);setze(S,NAMEN[i+1],rot[b]);setze(S,NAMEN[i+2],rot[end]);
        }
        return;
      }
      basis(rH, d1.subVectors(P[1], P[0]), tmp.subVectors(P[13], P[10])); rH.multiply(S.b0);
      basis(rB, d1.subVectors(P[2], P[0]), tmp.subVectors(P[7], P[4])); rB.multiply(S.b1);
      const hu = S.kn.hips; hu.parent.updateWorldMatrix(true, false); hu.position.copy(P[0]); hu.parent.worldToLocal(hu.position);
      setze(S, 'hips', rH); q2.copy(rH).slerp(rB, .4); setze(S, 'spine', q2); q2.copy(rH).slerp(rB, .75); setze(S, 'spine1', q2); setze(S, 'spine2', rB);
      richte(rK, rB, S, 2, 3); q2.copy(rB).slerp(rK, .5); setze(S, 'neck', q2); setze(S, 'head', rK);
      for (const [s, a, u, h, i] of [['leftshoulder', 'leftarm', 'leftforearm', 'lefthand', 4], ['rightshoulder', 'rightarm', 'rightforearm', 'righthand', 7]]) { setze(S, s, rB); const x = richte(rK, rB, S, i, i + 1); setze(S, a, x); const y = richte(q2, x, S, i + 1, i + 2); setze(S, u, y); setze(S, h, y); }
      for (const [a, u, f, i] of [['leftupleg', 'leftleg', 'leftfoot', 10], ['rightupleg', 'rightleg', 'rightfoot', 13]]) { const x = richte(rK, rH, S, i, i + 1); setze(S, a, x); const y = richte(q2, x, S, i + 1, i + 2); setze(S, u, y); setze(S, f, y); }
    }
    return aus;
  };
})();
