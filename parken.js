/* ======================= Ein- und ausparken =======================
   Geparkte Wagen stehen nicht ewig: In der Naehe des Helden blinkt einer,
   wartet auf eine Luecke und faehrt los. Andere halten neben einem freien
   Platz, setzen rueckwaerts hinein, und jemand steigt aus.
   Die Zahl der Wagen bleibt gleich: Wer ausparkt, uebernimmt den Platz eines
   Wagens, der weit weg und ausser Sicht war; wer einparkt, gibt ihn zurueck.

   window.CITY_PARKEN(o) -> { fahre, takt, stand } */
(function () {
  'use strict';
  window.CITY_PARKEN = function (o) {
    const S = { zaehler: { raus: 0, rein: 0, gewartet: 0, abbruch: 0 }, an: [], vorrat: [] }; let keim = 0x19e377b1, cdR = 1.8, cdE = 4; const zf = () => { keim ^= keim << 13; keim ^= keim >>> 17; keim ^= keim << 5; return (keim >>> 0) / 4294967296; }, klemm = (x, a, b) => x < a ? a : x > b ? b : x, gl = (u) => { u = klemm(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); }, dgl = (u) => { u = klemm(u, 0, 1); return 30 * u * u * (u - 1) * (u - 1); };
    const RAUS = 9.5, REIN = 6.4;
    /* Der Platz am Bordstein, umgerechnet auf die Strasse: Achse der Fahrt, Spur, Richtung */
    function lage(p) { const achse = p.achse === 'x' ? 'z' : 'x', q = p.achse === 'x' ? p.x : p.z, s = p.achse === 'x' ? p.z : p.x, dir = (achse === 'x' ? Math.sin(p.ry) : Math.cos(p.ry)) > 0 ? 1 : -1, M = o.spuren(p.achse, p.linie, dir); if (!M.length) return null; let lane = null; for (const l of M) if (Math.sign(l - p.linie) === Math.sign(q - p.linie) && (lane === null || Math.abs(l - q) < Math.abs(lane - q))) lane = l; if (lane === null || Math.abs(lane - q) > 4.4 || Math.abs(lane - q) < 1) return null; return { achse, q, s, dir, lane }; }
    const imWeg = (k, L, hinten, vorn, ausser, geduld) => o.cars.some((c) => { if (c === ausser || c.aus || c.manoever || c.axis !== L.achse || Math.abs(c.lane + (c.quer || 0) - L.lane) > 1.6 && !c.bogen) return false; const m = c.mesh.position, d = ((L.achse === 'x' ? m.x : m.z) - k) * L.dir; /* Wer hinten steht und wartet, laesst einen heraus. */ if (geduld > 5 && (c.tempoJetzt || 0) < 1 && d < -4.6) return false; return Math.abs((L.achse === 'x' ? m.z : m.x) - L.lane) < 2 && d > -hinten - (c.tempoJetzt || 0) * 1.5 && d < vorn; });
    const wegBisKreuzung = (L, s) => o.linien(L.achse).reduce((b, l) => { const d = (l - s) * L.dir; return d > 0 && d < b ? d : b; }, 999);
    const held = () => o.held(), weit = (p) => { const h = held(); return Math.hypot(p.x - h.x, p.z - h.z); };
    const leuteDa = (x, z) => o.leuteNah(x, z).some((c) => c.state !== 'hurt' && Math.abs(c.pos.x - x) < 2.6 && Math.abs(c.pos.z - z) < 2.6 && o.asphalt(c.pos.x, c.pos.z)) || Math.hypot(held().x - x, held().z - z) < 3.2 && held().y < 2.4;
    const spender = () => { const h = held(); let b = null, bd = 94; for (const c of o.cars) { if (!c.typ || c.typ.art !== 'pkw' || !frei(c)) continue; const m = c.mesh.position, d = Math.hypot(m.x - h.x, m.z - h.z); if (d > bd && !o.sichtbar(m.x, m.z, 420)) { bd = d; b = c; } } return b; };
    const frei = (c) => !c.schaden300 && !c.held && !c.aus && !c.flucht && !c.notfall && !c.jagdZiel && !c.eventId && !c.auftrag && !c.bogen && !c.um && !c.sirene && !c.dieb && !c.taxiHalt && !c.fest && !c.manoever && !c.leer && !c.kaputt && !c.eigen;
    function stelle(c, L, s, q, ds, dq) { const m = c.mesh; m.position.set(L.achse === 'x' ? s : q, 0, L.achse === 'x' ? q : s); const v = L.achse === 'x' ? [ds * L.dir, dq] : [dq, ds * L.dir]; m.rotation.set(0, Math.atan2(v[0], v[1]), 0); c.axis = L.achse; c.lane = L.lane; c.dir = L.dir; c.s = s; c.quer = 0; }
    function sauber(c) { c.plan = c.will = c.planId = null; c.um = null; c.quer = 0; c.kurve = 0; c.kreuzung = null; c.offen = 0; c.gleitX = c.gleitZ = 0; c.stauT = c.umT = c.wartBogen = c.raeumT = 0; c.fussgaenger = 0; c.blinkt = 0; }

    /* ================= Los: ausparken ================= */
    function raus() {
      const l = []; for (const p of o.park) { if (p.weg || p.art !== 'pkw') continue; const d = weit(p); if (d < 7 || d > 84 || held().y > 45) continue; l.push(p); } l.sort((a,b)=>weit(a)-weit(b)); for (let v = 0; v < 12 && l.length; v++) {
        const p = l.shift(), L = lage(p); if (!L || wegBisKreuzung(L, L.s) < 17.5 || o.gesperrt(p.x, p.z)) continue; const c = spender(); if (!c) return false;
        const fahrer = o.fahrer && o.fahrer(p);
        if(o.fahrer && !fahrer)continue;
        const neu = o.loesen(p); if (!neu) continue; const alt = c.mesh; alt.visible = false; o.vergiss(alt); o.raus(alt); if (S.vorrat.length < 6) S.vorrat.push(alt); c.mesh = neu; c.typ = o.typ(p); sauber(c); c.tempoJetzt = 0; c.manoever = { art: 'raus', L, p, t: 0, u: 0, v: 0, q0: L.q, s0: L.s }; stelle(c, L, L.s, L.q, 1, 0);
        if(fahrer && o.steigEin) {
          const ein=o.steigEin(c,fahrer);
          if(!ein){c.manoever.art='steht';c.manoever.t=1.6}
          else c.manoever.ein=ein;
        }
        S.an.push(c); return true; } return false;
    }
    /* ================= Rein: rueckwaerts einparken ================= */
    function rein() {
      const l = o.park.filter((p) => p.weg && p.art === 'pkw' && !p.belegt && !S.an.some(c=>c.manoever?.p===p) && weit(p) < 86 && weit(p) > 6 && !o.steht(p.x, p.z, 4)); if (!l.length || held().y > 45) return false; for(const p of l.sort((a,b)=>weit(a)-weit(b))){
      const L=lage(p); if(!L || wegBisKreuzung(L,L.s)<17.5 || o.gesperrt(p.x,p.z))continue; const ziel = L.s + L.dir * REIN;
      let b = null, bd = 95; const passt = (c) => c.typ && c.typ.art === 'pkw' && frei(c) && c.typ.laenge / 2 <= p.halbL + .05; for (const c of o.cars) { if (!passt(c) || c.axis !== L.achse || c.dir !== L.dir || Math.abs(c.lane - L.lane) > .5 || c.plan || c.will) continue; const d = (ziel - c.s) * L.dir; const v=c.tempoJetzt||0; if (d < 6 + v*.6 + v*v/7 || d > bd || o.linien(L.achse).some((k) => (k - c.s) * L.dir > 0 && (ziel - k) * L.dir > 0)) continue; bd = d; b = c; } if (!b) b = o.bringe(passt, { achse: L.achse, linie: p.linie, dir: L.dir, lane: L.lane, s: ziel }); if (!b || !b.mesh) continue;
      b.taxiHalt = { s: ziel, vor: 0 }; b.parkt = { L, p, t: 0 }; p.belegt = true; S.an.push(b); return true;
      }
      return false;
    }
    function fertig(c, gut) { const i = S.an.indexOf(c); if (i >= 0) S.an.splice(i, 1); if (c.parkt) { c.parkt.p.belegt = false; c.parkt = null; if (!gut) c.taxiHalt = null; } if (!gut) S.zaehler.abbruch++; }

    /* Je Bild fuer Wagen im Manoever, gerufen aus der Schleife des Verkehrs */
    S.fahre = function (c, dt) {
      const M = c.manoever, L = M.L; if (M.art === 'wartet') { c.mesh.visible = false; c.tempoJetzt = 0; return; } M.t += dt;
      if (M.art === 'raus') {
        if(M.ein){
          c.tempoJetzt=0;
          if(!M.ein.fertig && M.t<16)return;
          c.wartetFahrer=false;
          if(!M.ein.sitzt){
            // Person ist vor dem Einsteigen geflohen. Das Auto bleibt geparkt.
            M.art='steht';M.raus=null;M.t=1.6;return;
          }
          M.ein=null;M.t=0;
        }
        c.blinkt = 1; if (M.t < 1.3) return;
        if (M.u === 0 && (imWeg(L.s, L, 11, 13, c, M.t) || leuteDa(c.mesh.position.x, c.mesh.position.z))) { if (!M.wart) { M.wart = true; S.zaehler.gewartet++; } if (M.t > 40) { M.t = 1.3; } return; }
        const x = c.mesh.position.x, z = c.mesh.position.z, w = c.mesh.rotation.y, eng = M.u > 0 && leuteDa(x + Math.sin(w) * 4, z + Math.cos(w) * 4); M.v += klemm((eng ? 0 : 1.4 + 4.4 * M.u) - M.v, -5 * dt, 1.9 * dt); M.u += M.v * dt / RAUS; const u = Math.min(1, M.u), dq = (L.lane - M.q0) * dgl(u) / RAUS; stelle(c, L, M.s0 + L.dir * RAUS * M.u, M.q0 + (L.lane - M.q0) * gl(u), 1, dq); c.lenk = klemm(dq * 2, -.5, .5); c.tempoJetzt = M.v;
        if (M.u >= 1) { sauber(c); c.manoever = null; c.speed = o.tempo(L.achse === 'x' ? 'z' : 'x', M.p.linie); c.tempoJetzt = M.v; o.grenzenSetzen(c); S.zaehler.raus++; fertig(c, true); } return;
      }
      if (M.art === 'rein') {
        c.blinkt = -1; if (M.t < .9) { c.tempoJetzt = 0; return; } const u0 = klemm(M.u, 0, 1), voll = o.hinten && u0 < .75 && o.hinten(c, .9); if (voll && (M.stau = (M.stau || 0) + dt) > 9 && M.u < .05) { fertig(c, false); c.manoever = null; c.blinkt = 0; return; } const eng = voll || leuteDa(c.mesh.position.x - Math.sin(c.mesh.rotation.y) * 3.4, c.mesh.position.z - Math.cos(c.mesh.rotation.y) * 3.4); M.v += klemm((eng ? 0 : u0 > .82 ? .55 : 1.7) - M.v, -4 * dt, 1.4 * dt); M.u += M.v * dt / REIN; const u = Math.min(1, M.u), dq = (M.q1 - L.lane) * dgl(u) / REIN; stelle(c, L, M.s0 - L.dir * REIN * u, L.lane + (M.q1 - L.lane) * gl(u), 1, -dq); c.tempoJetzt = 0;
        if (M.u >= 1) { c.blinkt = 0; M.art = 'steht'; M.t = 0; const w = M.p.ry; c.mesh.rotation.y = w; M.raus = o.steigAus ? o.steigAus(c, M.p) : false; } return;
      }
      if (M.art === 'steht') { c.tempoJetzt = 0; if (M.raus && !M.raus.fertig && M.t < 14 || M.t < 1.6) return; c.taxiHalt = null;
        const p = M.p; o.parke(p, c); fertig(c, true); S.zaehler.rein++; const n = S.vorrat.pop() || o.neuerWagen(); sauber(c); o.dazu(n); n.visible = false; n.position.set(4000, 0, 4000); c.mesh = n; c.typ = o.typPkw; c.manoever = { art: 'wartet', L }; }
    };
    S.takt = function (dt) {
      if (o.pause()) return; for (const c of S.an.slice()) { const Q = c.parkt; if (!Q) continue; Q.t += dt; if (c.held || c.flucht || c.aus || c.kaputt || !c.taxiHalt && !c.manoever || Q.t > 65 && !c.manoever) { fertig(c, false); continue; } if (!c.manoever && (c.tempoJetzt || 0) < .12 && Math.abs((c.taxiHalt.s - c.s) * c.dir) < .5) { c.taxiHalt = null; c.manoever = { art: 'rein', L: Q.L, p: Q.p, t: 0, u: 0, v: 0, s0: c.s, q1: Q.L.q }; const d = (c.s - Q.L.s) * Q.L.dir; c.manoever.s0 = c.s; c.manoever.L = Object.assign({}, Q.L); if (Math.abs(d - REIN) > .6) { fertig(c, false); c.manoever = null; } } }
      if ((cdR -= dt) <= 0) { cdR = 3; if (S.an.length < 3 && raus()) cdR = 4 + zf() * 4; } if ((cdE -= dt) <= 0) { cdE = 3; if (S.an.length < 3 && rein()) cdE = 3.6 + zf() * 4; }
    };
    S.stand = () => ({ an: S.an.map((c) => c.manoever ? c.manoever.art : 'kommt'), vorrat: S.vorrat.length, zaehler: S.zaehler }); return S;
  };
})();
