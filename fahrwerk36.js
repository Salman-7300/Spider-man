/* ======================= Fahrwerk 3.6: Physik trifft Stadt =======================
   auto.js sagt, wer faehrt. fahrphysik36.js rechnet Koerper, Federn, Reifen.
   Hier dazwischen: welcher Wagen braucht gerade einen Koerper, was passiert
   bei einem Stoss, wie kommt ein umgekippter Wagen wieder auf die Raeder,
   Reifenspuren und Rauch.
   Einen Koerper haben nur der Wagen des Helden, Wagen mit eigenem Fahrer
   (Verfolger, Rettungswagen) und wer gerade angefahren wurde. Der uebrige
   Verkehr faehrt weiter auf seinen Spuren.
   window.CITY_FAHRWERK36(THREE, o, A) -> { an, takt, hat, ... }
   A: { F, werte, halb, knall, leute, vergiss } aus auto.js */
(function () {
  'use strict';
  window.CITY_FAHRWERK36 = function (T, o, A) {
    const klemm = (x, a, b) => x < a ? a : x > b ? b : x, V = (x, y, z) => new T.Vector3(x, y, z), F = A.F, P = o.player;
    const W = { modell: 'neu', hilfe: 1, S: null, unfall: [], liegt: [], zahl: { befreit: 0, geparkt: 0, gekippt: 0, aufgerichtet: 0, ms: 0 } };
    const LEER = { gas: 0, brems: 0, lenk: 0, hand: false }, _o = V();

    const loch = (x, z, y) => o.wasser(x, z) || o.schacht(x, z) || o.groundY(x, z, y + .7) < y - .8;
    function welt() {
      if (W.S) return W.S; const K = window.CITY_PHYSIK237, B = window.CITY_FAHRPHYSIK36; if (!K || !K.R || !B) return null;
      try { W.S = B.welt(K.R, { boden: o.groundY, nahe: o.nahe, nass: () => (o.nass224 ? o.nass224() : 0), loch, befreie, parkFrei }); } catch (e) { console.warn('Fahrphysik 3.6 nicht verfuegbar, altes Fahrmodell aktiv', e); W.modell = 'alt'; }
      return W.S;
    }
    W.an = () => W.modell !== 'alt' && !!welt();
    /* Schon beim Laden anlegen, nicht erst beim ersten Einsteigen: das kostet einmal rund 30 ms. */
    if (window.CITY_PHYSIK237 && window.CITY_PHYSIK237.bereit) window.CITY_PHYSIK237.bereit.then(() => W.an());
    W.hat = (c) => !!(c && c.k36);

    /* ================= Koerper anlegen und wegnehmen ================= */
    function klasse(c) {
      const a = c.typ && c.typ.art, S = c.mesh.userData.cockpit; if (a !== 'pkw') return window.CITY_FAHRPHYSIK36.KLASSEN[a] ? a : 'pkw';
      return S && S.sport ? 'sport' : S && (S.suv || S.art === 'pickup' || S.art === 'van' || S.art === 'suv') ? 'gelaende' : 'pkw';
    }
    function auf(c) {
      if (c.k36) return c.k36; const S = welt(); if (!S) return null; const m = c.mesh, w = c.held, [hb, hl] = A.halb(c), H = m.userData.collisionHull, R = m.userData.cityMotion; m.rotation.order = 'YXZ';
      let raeder = R && R.wheels ? R.wheels.filter((q) => q.steer).map((q) => { if (q.y36 === undefined) q.y36 = q.steer.position.y; return { x: q.steer.position.x, z: q.steer.position.z, r: q.y36, vorn: !!q.front, q }; }) : [];
      if (raeder.length < 4 || !raeder.some((r) => r.vorn) || raeder.every((r) => r.vorn)) raeder = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => ({ x: x * hb * .78, z: z * hl * .6, r: .36, vorn: z > 0 }));
      const fahrt = w ? null : c.tempoJetzt || 0, g = m.rotation.y, W0 = A.werte(c), art = klasse(c);
      const k = S.auf({ art, hb, hl, dach: (H && H.roof) || (c.typ && c.typ.hoehe) || 1.5, von: c, x: m.position.x, y: m.position.y, z: m.position.z, q: [m.quaternion.x, m.quaternion.y, m.quaternion.z, m.quaternion.w],
        vx: w ? c.vx || 0 : Math.sin(g) * fahrt, vz: w ? c.vz || 0 : Math.cos(g) * fahrt, wy: w ? w.dGier || 0 : 0, raeder,
        /* Wagen mit eigenem Fahrer kennen nur die Strecke, nicht die Physik: sie bekommen Reifen, mit denen ihr Plan aufgeht. */
        K: c.ki ? { mu: 1.75, zug: W0.kraft, vmax: W0.vmax, wank: .25, sp: .45 } : null });
      k.art = art; k.c = c; c.k36 = k; k.kiWagen = !!c.ki; raeder.forEach((r, i) => { k.raeder[i].q = r.q; k.raeder[i].ab = !!(r.q && r.q.ab39); k.raeder[i].schaden = c.reifen36 ? c.reifen36[i] || 0 : 0; }); merke(c, k); return k;
    }
    function ab(c) {
      const k = c.k36; if (!k) return; c.k36 = null; W.S.ab(k); for (const r of k.raeder) if (r.q) r.q.steer.position.y = r.q.y36 - (k.U[1] > .8 ? klemm(r.weg || 0, -.06, .05) : 0);
    }
    W.ab = ab;
    function merke(c, k) { const p = c.mesh.position; k.alt = { x: p.x, y: p.y, z: p.z, vx: c.vx || 0, vz: c.vz || 0, g: c.held ? c.held.gier : 0, d: c.held ? c.held.dGier : 0 }; }

    /* Verkehr, der gleich getroffen wird, bekommt Masse. */
    function befreie(c) {
      if (c.k36) return c.k36; if (!c.mesh || c.aufgeladen300) return null; if (c.held) return auf(c);
      if (c.flucht || c.eventId || c.notfall || c.notfallWeg || c.notfallEinsatz || c.wrack || c.manoever || c.wartetFahrer || c.jagdZiel) return null;
      const steht = c.park300 || c.kaputt, k = auf(c); if (!k) return null; if (!steht) { if (o.verkehrLos) o.verkehrLos(c); c.schub = { x: 0, z: 0, d: 0, t: 1, k36: true }; }
      c.gleitX = c.gleitZ = 0; k.tot = true; k.rollt = true; k.t36 = 0; k.E.brems = steht ? .5 : .25; W.unfall.push(c); W.liegt = W.liegt.filter((l) => l.c !== c); W.zahl.befreit++; return k;
    }
    /* Ein geparkter Wagen loest sich aus der Reihe und wird weggeschoben. */
    function parkFrei(kasten) {
      const x = (kasten.x0 + kasten.x1) / 2, z = (kasten.z0 + kasten.z1) / 2, p = o.park.find((q) => !q.weg && Math.abs(q.x - x) < .06 && Math.abs(q.z - z) < .06); if (!p || p.belegt) return null;
      const c = o.ausParken(p); if (!c || !c.mesh) return null; if (!c.mesh.parent) o.szene.add(c.mesh); c.ausPark = p; c.mesh.position.y = o.groundY(p.x, p.z, 1); F.nimm(c, p.ry); c.leer = true; c.held.rollt = true;
      const k = auf(c); if (k) { k.tot = true; k.rollt = true; k.E.brems = .7; } W.zahl.geparkt++; o.alarm(); return k;
    }

    /* ================= Ein Stoss ================= */
    function treffer(c, k) {
      const s = k.stoss; if (!s || !s.frisch) return; s.frisch = false; const w = c.held, a = s.wagen, wu = s.wucht;
      if (s.art === 'boden') { k.schabt = .12; if (wu > 2.4 && w) { A.knall(c, w, Math.min(wu, 13), s.x, s.y, s.z); if (k.U[1] < .5) w.schaden = Math.min(100, w.schaden + wu * 1.6); } else if (wu > 5) F.treffer224(c, s, Math.min(1.2, (wu - 4) * .05)); return; }
      if (w) A.knall(c, w, wu, s.x, s.y, s.z); else if (wu > 7) F.treffer224(c, s, Math.min(2.6, (wu - 6) * .064)); else if (wu > 4.2) F.verbeulen(c, s.x, s.z, wu * .9);
      /* Ein harter Schlag am Rad kostet genau diesen Reifen. */
      if (wu > 8.5) { const m = c.mesh.position, dx = s.x - m.x, dz = s.z - m.z, l = dx * k.fx + dz * k.fz, q = dx * k.fz - dz * k.fx; for (const r of k.raeder) if (Math.hypot(r.x - q, r.z - l) < 1.15) { r.schaden = klemm(r.schaden + (wu - 7.5) * .05, 0, 1); (c.reifen36 ||= [])[k.raeder.indexOf(r)] = r.schaden; if (r.schaden > .7 && !r.platt) { r.platt = true; if (F.auto === c) o.popupScreen('Reifen geplatzt'); o.funken(V(r.px, r.py + .3, r.pz), .8, 0xffd9a0); } } }
      /* Gegen ein Haus: Die Wand leidet nach Gewicht und Tempo */
      if (s.art === 'wand' && wu > 5.5 && o.hausStoss && o.hausStoss(V(s.x, s.y, s.z), k.K.masse * wu * wu / 840000)) W.S.waendeNeu();
      if (!a || a === c) return;
      if (!a.k36 && a.mesh) {                                              // Einsatzwagen und Fluchtwagen bleiben auf ihrer Bahn, werden aber verrueckt
        const q = a.mesh.position; q.x -= s.nx * wu * .10; q.z -= s.nz * wu * .10; a.tempoJetzt = 0; a.kurve = 1.5; if (wu > 7) F.treffer224(a, s, Math.min(2.6, (wu - 6) * .064)); else if (wu > 5) F.verbeulen(a, s.x, s.z, wu * .9);
      }
      if (!a.held && (a.hupCd || 0) <= 0) { o.hupe(a.mesh.position.x, a.mesh.position.z); a.hupCd = 1.4; }
      if (w && F.gerammt && wu > 4) F.gerammt(c, a, wu);
    }

    /* ================= Zurueckschreiben, damit alle anderen den Wagen sehen wie bisher ================= */
    function nach(c, k, dt) {
      const m = c.mesh, w = c.held, p = k.p, R = m.userData.cityMotion; if (k.kaputt36) { k.kaputt36 = false; W.S.setze(k, k.alt.x, k.alt.y + .1, k.alt.z, w ? w.gier : 0); }
      m.position.set(p.x, p.y, p.z); m.quaternion.set(k.q.x, k.q.y, k.q.z, k.q.w); c.vx = k.v.x; c.vz = k.v.z;
      const flach = k.U[1] > .35; if (Math.abs(k.fx) > Math.abs(k.fz)) { c.axis = 'x'; c.dir = k.fx * (k.vl < -.5 ? -1 : 1) > 0 ? 1 : -1; c.s = p.x; if (w) c.lane = p.z; } else { c.axis = 'z'; c.dir = k.fz * (k.vl < -.5 ? -1 : 1) > 0 ? 1 : -1; c.s = p.z; if (w) c.lane = p.x; }
      if (!w && k.bahn) { c.axis = k.bahn.axis; c.dir = k.bahn.dir; c.s = c.axis === 'x' ? p.x : p.z; }
      c.tempoJetzt = Math.abs(k.vl);
      if (w) { if (flach) w.gier = k.gier; w.v = k.vl; w.dGier = flach ? k.a.y : 0; w.lenk = k.lenk; w.rutsch = k.quietsch; w.nick = m.rotation.x; w.roll = m.rotation.z; w.vy = k.v.y; w.hit = Math.max(0, (w.hit || 0) - dt); }
      o.raeder(m, k.vl, dt); const rad = (R && R.radius) || .35;
      for (const r of k.raeder) {
        const q = r.q; if (!q) continue; const y = q.y36 - (r.weg === undefined ? 0 : r.weg) - (r.platt ? .05 : 0); q.steer.position.y += (y - q.steer.position.y) * Math.min(1, dt * 26); if (q.front) q.steer.rotation.y = k.lenk; if (r.block || !flach) q.roll.rotation.x -= k.vl * Math.min(dt, .1) / rad;
      }
      if (A.schrott) { const zeig = k.U[1] < .86 || k.luft > .35; if (zeig !== !!k.unter39) { k.unter39 = zeig; A.schrott.unterboden(m, zeig); } for (const r of k.raeder) if (r.ab && r.kontakt && Math.abs(k.vl) > 2 && (r.fk = (r.fk || 0) - dt) <= 0) { r.fk = .06; o.funken(V(r.px, r.py + .04, r.pz), .45, 0xffb45a); } }
      if (R && R.brake && (k.E.brems > .1 && k.vl > .3 || k.E.hand)) R.brake.color.setHex(0xff4038);
      if (k.schabt > 0) { k.schabt -= dt; if (Math.hypot(k.v.x, k.v.z) > 2.5 && (k.fk = (k.fk || 0) - dt) <= 0 && k.stoss) { k.fk = .07; o.funken(V(k.stoss.x, k.stoss.y + .05, k.stoss.z), .5, 0xffc27a); } }
    }

    /* ================= Umgekippt ================= */
    const _q = new T.Quaternion(), _e = new T.Euler();
    /* ================= Druckwelle, Fels, Blitz: Kräfte werfen Wagen =================
       [waagerecht, hoch] in m/s für einen Wagen von 1,4 t. Schwere Wagen fliegen entsprechend weniger. */
    const SCHUB = { explosion: [6.2, 5.4], rakete: [4.8, 3.4], kern: [9.5, 6.2], wucht: [4.2, 5.6], fels: [5.6, 2.4], stoss: [4, 1.7], blitz: [2.2, 1.9], donner: [4.2, 4.6], sturm: [2.6, 3.0], spreng: [3.8, 2.8], birne: [6, 2.2], speer: [1.7, .7] }; W.SCHUB = SCHUB;
    W.schleudern = function (c, ort, kraft, art) {
      const s = SCHUB[art]; if (!s || !(kraft > .05) || !c || !c.mesh || c.aufgeladen300 || !W.an() || (c.schub39 || 0) > o.zeit()) return false; const m = c.mesh.position; if (Math.hypot(m.x - P.pos.x, m.z - P.pos.z) > 140) return false;
      const k = c.k36 || (c.held ? auf(c) : befreie(c)); if (!k) return false; c.schub39 = o.zeit() + (art === 'sturm' ? .12 : .22); const f = klemm(kraft, 0, 1.6) / Math.pow(k.K.masse / 1400, .8) * (c === F.auto ? .55 : 1), dx = m.x - ort.x, dz = m.z - ort.z, l = Math.hypot(dx, dz) || 1;
      const ux = dx / l, uz = dz / l, wy = s[1] * f, arm = Math.abs(ux * k.fx + uz * k.fz) * k.hl * .5 + Math.abs(ux * k.fz - uz * k.fx) * k.hb * .85, traeg = .30 + arm * arm * .55, dreh = klemm(wy * .34 * arm / traeg, 0, 5.2);
      /* Die nahe Seite hebt zuerst ab: Reicht der Schwung, überschlägt er sich. */
      W.S.wurf(k, ux * s[0] * f, wy, uz * s[0] * f, uz * dreh, klemm((dx * k.fx + dz * k.fz) * (dx * k.fz - dz * k.fx) * .12, -1, 1) * f, -ux * dreh); k.still = 0; k.t36 = 0; W.zahl.geworfen = (W.zahl.geworfen || 0) + 1; return true;
    };
    function kippen(c, k, dt) {
      if (k.dreh36) {
        const D = k.dreh36; D.t += dt; const u = klemm(D.t / D.d, 0, 1), s = u * u * (3 - 2 * u); _q.copy(D.q0).slerp(D.q1, s); W.S.lage(k, D.x, D.y0 + (D.y1 - D.y0) * s + Math.sin(Math.PI * u) * .55, D.z, { x: _q.x, y: _q.y, z: _q.z, w: _q.w });
        if (u >= 1) { k.dreh36 = null; for (const r of k.raeder) r.h = null; o.SFX.crash(.07, 0); o.staub(V(D.x, D.y1, D.z), .8); if (F.auto === c) o.wackel(.10); } return;
      }
      const um = k.U[1] < .5; if (!um) { k.umT = 0; k.gesagt = false; return; } if (!k.umT) W.zahl.gekippt++;
      k.umT = (k.umT || 0) + dt; if (Math.hypot(k.v.x, k.v.y, k.v.z) > 1.6) { k.umT = Math.min(k.umT, .3); return; }
      const ich = F.auto === c; if (ich && k.umT > .55 && !k.gesagt) { k.gesagt = true; o.popupScreen(o.touch ? 'Umgekippt – der Wagen richtet sich gleich auf' : 'Umgekippt! R: aufrichten · C: aussteigen'); }
      if (ich && (k.umT > 3.8 || o.touch && k.umT > 2) || c.ki && k.umT > 1.2) W.richteAuf(c);
    }
    W.richteAuf = function (c) {
      const k = c && c.k36; if (!k || k.dreh36) return false; const g = c.held ? c.held.gier : k.gier, y = o.groundY(k.p.x, k.p.z, k.p.y + .5);
      k.dreh36 = { t: 0, d: .8, x: k.p.x, z: k.p.z, y0: k.p.y, y1: y + .03, q0: new T.Quaternion(k.q.x, k.q.y, k.q.z, k.q.w), q1: new T.Quaternion().setFromEuler(_e.set(0, g, 0, 'YXZ')) }; W.zahl.aufgerichtet++; o.SFX.blech(.09); return true;
    };
    /* Wer daneben steht, stellt einen liegenden Wagen wieder hin. */
    W.liegtNah = function () {
      let b = null, bd = 3.6; for (const c of [...F.wagen, ...W.liegt.map((l) => l.c)]) { const m = c.mesh; if (!m || c === F.auto || c.k36 && c.k36.dreh36 || c.aufgeladen300) continue; const d = Math.hypot(m.position.x - P.pos.x, m.position.z - P.pos.z); if (d > bd + 2 || Math.abs(m.position.y - P.pos.y) > 3 || Math.hypot(c.vx || 0, c.vz || 0) > 1) continue; if (_o.set(0, 1, 0).applyQuaternion(m.quaternion).y > .5) continue; const n = d - A.halb(c)[1] * .5; if (n < bd) { bd = n; b = c; } } return b;
    };
    W.hilfAuf = function (c) { const neu = !c.k36, k = auf(c); if (!k) return false; if (neu && !c.held) { k.tot = k.rollt = true; k.t36 = 0; W.unfall.push(c); W.liegt = W.liegt.filter((l) => l.c !== c); } W.S.lies(k); return W.richteAuf(c); };
    W.gekippt = (c) => !!(c && c.k36 && c.k36.U[1] < .5);
    /* Auf die Strasse zurueck (Taste R) */
    W.setze = (c, x, y, z, gier) => { const k = c.k36; if (k) { k.dreh36 = null; W.S.setze(k, x, y, z, gier); merke(c, k); } };

    /* Festgefahren mit der Nase an der Wand: mit Gas und Lenkung dreht er sich frei. */
    function freilenken(c, k, dt) {
      k.wandT = Math.max(0, (k.wandT || 0) - dt); const E = k.E, av = Math.hypot(k.v.x, k.v.z); if (av > 2.4 || k.tot || k.U[1] < .8 || !(E.gas > .1 || E.brems > .1)) { k.fest = 0; return; }
      const N = W.S.anWand(k); if (N) { k.nx = N[0]; k.nz = N[1]; k.klebt = .2; } else if (!((k.klebt = (k.klebt || 0) - dt) > 0)) { k.fest = 0; return; }
      const vor = E.gas >= E.brems ? 1 : -1, an = -(k.fx * k.nx + k.fz * k.nz) * vor; if (an < .12) return;
      k.fest = (k.fest || 0) + dt; let r = E.lenk; if (Math.abs(r) < .1) { const q = k.fx * k.nz - k.fz * k.nx; r = k.fest > .7 ? -Math.sign(q || 1) * vor * .8 : 0; } if (Math.abs(r) < .05) return;
      W.S.drehe(k, klemm(r * vor * 1.6, -1.6, 1.6)); W.S.tempo(k, k.nx * 1.2 - k.fx * vor * .4, k.nz * 1.2 - k.fz * vor * .4);
    }

    /* ================= Nach dem Unfall ================= */
    function ruht(c, k, dt) {
      const still = Math.hypot(k.v.x, k.v.y, k.v.z) < .16 && Math.hypot(k.a.x, k.a.y, k.a.z) < .16; k.still = still ? (k.still || 0) + dt : 0; k.t36 = (k.t36 || 0) + dt; return k.still > .6 || k.t36 > 14 && k.kontakt > 1;
    }
    function ablegen(c, k) {
      const steht = k.U[1] > .85, bahn = k.bahn; ab(c); c.vx = c.vz = 0; c.tempoJetzt = 0; if (!steht && !c.kaputt) F.treffer224(c, { x: c.mesh.position.x, y: c.mesh.position.y + .4, z: c.mesh.position.z }, 3);
      if (c.park300) { c.schub = null; return; } const X = c.axis === 'x', p = c.mesh.position, quer = Math.abs((X ? p.z : p.x) - c.lane), soll = X ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : c.dir > 0 ? 0 : Math.PI, d = Math.abs(Math.atan2(Math.sin(c.mesh.rotation.y - soll), Math.cos(c.mesh.rotation.y - soll)));
      if (steht && !c.kaputt && bahn && quer < 1.7 && d < .55) { c.schub = { x: 0, z: 0, d: 0, t: .2 }; return; }       // kurz sammeln, dann sanft zurueck in die Spur
      c.schub = { x: 0, z: 0, d: 0, t: 9, k36: true }; c.blinkt = 2; W.liegt.push({ c, t: 0, n: k.heim ? k.heim.n : 0 });
    }
    /* Wer noch fahren kann, rangiert selbst zurueck auf seine Spur: vor, zurueck,
       und er wartet, solange jemand im Weg ist. Sonst staute sich dahinter alles. */
    function heim(c, L) {
      const k = auf(c); if (!k) return; k.tot = k.rollt = false; k.heim = { t: 0, n: L.n + 1, uhr: 0, r: false }; k.bahn = { axis: c.axis, dir: c.dir }; c.blinkt = 2; W.unfall.push(c); W.zahl.heim = (W.zahl.heim || 0) + 1;
    }
    function frei(c, k, ri) {
      const x = k.p.x + k.fx * ri * (k.hl + 1.5), z = k.p.z + k.fz * ri * (k.hl + 1.5), r = k.hb + .25;
      for (const a of o.cars) { if (a === c || a.aus || !a.mesh) continue; const q = a.mesh.position, dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 81) continue; const [ab, al] = A.halb(a), s = Math.sin(a.mesh.rotation.y), g = Math.cos(a.mesh.rotation.y); if (Math.hypot(Math.max(0, Math.abs(dx * s + dz * g) - al), Math.max(0, Math.abs(dx * g - dz * s) - ab)) < r) return false; }
      for (const w of k.wand || []) if (x > w.x0 - r && x < w.x1 + r && z > w.z0 - r && z < w.z1 + r) return false;
      if (Math.hypot(P.pos.x - x, P.pos.z - z) < 2.4 && Math.abs(P.pos.y - k.p.y) < 2) return false; for (const m of o.civilians || []) if (m.pos && Math.abs(m.pos.x - x) < 1.9 && Math.abs(m.pos.z - z) < 1.9) return false; return !loch(x, z, k.p.y);
    }
    function heimLenken(c, k, dt) {
      const H = k.heim, X = k.bahn.axis === 'x', d = k.bahn.dir, zx = X ? d * 7 : c.lane - k.p.x, zz = X ? c.lane - k.p.z : d * 7, w = Math.atan2(zx, zz) - k.gier, ab = Math.atan2(Math.sin(w), Math.cos(w)), E = k.E; H.t += dt;
      if ((H.uhr -= dt) <= 0) { const v = frei(c, k, 1), h = frei(c, k, -1); H.r = Math.abs(ab) > 1.05 ? !H.r : false; if (H.r && !h) H.r = false; if (!H.r && !v && h) H.r = true; H.uhr = H.r ? 1.6 : 2.3; }
      const soll = frei(c, k, H.r ? -1 : 1) ? (H.r ? -2.6 : Math.abs(ab) > .5 ? 2.9 : 4.4) : 0; E.lenk = (H.r ? -1 : 1) * klemm(ab * 1.7, -1, 1); E.ki = true; E.hand = !soll; E.gas = soll > 0 && k.vl < soll ? .5 : 0; E.brems = soll < 0 ? (k.vl > soll ? .5 : 0) : k.vl > soll + .8 ? .5 : 0;
      const quer = Math.abs(X ? k.p.z - c.lane : k.p.x - c.lane), s = X ? (d > 0 ? Math.PI / 2 : -Math.PI / 2) : d > 0 ? 0 : Math.PI, dw = Math.abs(Math.atan2(Math.sin(k.gier - s), Math.cos(k.gier - s))); return quer < .75 && dw < .28 || H.t > 26;
    }
    /* Liegengebliebene stehen mit Warnblinker, bis niemand mehr hinsieht. */
    function aufraeumen(dt) {
      for (let i = W.liegt.length - 1; i >= 0; i--) {
        const L = W.liegt[i], c = L.c, m = c.mesh; L.t += dt; if (!m || c.held || c.k36 || c.aufgeladen300 || !c.schub && !c.kaputt) { W.liegt.splice(i, 1); continue; } const w = c.schaden300; if (w && w.brand300) continue;
        const d = Math.hypot(m.position.x - P.pos.x, m.position.z - P.pos.z), da = !!(o.imBild && o.imBild(m.position));
        if (!(d > 95 && !(d < 150 && da)) && !(L.t > 35 && d > 32 && !da)) { if (!c.kaputt && !c.leer && L.t > 2.2 && L.n < 3 && _o.set(0, 1, 0).applyQuaternion(m.quaternion).y > .85) { W.liegt.splice(i, 1); heim(c, L); } continue; }
        W.liegt.splice(i, 1); A.vergiss(c); if (m.userData.schrott39 && o.neuerWagen) { A.schrott && A.schrott.vergiss(c); o.neuerWagen(c); } c.schub = null; c.kaputt = false; c.leer = false; c.blinkt = 0; c.schaden300 = null; c.reifen36 = null; c.kurve = 0; c.kreuzung = null; c.mesh.visible = false; c.mesh.rotation.set(0, c.axis === 'x' ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : c.dir > 0 ? 0 : Math.PI, 0); if (c.axis === 'x') c.mesh.position.set(c.s, 0, c.lane); else c.mesh.position.set(c.lane, 0, c.s);
      }
    }

    /* ================= Reifenspuren: ein Netz, ein Zeichenaufruf ================= */
    const MAX = o.touch ? 260 : 900; let sp = null, sn = 0, voll = 0, blass = 0;
    function spurNetz() {
      const g = new T.BufferGeometry(), I = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(MAX * 12), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(MAX * 16), 4).setUsage(T.DynamicDrawUsage)); g.setIndex(new T.BufferAttribute(I, 1));
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide })); m.name = 'Reifenspuren'; m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => {}; g.setDrawRange(0, 0); o.szene.add(m); sp = { m, g, p: g.attributes.position, c: g.attributes.color, zeit: new Float32Array(MAX), a: new Float32Array(MAX) };
    }
    function spur(k, r, stark, breit) {
      const x = r.px, y = r.py + .014, z = r.pz, L = r.spur; if (!L) { r.spur = { x, y, z, qx: null, qz: null }; return; } const dx = x - L.x, dz = z - L.z, l = Math.hypot(dx, dz); if (l < .16) return; if (l > 2.4 || Math.abs(y - L.y) > .35) { r.spur = { x, y, z, qx: null, qz: null }; return; }
      if (!sp) spurNetz(); const qx = dz / l * breit, qz = -dx / l * breit, ax = L.qx === null ? qx : L.qx, az = L.qz === null ? qz : L.qz, i = sn, P3 = sp.p.array, C = sp.c.array; P3.set([L.x - ax, L.y, L.z - az, L.x + ax, L.y, L.z + az, x - qx, y, z - qz, x + qx, y, z + qz], i * 12);
      for (let j = 0; j < 4; j++) C.set([.018, .018, .02, j < 2 ? L.a || stark : stark], i * 16 + j * 4); sp.a[i] = stark; sp.zeit[i] = o.zeit(); sp.p.needsUpdate = sp.c.needsUpdate = true; sn = (sn + 1) % MAX; voll = Math.min(MAX, voll + 1); sp.g.setDrawRange(0, voll * 6); L.x = x; L.y = y; L.z = z; L.qx = qx; L.qz = qz; L.a = stark;
    }
    function spuren(c, k, dt) {
      const nass = o.nass224 ? o.nass224() : 0, breit = k.art === 'bus' || k.art === 'lkw' ? .15 : .105; let qualm = 0, ort = null;
      for (const r of k.raeder) { const s = r.kontakt ? (r.block ? r.rutsch * .8 : r.rutsch) + (r.platt && Math.abs(k.vl) > 4 ? 1.4 : 0) : 0; if (s > 1.5 && k.U[1] > .8) { spur(k, r, klemm(.16 + s * .055, 0, .58) * (1 - .7 * nass), breit); if (s > 4 && s > qualm) { qualm = s; ort = r; } } else r.spur = null; }
      if (ort && nass < .4 && (k.qualm = (k.qualm || 0) - dt) <= 0) { k.qualm = .11; rauch(ort, qualm); }
    }
    function rauch(r, s) { const U = o.unfall && o.unfall(); if (U && U.wolke) { const h = .74; U.wolke(V(r.px, r.py + .12, r.pz), V((Math.random() - .5) * .8, .5, (Math.random() - .5) * .8), .9, .34 + .02 * Math.min(s, 12), [h, h, h + .01], .17 + .012 * Math.min(s, 12)); } }
    function verblassen() { if (!sp || !voll) return; const t = o.zeit(); let neu = false; for (let n = 0; n < 24; n++) { blass = (blass + 1) % MAX; const a = sp.a[blass]; if (!(a > 0)) continue; const alt = t - sp.zeit[blass]; if (alt < 25) continue; const v = Math.max(0, 1 - (alt - 25) / 20), C = sp.c.array; for (let j = 0; j < 4; j++) C[blass * 16 + j * 4 + 3] = a * v; if (v <= 0) sp.a[blass] = 0; neu = true; } if (neu) sp.c.needsUpdate = true; }

    /* ================= Ein Bild ================= */
    W.abbauen = function () { for (const c of [...F.wagen, ...W.unfall]) if (c.k36) { const k = c.k36; ab(c); if (c.held) { c.mesh.position.y = o.groundY(c.mesh.position.x, c.mesh.position.z, c.mesh.position.y + .5); c.mesh.rotation.set(0, c.held.gier, 0); c.held.nick = c.held.roll = 0; for (const r of k.raeder) if (r.q) r.q.steer.position.y = r.q.y36; } else c.schub = { x: 0, z: 0, d: 0, t: .1 }; } W.unfall.length = 0; };
    /* E: Eingabe des Helden (oder null). Liefert true, wenn gerechnet wurde. */
    /* 3.13: Bricht die Physikbibliothek mitten im Schritt ab, bleibt ihr Raum gesperrt. Dann werden alle Wagen
       geloest und im naechsten Bild in einem neuen Raum wieder aufgesetzt, statt dass jedes Bild abbricht. */
    W.takt = function (dt, E) {
      try { return taktRoh(dt, E); } catch (e) {
        W.zahl.abbrueche = (W.zahl.abbrueche || 0) + 1; if (W.zahl.abbrueche < 4) console.warn('Fahrphysik neu aufgesetzt', String(e && e.message || e).slice(0, 160)); else if (W.zahl.abbrueche > 12) W.modell = 'alt';
        for (const c of [...F.wagen, ...W.unfall, ...o.cars]) if (c && c.k36) c.k36 = null; W.S = null; return true;
      }
    };
    function taktRoh(dt, E) {
      if (!W.an()) { if (W.S && W.S.alle.size) W.abbauen(); return false; }
      const t0 = performance.now(), S = W.S; S.hilfe = W.hilfe; aufraeumen(dt); verblassen();
      for (const c of F.wagen) {
        const w = c.held; if (c.aufgeladen300 || !c.mesh || !w) { if (c.k36) ab(c); continue; }
        const e = c === F.auto ? E : c.ki ? (c.kaputt ? LEER : c.ki(c, dt)) : LEER; if (!c.k36) { if (!(c === F.auto || c.ki || Math.hypot(c.vx || 0, c.vz || 0) > .3 || Math.abs(w.dGier) > .05)) continue; auf(c); }
        const k = c.k36, L = k.alt, p = c.mesh.position; if (!!c.ki !== k.kiWagen) { ab(c); auf(c); }
        const K = c.k36; if (Math.abs(p.x - L.x) + Math.abs(p.z - L.z) > .02 || Math.abs(p.y - L.y) > .05 || Math.abs(Math.atan2(Math.sin(w.gier - L.g), Math.cos(w.gier - L.g))) > .01) { S.setze(K, p.x, p.y, p.z, w.gier); K.dreh36 = null; S.tempo(K, c.vx, c.vz); }       // jemand hat ihn umgesetzt (Mission, Taste R)
        else if (Math.abs(c.vx - L.vx) + Math.abs(c.vz - L.vz) > .01) S.tempo(K, c.vx, c.vz); if (Math.abs(w.dGier - L.d) > .01) S.drehe(K, w.dGier);
        K.E.gas = e.gas; K.E.brems = e.brems; K.E.lenk = e.lenk; K.E.hand = !!e.hand; K.E.ki = !!c.ki; if (c !== F.auto && !c.ki) K.E.brems = .5; if (w.strom > 0) w.strom -= dt;
        K.tot = !!c.kaputt || c !== F.auto && !c.ki; K.rollt = K.tot; K.kraft = (w.strom > 0 ? .2 : 1) * (1 - .30 * klemm((w.schaden - 52) / 40, 0, 1)); K.hilfe = c.ki ? 1 : undefined;
        K.haft = 1 - Math.min(.28, ((w.teile300 && w.teile300.reifen) || 0) / 200) - .13 * klemm((w.schaden - 40) / 60, 0, 1);
      }
      for (const c of W.unfall) if (c.k36 && c.k36.heim) c.k36.fertig = heimLenken(c, c.k36, dt); else if (c.k36 && c.k36.t36 > .45 && !c.kaputt) c.k36.E.brems = .62;      // Schreckmoment, dann steht der Fahrer auf der Bremse
      for (let i = W.unfall.length - 1; i >= 0; i--) { const c = W.unfall[i]; if (c.held || !c.mesh || c.aus || c.aufgeladen300 || !o.cars.includes(c)) { W.unfall.splice(i, 1); if (c.held && c.k36) { c.schub = null; c.blinkt = 0; } else if (c.k36) ab(c); } else if (!c.k36.bahn) c.k36.bahn = { axis: c.axis, dir: c.dir }; }
      if (!S.alle.size) { S.neuesBild(); S.altesWeg(); return true; }
      /* Laternen, Tonnen und Poller fallen, bevor der Wagen dran haengen bleibt. */
      if (o.kippen) for (const k of S.alle) { const c = k.c; if (k.U[1] < .7 || k.dreh36) continue; c.vx = k.v.x; c.vz = k.v.z; const weg = o.kippen().fahre(c, k.hb, k.hl, k.fx, k.fz, dt); if (weg > 0) { S.tempo(k, k.v.x * (1 - weg), k.v.z * (1 - weg)); S.waendeNeu(); if (F.auto === c) o.wackel(.05 + weg * .5); if (weg > .12 && c.held) { c.held.schaden += 2; F.verbeulen(c, k.p.x + k.fx * k.hl, k.p.z + k.fz * k.hl, 6.5); } } }
      S.neuesBild(); for (const a of o.cars) { if (a.k36 || a.aus || !a.mesh || a.aufgeladen300) continue; const q = a.mesh.position; let nah = false; for (const k of S.alle) if (Math.abs(q.x - k.p.x) < 24 && Math.abs(q.z - k.p.z) < 24 && Math.abs(q.y - k.p.y) < 3) { nah = true; break; } if (!nah) continue; const [hb, hl] = A.halb(a), v = a.held ? 0 : a.tempoJetzt || 0, g = a.mesh.rotation.y, H = a.mesh.userData.collisionHull; S.hindernis(a, { x: q.x, y: q.y, z: q.z, gier: g, hb, hl, dach: (H && H.roof) || 1.5, vx: Math.sin(g) * v, vz: Math.cos(g) * v }); } S.altesWeg();
      for (const k of S.alle) kippen(k.c, k, dt);
      S.schritt(dt);
      for (const k of [...S.alle]) {
        const c = k.c; if (c.k36 !== k) continue; treffer(c, k); if (c.held && !k.dreh36) freilenken(c, k, dt); W.S.lies(k); nach(c, k, dt); spuren(c, k, dt);
        if (c === F.auto) { const x = c.vx, z = c.vz; A.leute(c); if (c.vx !== x || c.vz !== z) S.tempo(k, c.vx, c.vz); }
        merke(c, k); if (c === F.auto || c.ki || k.dreh36) { k.still = 0; k.t36 = 0; continue; }
        if (k.heim && !k.fertig && !c.kaputt) { k.still = 0; continue; }
        if (k.fertig || ruht(c, k, dt)) { if (c.held) { ab(c); c.vx = c.vz = c.held.v = c.held.dGier = 0; c.tempoJetzt = 0; } else { const i = W.unfall.indexOf(c); if (i >= 0) W.unfall.splice(i, 1); ablegen(c, k); } }
      }
      W.zahl.ms += (performance.now() - t0 - W.zahl.ms) * .05; return true;
    }

    /* Der Held sitzt fest im Wagen: erst wie bisher in den aufrechten Wagen
       setzen (Haende, Fuesse, Sitz), dann Wagen und Figur gemeinsam neigen. */
    const _a = new T.Quaternion(), _b = new T.Quaternion(), _p = V(), _r = V();
    W.sitz = function (c, w, dt, setzen, figur) {
      const m = c.mesh, k = c.k36; if (!k || w.ein || Math.abs(m.rotation.x) + Math.abs(m.rotation.z) < .004) { setzen(c, w, dt); return; }
      _a.copy(m.quaternion); m.rotation.set(0, w.gier, 0); m.updateMatrixWorld(true); setzen(c, w, dt); _b.copy(m.quaternion).invert().premultiply(_a); m.quaternion.copy(_a); m.updateMatrixWorld(true);
      const r = figur(); if (!r) return; _p.copy(r.position).sub(m.position).applyQuaternion(_b).add(m.position); r.position.copy(_p); r.quaternion.premultiply(_b); r.updateMatrixWorld(true);
    };
    W.hindernisse = () => { const l = W.unfall.slice(); for (const q of W.liegt) l.push(q.c); return l; };
    W.stand = () => ({ an: W.an(), modell: W.modell, hilfe: W.hilfe, koerper: W.S ? W.S.alle.size : 0, gaeste: W.S ? W.S.gaeste.size : 0, waende: W.S ? W.S.waende.size : 0, unfall: W.unfall.length, liegt: W.liegt.length, spuren: voll, zahl: W.zahl }); return W;
  };
})();
