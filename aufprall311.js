/* ======================= BASALT faengt sich an der Hauswand ab (3.11) =======================
   Springt er gegen ein Haus, prallt er nicht mehr einfach ab: er dreht die
   Fuesse nach vorn, schlaegt mit der Faust in die Fassade und federt den
   Sprung in den Knien ab. Je schneller er ankommt, desto groesser der
   Schaden. Danach haengt er kurz in der Wand:

     Leertaste    abstossen, so weit wie er schaut. Dabei bricht die Wand
                  an der Stelle heraus
     W / nichts   er klettert mit Steintritten weiter (steig.js)
     S            loslassen

   Herabstuerzende Brocken treffen Gegner, die unten stehen.
   window.CITY_AUFPRALL311(THREE, K, o, A, w) -> { an, pruef, schritt, sprung, pose, takt } */
(function () {
  'use strict';
  window.CITY_AUFPRALL311 = function (T, K, o, A, w) {
    const p = o.player, g3 = o.griff311, V = A.V, klemm = A.klemm, zu = A.zu, FE = K.fels, H = Math.hypot, weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); };
    const W = { ab: 8.5, abstand: .66, fenster: .55 }, S = { an: null, regen: [], sperre: 0, zaehler: { aufprall: 0, abstoss: 0, kante: 0, regen: 0, staerkster: 0 } };
    const riese = () => !!(K.riese && K.riese.an);

    /* Vor der Bewegung: kommt gleich eine Wand? */
    S.pruef = function (dt) {
      if (S.an || S.sperre > 0 || K.sturz || K.berg || K.ramme || K.flugT < .06) return false; const v = H(p.vel.x, p.vel.z); if (v < W.ab) return false;
      const c = g3.wand(p.pos.x, p.pos.y + 1.1, p.pos.z, .95 + v * dt * 1.6); if (!c) return false; const rein = -(p.vel.x * c.nx + p.vel.z * c.nz); if (rein < W.ab) return false;
      const frei = c.h - p.pos.y; if (frei < .6) return false;
      /* Knapp unter der Dachkante: er reisst sie mit und landet oben */
      if (frei < 3) { S.zaehler.kante++; const q = V(c.x, c.h - .4, c.z); g3.haus(q, 'faust', 2); w.splitter(q, 16, 7); o.staub(q, 1.4); w.klang.schlag(.9); o.ruck(.2); p.vel.y = Math.max(p.vel.y, Math.sqrt(2 * 27 * (frei + .9))); p.vel.x -= c.nx * 2; p.vel.z -= c.nz * 2; S.sperre = .35; return false; }
      if (o.wandTraegt && o.wandTraegt(c.col, c.nx, c.nz, p.pos.y + 1) === false) return false;
      start(c, rein); return true;
    };
    function start(c, rein) {
      const k = klemm((rein - 6) / 22, .1, 1.25) * (riese() ? 1.5 : 1), tief = g3.tiefe(c, c.nx, c.nz, p.pos.y + 1), q = V(c.x - c.nx * tief, p.pos.y + .95, c.z - c.nz * tief); S.zaehler.aufprall++; S.zaehler.staerkster = Math.max(S.zaehler.staerkster, +k.toFixed(2));
      S.an = { t: 0, c, n: { x: c.nx, z: c.nz }, k, q, tief, ein: 0, rutsch: 1.9 * k, dauer: .46 + .20 * Math.min(1, k), rein, staub: 0 }; p.vel.set(0, 0, 0); p.facing = Math.atan2(-c.nx, -c.nz); p.attack = null; p.iFrames = Math.max(p.iFrames || 0, .5);
      /* Erst reisst und splittert es. Das Loch kommt beim Abstossen, sonst hinge er in der Luft. */
      g3.haus(q, 'fels', .45 + .75 * k, { ohneLoch: true }); w.splitter(q, 12 + 20 * k, 5 + 6 * k); FE.brocken(q, Math.round(4 + 9 * k), 3.5 + 4 * k, .12 + .10 * k, V(c.nx, .35, c.nz)); o.staub(q, 1.2 + 1.8 * k); A.welle(q, 2 + 3.2 * k, .4); w.klang.schlag(klemm(.6 + .5 * k, 0, 1.2)); w.klang.stampf(klemm(.4 + .6 * k, 0, 1)); o.halt(.03 + .03 * k); o.ruck(.14 + .28 * k); if (k > .8 && o.zeitlupe) o.zeitlupe(.07);
      A.flaeche(q, 2.2 + 1.8 * k, 14 + 26 * k, 8 + 5 * k, 5); schutt(q, k); if (o.schreck) o.schreck(q, 14 + 10 * k);
    }
    /* Was oben losbricht, kommt unten an */
    function schutt(q, k) { const y = o.boden(q.x, q.z, q.y), h = q.y - y; if (h < 2.5 || k < .3) return; S.regen.push({ t: Math.sqrt(2 * h / 16), x: q.x + S.an.n.x * 1.3, y, z: q.z + S.an.n.z * 1.3, k: klemm(k * (.6 + h / 40), .3, 1.5) }); if (S.regen.length > 6) S.regen.shift(); }

    S.schritt = function (dt) {
      const Q = S.an; if (!Q) return false; if (p.dead || !o.ist()) { S.an = null; return false; } Q.t += dt; Q.ein = Math.min(1, Q.ein + dt / .09); p.state = 'air'; p.anim = 'idle'; p.onGround = false; p.wallInfo = null; p.attack = null;
      /* Abfedern: erst dicht heran, dann zurueck auf Armlaenge. Dabei rutscht er ein Stueck. */
      const u = klemm(Q.t / .30, 0, 1), eng = Math.sin(Math.PI * Math.min(1, Q.t / .26)) * .20 * Math.min(1, .5 + Q.k), soll = W.abstand * (A.mass || 1) - eng, ist = (p.pos.x - (Q.c.x - Q.n.x * Q.tief)) * Q.n.x + (p.pos.z - (Q.c.z - Q.n.z * Q.tief)) * Q.n.z, zug = (soll - ist) * (1 - Math.exp(-dt * 26)), v = Q.rutsch * (1 - u) * (1 - u) * 2.2;
      p.pos.x += Q.n.x * zug; p.pos.z += Q.n.z * zug; const y = o.boden(p.pos.x, p.pos.z, p.pos.y + .3); p.pos.y = Math.max(y, p.pos.y - v * dt); p.vel.set(0, 0, 0); if (v > .5 && (Q.staub -= dt) <= 0) { Q.staub = .06; const s = V(Q.c.x - Q.n.x * (Q.tief - .1), p.pos.y + .3, Q.c.z - Q.n.z * (Q.tief - .1)); o.staub(s, .7); FE.brocken(s, 2, 2, .07, V(Q.n.x, 0, Q.n.z)); }
      if (p.pos.y <= y + .03) { S.an = null; return 'boden'; } if (o.tasten.KeyS && Q.t > .2) { S.an = null; S.sperre = .4; p.vel.set(Q.n.x * 3, 0, Q.n.z * 3); return 'los'; }
      if (Q.gleich && Q.t > .10) { S.sprung(); return true; }
      if (Q.t >= Q.dauer) { const c = Q.c.col; S.an = null; return { klettern: c }; } return true;
    };
    /* Abstossen: je haerter der Aufprall, desto weiter */
    S.sprung = function () {
      const Q = S.an; if (!Q) return false; S.an = null; S.sperre = .22; S.zaehler.abstoss++; const kam = o.kam(), d = o.eingabe(); let x = d ? d.x : -Math.sin(kam.gier), z = d ? d.z : -Math.cos(kam.gier); const rein = x * Q.n.x + z * Q.n.z; if (rein < .25) { x += Q.n.x * (.25 - rein); z += Q.n.z * (.25 - rein); } const l = H(x, z) || 1, k = Math.min(1.25, Q.k), v = 19 + 17 * k; p.vel.set(x / l * v, 15 + 10 * k, z / l * v); p.facing = Math.atan2(x, z); K.ein = 0; K.flugT = 0; K.stau = 0;
      g3.haus(V(Q.q.x, Math.max(.6, p.pos.y + .7), Q.q.z), 'fels', .55 + .7 * k); w.splitter(Q.q, 20 + 14 * k, 8); FE.brocken(Q.q, Math.round(7 + 8 * k), 6, .18, V(Q.n.x, .3, Q.n.z)); o.staub(Q.q, 2 + k); w.klang.sprung(.6 + .4 * k); w.klang.stampf(.6); o.ruck(.18 + .14 * k); S.an = Q; schutt(Q.q, k); S.an = null; return true;
    };
    S.ab = function () { S.an = null; };
    S.takt = function (dt) {
      if (S.sperre > 0) S.sperre -= dt;
      for (let i = S.regen.length - 1; i >= 0; i--) { const R = S.regen[i]; if ((R.t -= dt) > 0) continue; S.regen.splice(i, 1); const q = V(R.x, R.y, R.z); S.zaehler.regen++; o.staub(q, 1 + R.k); FE.brocken(V(q.x, q.y + .4, q.z), 4 + Math.round(4 * R.k), 3, .12); g3.druck(V(q.x, q.y + .5, q.z), 2.2 + R.k, 7, 4, 12 + 12 * R.k); if (q.distanceTo(p.pos) < 40) w.klang.schlag(.35 * R.k); }
    };
    /* ---- Haltung: Fuesse und rechte Faust in der Wand, Knie federn ---- */
    const P = { b: 0 };
    S.pose = function (v) {
      const Q = S.an; if (!Q || !v || !v.marionette || !v.knochen) return false; const t = Q.t, stoss = Math.sin(Math.PI * klemm(t / .26, 0, 1)) * Math.min(1, .5 + Q.k * .6), ruhig = weich((t - .2) / .25), wand = (p.pos.x - (Q.c.x - Q.n.x * Q.tief)) * Q.n.x + (p.pos.z - (Q.c.z - Q.n.z * Q.tief)) * Q.n.z, f = wand / (A.mass || 1) - .07, z = .012 * Math.sin(t * 60) * (1 - ruhig);
      Object.assign(P, { h: [-.10 + .06 * stoss, 0, .80 - .20 * stoss + .10 * ruhig, -.16 - .12 * stoss, -.10, .06], s: [.46 + .22 * stoss - .14 * ruhig, -.22, 0], kopf: [-.34 - .1 * ruhig, .20], hl: [f - .02, .46, 1.02 + .24 * ruhig], hr: [f + .05, -.20, 1.42 + z], fl: [f - .05, .30, .50 - .10 * ruhig, -1.05], fr: [f - .05, -.24, .22 + .02 * ruhig, -.95], b: 0 });
      A.haltung(v, P, Q.ein); return true;
    };
    return S;
  };
})();
