/* ======================= Steintritte: so kommt BASALT eine Wand hoch =======================
   Er klebt nicht wie SALTO. Er schlaegt die Hand an die Wand, und der Stein
   kommt ihm entgegen: fuer jeden Griff und jeden Tritt stoesst eine kurze
   Saeule aus der Fassade, an der er sich hochzieht. Hinter ihm broeckeln
   die Tritte wieder ab.

     W / S       hoch und runter        A / D   seitwaerts
     Umschalt    schneller              Leertaste   weit abspringen
   Oben schwingt er sich selbst aufs Dach.

   window.CITY_STEIG(THREE, K, o, A) -> { start, schritt, pose, ab, an } */
(function () {
  'use strict';
  window.CITY_STEIG = function (T, K, o, A) {
    const p = o.player, V = A.V, klemm = A.klemm, zu = A.zu, FE = K.fels, S = { an: null, zaehler: { start: 0, tritte: 0, dach: 0, sprung: 0 } };
    const L = 1.12, ABSTAND = .64, RUHE = [{ q: .23, h: .30, hand: false, o: 0 }, { q: -.23, h: .30, hand: false, o: .5 }, { q: .34, h: 1.62, hand: true, o: .5 }, { q: -.34, h: 1.62, hand: true, o: 0 }];

    /* Naechste Flaeche der Kiste */
    function flaeche(c) { const l = [[Math.abs(p.pos.x - c.x0), -1, 0], [Math.abs(p.pos.x - c.x1), 1, 0], [Math.abs(p.pos.z - c.z0), 0, -1], [Math.abs(p.pos.z - c.z1), 0, 1]].sort((a, b) => a[0] - b[0]); for (const q of l) { const [, x, z] = q, vor = x ? (x < 0 ? c.x0 - p.pos.x : p.pos.x - c.x1) : (z < 0 ? c.z0 - p.pos.z : p.pos.z - c.z1); if (vor > -.6) return { x, z }; } return { x: l[0][1], z: l[0][2] }; }
    const tief = (c, n) => n.x ? (n.x < 0 ? c.x0 : c.x1) : (n.z < 0 ? c.z0 : c.z1);
    /* sichtbare Fassade: manche liegt hinter der Kiste zurueck */
    const flucht = (Q, y) => tief(Q.c, Q.n) - (Q.n.x || Q.n.z) * (o.wandTiefe ? o.wandTiefe(Q.c, Q.n.x, Q.n.z, y, p.pos.x, p.pos.z) : 0);
    const setzeAbstand = (Q) => { const e = flucht(Q, p.pos.y + .9) + (Q.n.x || Q.n.z) * ABSTAND; if (Q.n.x) p.pos.x += (e - p.pos.x) * Q.zieh; else p.pos.z += (e - p.pos.z) * Q.zieh; };

    S.start = function (c) {
      if (S.an || !c || c.klein || c.h - p.pos.y < 2.2 || p.dead) return false; const n = flaeche(c); S.zaehler.start++;
      const Q = S.an = { c, n, l: { x: -n.z, z: n.x }, t: 0, weg: 0, v: V(), glied: [], auf: 0, ein: 0, zieh: .2, ruhig: 0 }; Q.l = { x: Math.cos(Math.atan2(-n.x, -n.z)), z: -Math.sin(Math.atan2(-n.x, -n.z)) };
      p.facing = Math.atan2(-n.x, -n.z); p.vel.set(0, 0, 0); RUHE.forEach((r, i) => Q.glied.push({ i, n: null, u: 1, ort: ruheOrt(Q, r, 0, 0), von: V(), nach: V(), s: null })); for (const g of Q.glied) neuerTritt(Q, g, 0, 0, true); K.klang.schlag(.7); o.ruck(.08); return true;
    };
    function ruheOrt(Q, r, dq, dh) { const w = flucht(Q, p.pos.y + r.h + dh) + (Q.n.x || Q.n.z) * (r.hand ? .26 : .30), q = r.q + dq, z = V(p.pos.x + Q.l.x * q, p.pos.y + r.h + dh, p.pos.z + Q.l.z * q); if (Q.n.x) z.x = w; else z.z = w; return z; }
    /* Ein Griff oder Tritt loest sich, der naechste waechst aus der Wand */
    function neuerTritt(Q, g, dq, dh, sofort) {
      const r = RUHE[g.i]; g.von.copy(g.ort); g.nach.copy(ruheOrt(Q, r, dq, dh)); g.u = sofort ? .4 : 0; if (g.s) g.s.d = Math.min(g.s.d, g.s.t + .55); if (g.nach.y > Q.c.h + .1) g.nach.y = Q.c.h + .1;
      const w = V(g.nach.x, g.nach.y - (r.hand ? .06 : .10), g.nach.z), e = flucht(Q, g.nach.y); if (Q.n.x) w.x = e; else w.z = e; if (w.y < Q.c.h - .05 && w.y > (Q.c.y0 || 0)) { g.s = FE.pfeiler(w.x, w.y, w.z, r.hand ? .46 : .54, { r: r.hand ? .24 : .30, quer: V(Q.n.x, .06, Q.n.z).normalize(), dauer: 9, einzeln: true, warte: sofort ? 0 : .05 }); S.zaehler.tritte++; if (S.zaehler.tritte % 2) K.klang.tritt(); } else g.s = null;
    }
    S.ab = function (still) { const Q = S.an; if (!Q) return; S.an = null; for (const g of Q.glied) if (g.s) g.s.d = Math.min(g.s.d, g.s.t + (still ? .2 : .7) + Math.random() * .3); };
    S.sprung = function () { const Q = S.an; if (!Q) return; S.ab(); S.zaehler.sprung++; const kam = o.kam(), fx = -Math.sin(kam.gier), fz = -Math.cos(kam.gier), rein = fx * Q.n.x + fz * Q.n.z; let x = Q.n.x + (fx - Q.n.x * Math.min(0, rein)) * .7, z = Q.n.z + (fz - Q.n.z * Math.min(0, rein)) * .7; const l = Math.hypot(x, z) || 1; p.vel.set(x / l * 19, 17, z / l * 19); p.facing = Math.atan2(x, z); FE.brocken(V(p.pos.x - Q.n.x * .5, p.pos.y + .6, p.pos.z - Q.n.z * .5), 10, 5, .16, V(Q.n.x, .2, Q.n.z)); K.klang.sprung(.7); o.ruck(.14); };

    /* gibt true, solange er an der Wand ist; 'dach' beim Ueberschwingen; 'boden' unten */
    S.schritt = function (dt) {
      const Q = S.an; if (!Q) return false; const k = o.tasten, d = o.eingabe(); Q.t += dt; Q.ein = Math.min(1, Q.ein + dt / .12); Q.zieh = 1 - Math.exp(-dt * 14); p.wallInfo = null; p.onGround = false; p.iFrames = Math.max(p.iFrames || 0, 0);
      let hoch = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), quer = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0); if (!hoch && !quer && d) { hoch = -(d.x * Q.n.x + d.z * Q.n.z); quer = d.x * Q.l.x + d.z * Q.l.z; if (Math.abs(hoch) < .3) hoch = 0; if (Math.abs(quer) < .3) quer = 0; }
      const schnell = k.ShiftLeft || k.ShiftRight, tempo = (schnell ? 10.5 : 6.6) * (K.riese && K.riese.an ? 1.35 : 1), m = Math.hypot(hoch, quer) || 1; Q.v.set(quer / m * tempo * (quer ? 1 : 0), hoch / m * tempo * (hoch ? 1 : 0), 0); Q.gl = Q.gl || V(); Q.gl.lerp(Q.v, 1 - Math.exp(-dt * 11)); const vq = Q.gl.x, vh = Q.gl.y;
      /* Ende der Wand: seitlich stehen bleiben, oben aufs Dach */
      const alt = p.pos.clone(); p.pos.y += vh * dt; p.pos.x += Q.l.x * vq * dt; p.pos.z += Q.l.z * vq * dt; if (Q.n.x) p.pos.z = klemm(p.pos.z, Q.c.z0 + .3, Q.c.z1 - .3); else p.pos.x = klemm(p.pos.x, Q.c.x0 + .3, Q.c.x1 - .3);
      /* Seitlich zaehlt jede Ecke. Nach oben nicht: Markisen und Schilder schlaegt er sich frei. */
      if (Math.abs(vq) > .2) { const aus = V(alt.x, alt.y + 1.0, alt.z), s = Math.sign(vq); if (o.trifft(aus, V(aus.x + Q.l.x * s * .55, aus.y, aus.z + Q.l.z * s * .55)) < .98) { p.pos.x = alt.x; p.pos.z = alt.z; Q.gl.x = 0; } }
      setzeAbstand(Q); p.vel.set(0, 0, 0); const soll = Math.atan2(-Q.n.x, -Q.n.z); p.facing += Math.atan2(Math.sin(soll - p.facing), Math.cos(soll - p.facing)) * (1 - Math.exp(-dt * 14));
      if (p.pos.y > Q.c.h - 1.05) { S.ab(); S.zaehler.dach++; p.pos.y = Math.max(p.pos.y, Q.c.h - 1.05); p.vel.set(-Q.n.x * 5.2, 9.2, -Q.n.z * 5.2); K.klang.schlag(.6); o.ruck(.08); return 'dach'; }
      const y = o.boden(p.pos.x, p.pos.z, p.pos.y + .3); if (p.pos.y <= y + .05 && Q.t > .25 && hoch <= 0) { p.pos.y = y; S.ab(); return 'boden'; } if (p.pos.y < y) p.pos.y = y;
      /* Schritte: je Laenge L greift jedes Glied einmal um, ueber Kreuz */
      const v = Math.hypot(vq, vh); Q.weg += v * dt; const vor = klemm(v / 6, 0, 1.4) * L * .36, nq = v > .3 ? vq / v * vor : 0, nh = v > .3 ? vh / v * vor : 0;
      for (const g of Q.glied) { const r = RUHE[g.i], n = Math.floor(Q.weg / L + r.o); if (g.n === null) g.n = n; if (n !== g.n) { g.n = n; neuerTritt(Q, g, nq, nh); } if (g.u < 1) { g.u = Math.min(1, g.u + dt / klemm(.42 * L / Math.max(v, 2), .09, .24)); const e = g.u * g.u * (3 - 2 * g.u); g.ort.lerpVectors(g.von, g.nach, e); const h = Math.sin(e * Math.PI) * .16; g.ort.x += Q.n.x * h; g.ort.z += Q.n.z * h; if (g.u >= 1 && r.hand) { o.staub(g.nach, .35); FE.brocken(g.nach, 2, 1.6, .06, V(Q.n.x, 0, Q.n.z)); } } }
      A.uhren(dt); return true;
    };
    const P = { b: 0 };
    S.pose = function (v) {
      const Q = S.an; if (!Q || !v || !v.marionette || !v.knochen) return false; const f = V(-Q.n.x, 0, -Q.n.z), z = (g) => { const x = g.ort.x - p.pos.x, y = g.ort.y - p.pos.y, w = g.ort.z - p.pos.z; return [x * f.x + w * f.z, x * Q.l.x + w * Q.l.z, y]; }, G = Q.glied.map(z), s = klemm((G[2][2] - G[3][2]) * .25, -.3, .3), m = (G[0][2] + G[1][2]) * .5;
      Object.assign(P, { h: [-.02 + .02 * Math.sin(A.zeit * 1.8), -s * .16, klemm(m + .56, .74, 1.0), .16, 0, s * .35], s: [.10, 0, -s * .5], kopf: [-.42, s * .4], k: [0, 0], hl: G[2], hr: G[3], fl: [G[0][0], G[0][1], Math.max(.06, G[0][2]), .15], fr: [G[1][0], G[1][1], Math.max(.06, G[1][2]), .15], b: 1 }); A.haltung(v, P, Q.ein); return true;
    };
    return S;
  };
})();
