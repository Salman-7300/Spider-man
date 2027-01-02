/* ======================= Abstand: kein Wagen faehrt durch einen anderen =======================
   Bisher sah jeder Wagen nur den Vordermann auf seiner Spur. Wer die Spur
   wechselte, quer auf der Kreuzung stand oder am Bordstein hielt, war fuer
   die anderen Luft - gemessen steckte an der 4 AV in zwei von drei Proben
   irgendwo ein Wagen in einem anderen.
   Jetzt tastet jeder Wagen den Weg ab, den er wirklich faehrt (gerade, im
   Bogen, beim Spurwechsel), und haelt vor allem an, was dort steht. Stehen
   sich welche gegenseitig im Weg, setzt einer ein Stueck zurueck.
   window.CITY_ABSTAND(o) -> { bild, tempo, seitlich, passt, ueberlappt, zahl } */
(function () {
  'use strict';
  window.CITY_ABSTAND = function (o) {
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, ZELLE = 18, raster = new Map(), zahl = { gebremst: 0, zurueck: 0, abgebrochen: 0, gerammt: 0 };
    const WEITEN = [.4, .9, 1.6, 2.5, 3.6, 5, 6.6, 8.4, 10.6, 13.2];
    const masse = (c) => { if (c.halb) return c.halb; const H = c.mesh.userData && c.mesh.userData.collisionHull, t = c.typ || {}; return (c.halb = [Math.max(H ? H.halfLength : 0, (t.laenge || 4.4) / 2), Math.min(1.35, Math.max(H ? H.halfWidth : 0, (t.breite || 1.9) / 2))]); };
    /* Alle Wagen dieses Bildes in Zellen */
    function bild() {
      for (const l of raster.values()) l.length = 0;
      const rein = (c) => { if (c.aus || !c.mesh) return; const p = c.mesh.position, k = Math.floor(p.x / ZELLE) * 8192 + Math.floor(p.z / ZELLE); let l = raster.get(k); if (!l) raster.set(k, l = []); l.push(c); };
      for (const c of o.cars) rein(c); const F = o.fremde && o.fremde(); if (F) for (const c of F) if (!o.cars.includes(c)) rein(c);
    }
    const nahe = [];
    function sammle(x, z, weit) { nahe.length = 0; const n = Math.ceil(weit / ZELLE), i = Math.floor(x / ZELLE), j = Math.floor(z / ZELLE); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const l = raster.get((i + a) * 8192 + j + b); if (l) for (const c of l) nahe.push(c); } return nahe; }
    /* Wo steht der Wagen, wenn er k Meter weiter ist? Schreibt x, z, Richtung in A. */
    const A = { x: 0, z: 0, r: 0 };
    function bez(p, t) { const m = 1 - t; A.x = m * m * m * p[0][0] + 3 * m * m * t * p[1][0] + 3 * m * t * t * p[2][0] + t * t * t * p[3][0]; A.z = m * m * m * p[0][1] + 3 * m * m * t * p[1][1] + 3 * m * t * t * p[2][1] + t * t * t * p[3][1]; const a = 3 * m * m, b = 6 * m * t, c = 3 * t * t; A.r = Math.atan2(a * (p[1][0] - p[0][0]) + b * (p[2][0] - p[1][0]) + c * (p[3][0] - p[2][0]), a * (p[1][1] - p[0][1]) + b * (p[2][1] - p[1][1]) + c * (p[3][1] - p[2][1])); }
    const _p = [[0, 0], [0, 0], [0, 0], [0, 0]];
    function bogenPunkte(P) { const k = .5523 * P.r, a = _p; a[0][0] = P.C[0] - P.v0[0] * P.r; a[0][1] = P.C[1] - P.v0[1] * P.r; a[3][0] = P.C[0] + P.v1[0] * P.r; a[3][1] = P.C[1] + P.v1[1] * P.r; a[1][0] = a[0][0] + P.v0[0] * k; a[1][1] = a[0][1] + P.v0[1] * k; a[2][0] = a[3][0] - P.v1[0] * k; a[2][1] = a[3][1] - P.v1[1] * k; return a; }
    function ausfahrt(p, v1, rest) { A.x = p[3][0] + v1[0] * rest; A.z = p[3][1] + v1[1] * rest; A.r = Math.atan2(v1[0], v1[1]); }
    function lage(car, k) {
      const m = car.mesh, b = car.bogen;
      if (b) {
        const u = b.u + k;
        if (b.wende) { const W = b.wende, t = klemm(u / b.L, 0, 1), c = Math.cos(Math.PI * t), e = Math.sin(Math.PI * t), s = W.s + W.dir * e * b.r, q = W.mitte + (W.lane - W.mitte) * c, ds = W.dir * c, dq = -Math.sign(W.lane - W.mitte) * e; if (car.axis === 'x') { A.x = s; A.z = q; A.r = Math.atan2(ds, dq); } else { A.x = q; A.z = s; A.r = Math.atan2(dq, ds); } return A; }
        if (u > b.L) ausfahrt(b.p, b.plan.v1, u - b.L); else bez(b.p, klemm(u / b.L, 0, 1)); return A;
      }
      if (car.kurve > 0 || car.schub || car.held) { const r = m.rotation.y; A.x = m.position.x + Math.sin(r) * k; A.z = m.position.z + Math.cos(r) * k; A.r = r; return A; }
      const P = car.plan; if (P && k > 0) { const da = (P.sA - car.s) * car.dir; if (k > da) { const L = 1.5708 * P.r, u = k - Math.max(0, da), p = bogenPunkte(P); if (u > L) ausfahrt(p, P.v1, u - L); else bez(p, u / L); return A; } }
      let q = car.quer || 0, dreh = 0; const U = car.um;
      if (U && k > 0) { const v = Math.max(1, car.tempoJetzt || 0), ziel = (U.bis - car.s) * car.dir <= 0 ? 0 : U.q, dq = klemm(ziel - q, -k * (.16 + .35 / v), k * (.16 + .35 / v)); q += dq; dreh = klemm(Math.atan2(dq, k), -.35, .35); }
      if (car.axis === 'x') { A.x = car.s + car.dir * k; A.z = car.lane + q; A.r = (car.dir > 0 ? Math.PI / 2 : -Math.PI / 2) - dreh * car.dir; } else { A.x = car.lane + q; A.z = car.s + car.dir * k; A.r = (car.dir > 0 ? 0 : Math.PI) + dreh * car.dir; }
      return A;
    }
    /* Wie tief stecken zwei Rechtecke ineinander? 0 = gar nicht */
    function tiefe(ax, az, ar, al, ab, bx, bz, br, bl, bb) {
      const dx = bx - ax, dz = bz - az, R = al + ab + bl + bb; if (dx * dx + dz * dz > R * R) return 0;
      const s1 = Math.sin(ar), c1 = Math.cos(ar), s2 = Math.sin(br), c2 = Math.cos(br), kk = Math.abs(s1 * s2 + c1 * c2), kr = Math.abs(s1 * c2 - c1 * s2);
      let m = al + bl * kk + bb * kr - Math.abs(dx * s1 + dz * c1); if (m <= 0) return 0;
      let e = ab + bl * kr + bb * kk - Math.abs(dx * c1 - dz * s1); if (e <= 0) return 0; if (e < m) m = e;
      e = bl + al * kk + ab * kr - Math.abs(dx * s2 + dz * c2); if (e <= 0) return 0; if (e < m) m = e;
      e = bb + al * kr + ab * kk - Math.abs(dx * c2 - dz * s2); if (e <= 0) return 0; return e < m ? e : m;
    }
    const gegen = (car, c, k, rand) => { lage(car, k); const h = masse(car), g = masse(c), p = c.mesh.position; return tiefe(A.x, A.z, A.r, h[0], h[1] + rand, p.x, p.z, c.mesh.rotation.y, g[0], g[1]); };
    /* 3.14: Ein Wrack weicht nicht. Wer seit sechs Sekunden an einer Ecke haengt, darf sie streifen
       (30 cm); sonst blockierte ein einziger Abbieger die ganze Kreuzung, bis das Wrack abgeholt war. */
    const RAND = (car, c) => c.wrack && !c.notfall && car.streif > 0 ? -.3 : .1;
    const zaehlt = (car, c) => c !== car && !c.aus && c.mesh.visible !== false && Math.abs(c.mesh.position.y - car.mesh.position.y) < 2.5;

    /* Das letzte Wort beim Tempo. Darf auch negativ werden: dann setzt der Wagen zurueck. */
    function tempo(car, ziel, dt) {
      const v = Math.max(0, car.tempoJetzt || 0), m = car.mesh.position, h = masse(car); if (car.streif > 0) car.streif -= dt;
      if (car.rueck) { const R = car.rueck; R.t -= dt; car.klemmNein = Math.max(0, (car.klemmNein || 0) - dt); if (R.weg > 0 && R.t > 0) { sammle(m.x, m.z, 14); let zu = false; for (const c of nahe) if (zaehlt(car, c) && gegen(car, c, -1.3, .05) > gegen(car, c, 0, .05) + .01) { zu = true; break; } if (!zu && !(car.bogen && car.bogen.u < (car.bogen.neu ? car.bogen.L * .5 : 0) + .4)) { R.weg -= Math.max(0, -(car.tempoJetzt || 0)) * dt; return -1.5; } if (R.weg > 2.8) car.klemmNein = 14; R.weg = 0; } if ((R.halt -= dt) > 0) return 0; car.rueck = null; car.klemmT = 0; }
      const weit = Math.min(13.2, 2.4 + v * .8 + v * v / 8); let frei = 99, wer = null; sammle(m.x, m.z, weit + 8);
      for (const c of nahe) {
        if (!zaehlt(car, c)) continue; const g = masse(c), d = Math.hypot(c.mesh.position.x - m.x, c.mesh.position.z - m.z); if (d > weit + h[0] + g[0] + 1.5) continue;
        const rand = RAND(car, c), jetzt = gegen(car, c, 0, rand); let f = 99;
        if (jetzt > 0) { if (gegen(car, c, .4, rand) < jetzt - .02) continue; f = 0; }                      // steckt schon drin: nur hinaus, nicht tiefer hinein
        else { let vor = 0; for (const k of WEITEN) { if (k > weit) break; if (gegen(car, c, k, rand) > 0) { let a = vor, b = k; for (let i = 0; i < 3; i++) { const q = (a + b) / 2; if (gegen(car, c, q, rand) > 0) b = q; else a = q; } f = a; break; } vor = k; } }
        if (f > 98) continue; if (c.parkt && f > 0) f = Math.max(0, f - 5.4);           // setzt gleich zurueck: Platz lassen
        /* Faehrt der andere in dieselbe Richtung davon, zaehlt nur der Unterschied. */
        const r = car.mesh.rotation.y - c.mesh.rotation.y, gl = Math.cos(r), vc = gl > .6 && !c.schub ? Math.max(0, c.tempoJetzt || 0) * gl : 0; const z = f < .3 ? 0 : vc * (car.bogen || c.bogen ? .5 : 1) + Math.sqrt(8 * Math.max(0, f - .7)) - (f < .7 ? .6 : 0);
        if (z < ziel) { ziel = Math.max(0, z); wer = c; frei = f; }
      }
      if (car.klemmNein > 0) car.klemmNein -= dt; if (v > .5) car.festT = 0; else if (wer) car.festT = (car.festT || 0) + dt;
      if (wer) { zahl.gebremst++; car.klemmVon = wer; } else car.klemmVon = null;
      /* Ringe loesen: A wartet auf B, B auf A. Der mit der hoechsten Nummer setzt zurueck. */
      if (wer && ziel < .25 && v < .3) {
        car.klemmT = (car.klemmT || 0) + dt; if (wer.wrack && !wer.notfall && car.klemmT > 6) { if (car.streif > 0 && !car.notfall) { car.rueck = { weg: 3.4, t: 4, halt: 1 }; car.klemmT = 0; car.streif = 0; } else { car.streif = 9; car.klemmT = 3; } }
        if (car.klemmT > 2.2) { let c = wer, ring = false, hoch = car.klemmNein > 0 ? -1 : car.nr || 0; for (let i = 0; i < 7 && c; i++) { if (c === car) { ring = true; break; } if ((c.nr || 0) > hoch && !c.held && !c.fest && !c.notfall && !(c.klemmNein > 0)) hoch = c.nr; c = c.klemmVon; } if (c === car) ring = true;
          if (ring && (hoch === (car.nr || 0) || car.klemmT > 6 && !(car.klemmNein > 0)) && !car.notfall) { car.rueck = { weg: 3.4, t: 4, halt: 2.4 }; car.klemmT = 0; zahl.zurueck++; if (car.um && car.um.spur === null) car.um.bis = car.s; } }
      } else car.klemmT = 0;
      return ziel;
    }
    /* Darf der Wagen zur Seite? Fuer Spurwechsel und Ausweichen. */
    function seitlich(car, quer) {
      const m = car.mesh.position, alt = car.quer || 0, h = masse(car); sammle(m.x, m.z, 16);
      for (const c of nahe) { if (!zaehlt(car, c)) continue; const g = masse(c), p = c.mesh.position, x = car.axis === 'x' ? car.s : car.lane, z = car.axis === 'x' ? car.lane : car.s, r = car.axis === 'x' ? Math.PI / 2 : 0, X = car.axis === 'x', vor = Math.max(0, ((c.tempoJetzt || 0) - (car.tempoJetzt || 0)) * .6);
        const t = (q) => tiefe(X ? x : x + q, X ? z + q : z, r, h[0] + .7 + vor, h[1] + .22, p.x, p.z, c.mesh.rotation.y, g[0], g[1]); const qc = (X ? p.z : p.x) - car.lane; if (t(quer) > 0 && Math.abs(qc - quer) < Math.abs(qc - alt)) return false; }
      return true;
    }
    /* Ist der Platz leer, an dem ein Wagen auftauchen soll? */
    function passt(car) { const m = car.mesh.position, h = masse(car); sammle(m.x, m.z, 16); for (const c of nahe) { if (c === car || c.aus) continue; const g = masse(c), p = c.mesh.position; if (tiefe(m.x, m.z, car.mesh.rotation.y, h[0] + .8, h[1] + .2, p.x, p.z, c.mesh.rotation.y, g[0], g[1]) > 0) return false; } return true; }
    /* Wen beruehrt der Wagen gerade? (Fluchtwagen, Unfaelle) */
    function trifft(car, rand) { const m = car.mesh.position; sammle(m.x, m.z, 16); for (const c of nahe) if (zaehlt(car, c)) { const t = gegen(car, c, 0, rand || 0); if (t > 0) return c; } return null; }
    /* Steht jemand im Weg, wenn der Wagen k Meter nach hinten will? (Einparken) */
    function hinten(car, k) { const m = car.mesh.position, r = car.mesh.rotation.y, h = masse(car); sammle(m.x, m.z, 16); for (const c of nahe) { if (!zaehlt(car, c)) continue; const g = masse(c), p = c.mesh.position, t = (q) => tiefe(m.x - Math.sin(r) * q, m.z - Math.cos(r) * q, r, h[0], h[1], p.x, p.z, c.mesh.rotation.y, g[0], g[1]); const n = t(k); if (n > 0 && n > t(0)) return c; } return null; }
    return { bild, tempo, seitlich, passt, trifft, hinten, tiefe, masse, lage, zahl };
  };
})();
