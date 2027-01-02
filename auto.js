/* ======================= Selbst fahren =======================
   Einsteigen, fahren, aussteigen. Der Wagen bleibt ein normaler Eintrag in
   cars[] (Kennung car.held), nur gerechnet wird er hier statt auf der Spur.
   So sehen ihn Verkehr, Passanten und Gegner ohne Sonderregeln.
   window.CITY_FAHREN(THREE, o) -> { auto, wagen, ein, aus, schritt, ... } */
(function () {
  'use strict';
  window.CITY_FAHREN = function (T, o) {
    const P = o.player, V = (x, y, z) => new T.Vector3(x, y, z), klemm = (x, a, b) => x < a ? a : x > b ? b : x;
    const TYP = {
      /* quer = groesste Querbeschleunigung in m/s2: sie begrenzt, wie eng der
         Wagen bei Tempo einlenkt. So bleibt er auch bei 90 km/h fahrbar. */
      pkw:     { vmax: 27, kraft: 9.0, brems: 19, griff: 7.5, lenk: .62, stand: 2.7, quer: 11.5, masse: 1.0, kam: 7.0 },
      sport:   { vmax: 38, kraft: 14.0, brems: 25, griff: 8.5, lenk: .60, stand: 2.7, quer: 15.5, masse: 1.0, kam: 7.0 },
      taxi:    { vmax: 27, kraft: 8.6, brems: 19, griff: 7.2, lenk: .62, stand: 2.7, quer: 11.0, masse: 1.05, kam: 7.2 },
      polizei: { vmax: 34, kraft: 12.0, brems: 23, griff: 8.2, lenk: .62, stand: 2.8, quer: 13.5, masse: 1.1, kam: 7.3 },
      bus:     { vmax: 19, kraft: 4.6, brems: 12, griff: 10, lenk: .62, stand: 5.2, quer: 6.0, masse: 3.4, kam: 13.5 },
      lkw:     { vmax: 21, kraft: 5.2, brems: 13, griff: 10, lenk: .60, stand: 4.6, quer: 6.6, masse: 2.8, kam: 12.2 },
      rtw:     { vmax: 24, kraft: 8.0, brems: 17, griff: 9, lenk: .62, stand: 3.4, quer: 9.0, masse: 1.9, kam: 9.5 } };
    const WG = window.CITY_WAGEN || null; if (WG) WG.richte(T, { szene: o.szene, boden: (x, z, y) => o.groundY(x, z, y) });
    const F = { druck: null, auto: null, wagen: [], kamDist: 7, spruch: 0, sehen: 0, rausCd: 0, tipps: 0 };
    let hud = null, tacho = null, zeile = null;

    const cockpit = (c) => c.mesh.userData.cockpit;
    const werte = (c) => TYP[c.typ.art === 'pkw' && cockpit(c) && cockpit(c).sport ? 'sport' : c.typ.art] || TYP.pkw;
    const halb = (c) => { const h = c.mesh.userData.collisionHull; return h ? [h.halfWidth, h.halfLength] : [c.typ.breite / 2 + .1, c.typ.laenge / 2 + .1]; };

    /* ---- Welcher Wagen steht in Griffweite? ---- */
    function abstand(x, z, ry, hb, hl) {
      const dx = P.pos.x - x, dz = P.pos.z - z, s = Math.sin(ry), c = Math.cos(ry), l = dx * s + dz * c, q = dx * c - dz * s;
      return Math.hypot(Math.max(0, Math.abs(q) - hb), Math.max(0, Math.abs(l) - hl));
    }
    function darf() {
      return !F.auto && F.rausCd <= 0 && !P.dead && (P.onGround || P.platform) && P.state === 'ground' && !P.attack && !P.zip && !P.haeltObjekt && !P.haeltGegner &&
        !P.kabine && !P.zug && !P.symVerwandelt && P.pos.y > -1 && P.pos.y < 3.4 && !o.drinnen();
    }
    function naechstes() {
      if (!darf()) return null;
      let best = null, bd = 1.35;
      for (const c of o.cars) {
        if (c.aus || !c.mesh || c.notfall || c.notfallWeg || c.notfallEinsatz || c.eventId || c.flucht || c.ki || c.leer && !c.held || c.kaputt) continue;
        const m = c.mesh.position; if (Math.abs(m.x - P.pos.x) > 9 || Math.abs(m.z - P.pos.z) > 9 || Math.abs(m.y - P.pos.y) > 3.2) continue;
        if (Math.hypot(c.vx || 0, c.vz || 0) > 7) continue;
        const [hb, hl] = halb(c), d = abstand(m.x, m.z, c.mesh.rotation.y, hb, hl); if (d < bd) { bd = d; best = { c }; }
      }
      for (const p of o.park) {
        if (p.weg || Math.abs(p.x - P.pos.x) > 6 || Math.abs(p.z - P.pos.z) > 6) continue;
        const d = abstand(p.x, p.z, p.ry, p.halbB, p.halbL); if (d < bd) { bd = d; best = { p }; }
      }
      return best;
    }
    const NAME = { pkw: 'Auto', taxi: 'Taxi', bus: 'Bus', lkw: 'Lastwagen', polizei: 'Streifenwagen' };
    const art = (k) => k.c ? k.c.typ.art : k.p.art;
    /* Mit dem Netz geht es auch aus der Entfernung: 3 bis 9 m, vor der Figur. */
    function fernes() {
      if (!WG || !darf()) return null; let best = null, bd = 9; const fx = Math.sin(P.facing), fz = Math.cos(P.facing);
      const pruef = (x, z, l, k, weg) => { const dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz); if (weg || d > bd || d < 2.6 + l * .4 || (dx * fx + dz * fz) / d < .80) return; bd = d; best = k; };
      for (const c of o.cars) if (!c.aus && c.mesh && !c.ki && !c.notfall && !c.notfallWeg && !c.notfallEinsatz && !c.eventId && !c.flucht && !(c.leer && !c.held) && !c.kaputt && !(c.mesh.userData.tuer && c.mesh.userData.tuer.weg)) pruef(c.mesh.position.x, c.mesh.position.z, c.typ.laenge / 2, { c }, Math.hypot(c.vx || 0, c.vz || 0) > 5);
      for (const p of o.park) pruef(p.x, p.z, p.halbL || 2.2, { p }, p.weg);
      return best;
    }
    function hinweis() {
      const um = FW && darf() && FW.an() && FW.liegtNah(); if (um) return { text: 'Aufrichten · ' + NAME[um.typ.art], tun: () => { P.facing = Math.atan2(um.mesh.position.x - P.pos.x, um.mesh.position.z - P.pos.z); FW.hilfAuf(um); } };
      const k = naechstes(), schnell = Math.hypot(P.vel.x, P.vel.z) > 6.2;
      if (k) return { text: (schnell && WG && art(k) !== 'bus' ? 'Durchs Fenster · ' : 'Einsteigen · ') + NAME[art(k)] + (WG && !o.touch && !schnell ? ' (halten: Tür abreißen)' : ''), tun: () => {
        if (!WG) return ein(k); if (schnell && art(k) !== 'bus') return ein(k, 'fenster');
        if (o.haelt()) F.druck = { k, t: 0 }; else ein(k, 'normal'); } };
      const ka = o.fernArt ? o.fernArt() : 'netz', f = ka ? fernes() : null; if (f) return { text: ({ netz: 'Tür mit dem Netz aufreißen · ', strahl: 'Tür mit dem Strahl lösen · ', blitz: 'Tür mit einem Blitz lösen · ' })[ka] + NAME[art(f)], tun: () => ein(f, ka) };
      return null;
    }

    /* ---- Einsteigen ---- */
    function ein(k, wie) {
      let c = k.c;
      if (!c) { c = o.ausParken(k.p); if (!c) return; c.ausPark = k.p; o.cars.push(c); }
      if (!c.held) {
        const fahrer = !c.ausPark;
        c.held = { alt: { axis: c.axis, lane: c.lane, dir: c.dir, s: c.s }, v: 0, vq: 0, lenk: 0, gier: c.mesh.rotation.y, dGier: 0, y: c.mesh.position.y, vy: 0, nick: 0, roll: 0, schaden: 0, rauch: 0, hit: 0 };
        uebernehmen224(c); if (o.verkehrLos) o.verkehrLos(c); c.held.v = (c.tempoJetzt || 0) * .3; F.wagen.push(c); c.leer = true; c.mesh.rotation.order = 'YXZ';
        c.held.fahrerDrin = fahrer;
      }
      F.auto = c; const w = c.held; w.t = 0; w.von = P.pos.clone(); w.vonGier = P.facing;
      if (WG) { const m = c.mesh, sx = (P.pos.x - m.position.x) * Math.cos(m.rotation.y) - (P.pos.z - m.position.z) * Math.sin(m.rotation.y), sd = c.typ.art === 'bus' ? -1 : Math.sign(sx) || 1, t = WG.tuer(T, m, c.typ.art, sd); if (t.weg) wie = 'offen'; else if (t.ohneGlas && wie === 'normal') wie = 'fenster'; w.ein = { art: wie || 'normal', t: 0, dauer: { normal: 1.72, reissen: 1.98, netz: 1.30, strahl: 1.42, blitz: 1.42, fenster: .66, offen: .78 }[wie || 'normal'], drueber: t.s !== sd }; } else w.ein = null;
      if(c.ausPark)c.park300=false; if (!w.ein) fahrerWeg(c); w.licht = false; w.steht = 0;
      P.platform = null; P.attackBuffer = null; P.ziel = null; P.vel.set(0, 0, 0); P.onGround = true; P.state = 'ground'; P.duckt = false; P.hockeT = 0;
      F.kamDist = werte(c).kam; if (!w.ein) o.SFX.autotuer(.10); anzeige(true);
      if (F.tipps++ < 2) o.popupScreen(o.touch ? 'Stick: Gas, Bremse, Lenken · Handeln: aussteigen' : 'W Gas · S Bremse · A/D lenken · Leertaste Handbremse · C aussteigen');
    }
    function fahrerWeg(c) {
      if (!c.held.fahrerDrin) return; c.held.fahrerDrin = false; const mu = c.mesh.userData, nat = c.typ.art === 'bus' ? -1 : 1, p = tuer(c, mu.tuer && mu.tuer.s !== nat ? -1 : 1, .95), g = c.mesh.rotation.y; p.x -= Math.sin(g) * 1.5; p.z -= Math.cos(g) * 1.5;
      o.fahrerRaus(c, p); o.popupWorld(['Hey! Mein Auto!', 'Was soll das?!', 'Bring ihn heil zurück!', 'Du bist doch der Held?!'][F.spruch++ % 4], c.mesh.position, '#ffd9a8');
    }
    /* ---- Einsteigen Schritt fuer Schritt ----
       Liefert, wo die Figur gerade ist: sitz = 0 neben dem Wagen, 1 im Sitz.
       normal: hingehen, Griff, Tuer auf, hinein, Tuer zu.
       reissen: mit beiden Haenden ziehen, bis das Scharnier nachgibt.
       netz: Faden an den Griff, Tuer fliegt, hinterher in den Wagen.
       fenster: im Lauf durch die Scheibe. */
    const gl = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    function einstieg(c, dt) {
      const w = c.held, E = w.ein, m = c.mesh, tu = m.userData.tuer; E.t += dt; const t = E.t, einmal = (n, f) => { if (!E[n]) { E[n] = true; f(); } };
      const g = V(tu.griff[0], tu.griff[1], tu.griff[2]); if (!tu.weg) tu.g.localToWorld(g.set(tu.griff[0] - tu.s * Math.abs(tu.griff[0]) + tu.s * .03, tu.griff[1], tu.griff[2] - tu.zs)); else if (E.inHand) g.copy(E.griff); else m.localToWorld(g);
      const q = m.rotation.y, aussen = V(Math.cos(q) * tu.s, 0, -Math.sin(q) * tu.s), vorn = V(Math.sin(q), 0, Math.cos(q)), zu = Math.atan2(-aussen.x, -aussen.z);
      const ort = (seit, laengs) => { const p = tuer(c, 1, seit); p.x += vorn.x * laengs; p.z += vorn.z * laengs; p.y = o.groundY(p.x, p.z, m.position.y + .5); return p; };
      const winkel = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
      E.griff = g; E.blick = zu; E.hand = 0; E.sitz = 0; E.faden = 0; E.gang = 0; E.zu = 0; E.scharnier = m.localToWorld(V(tu.s * (halb(c)[0] - .1), 1.0, tu.zs + .02));
      /* Hineinsteigen: von neben der Tuer in die Oeffnung, dabei in Fahrtrichtung drehen */
      const hinein = (von, a, b) => { const u = gl(a, b, t); E.ort = von.clone().lerp(ort(.26, -.06), u); E.ort.y = von.y + (m.position.y + .12 - von.y) * u * .5; E.blick = winkel(zu, w.gier, gl(a, b + .14, t) * .82); };
      if (E.art === 'normal') {
        const steh = ort(.50, -.42), lauf = Math.min(.26, .08 + w.von.distanceTo(steh) * .12); E.ort = w.von.clone().lerp(steh, gl(0, lauf, t)); E.gang = t < lauf && w.von.distanceTo(steh) > .5 ? 1 : 0; E.hand = gl(.22, .40, t) * (1 - gl(.84, .96, t));
        if (t > .40) einmal('auf', () => { WG.oeffnen(m, true, 6.5); o.SFX.autotuer(.10, true); }); if (t > .60) einmal('raus', () => fahrerWeg(c));
        E.ort.addScaledVector(aussen, .26 * gl(.42, .66, t) * (1 - gl(.78, .98, t))); if (t > .80) hinein(E.ort.clone(), .82, 1.10); E.sitz = gl(1.02, 1.40, t); E.zu = gl(1.32, 1.44, t) * (1 - gl(1.60, 1.70, t)); if (t > 1.42) einmal('zu_', () => WG.oeffnen(m, false, 12)); if (t > 1.62) einmal('klapp', () => o.SFX.autotuer(.12));
      } else if (E.art === 'reissen') {
        const steh = ort(.62, -.36); E.ort = w.von.clone().lerp(steh, gl(0, .20, t)); E.gang = t < .20 && w.von.distanceTo(steh) > .5 ? 1 : 0; E.hand = gl(.16, .30, t) * (1 - gl(1.20, 1.28, t)); const zug = gl(.34, .74, t);
        if (!tu.weg && t > .32 && t < .80) { tu.g.rotation.z = Math.sin(t * 90) * .012 * zug; tu.g.position.x = tu.s * Math.abs(tu.g.position.x) ; tu.g.rotation.y = -tu.s * .16 * zug; einmal('knarz', () => o.SFX.blech(.07)); if (t > .58) einmal('knarz2', () => { o.SFX.blech(.09); o.funken(E.scharnier, .7, 0xffd9a0); o.wackel(.05); }); }
        /* Das Scharnier gibt nach: die Tuer bleibt in den Haenden und fliegt dann zur Seite. */
        if (t > .80) einmal('weg', () => { E.inHand = WG.loesen(T, m); E.haltQ = E.inHand && E.inHand.quaternion.clone(); o.SFX.crash(.13, 0); o.SFX.blech(.12); o.funken(E.scharnier, 1.4, 0xffd9a0); o.wackel(.16); o.halt(.05); });
        if (E.inHand && !E.geworfen) {
          const u = gl(.80, 1.04, t), v = gl(1.04, 1.20, t), hinten = vorn.clone().multiplyScalar(-1), h = E.ort.clone().addScaledVector(aussen, .18 + .22 * v).addScaledVector(hinten, .30 * u + .75 * v); h.y += 1.12 + .22 * u; E.griff = h; if (!E.h0) E.h0 = g.clone(); h.lerpVectors(E.h0, h.clone(), u);
          const G = E.inHand; G.quaternion.copy(E.haltQ).premultiply(_eq.setFromAxisAngle(_eh, -tu.s * (.9 * u + 1.1 * v))); _ev.set(tu.griff[0] - tu.s * Math.abs(tu.griff[0]) + tu.s * .03, tu.griff[1], tu.griff[2] - tu.zs).applyQuaternion(G.quaternion); G.position.copy(h).sub(_ev);
          if (t > 1.20) { E.geworfen = true; const r = hinten.multiplyScalar(8.5).addScaledVector(aussen, 3.2); r.y = 4.2; WG.wirf(T, G, r, (n) => o.SFX.blech(.10 / n)); o.SFX.swoosh(); }
        }
        if (t > .90) einmal('raus', () => fahrerWeg(c)); if (t > 1.36) hinein(E.ort.clone(), 1.38, 1.64); E.sitz = gl(1.56, 1.94, t);
      } else if (E.art === 'netz' || E.art === 'strahl' || E.art === 'blitz') {
        E.ort = w.von.clone(); E.blick = Math.atan2(g.x - w.von.x, g.z - w.von.z); const N = E.art === 'netz', ab = N ? .46 : .58; E.hand = N ? gl(0, .10, t) * (1 - gl(.50, .60, t)) : 0; E.faden = N && t < .54 && !E.weg ? gl(0, .13, t) : 0;
        if (N) { einmal('schuss', () => o.SFX.web()); if (t > .20 && !tu.weg) tu.g.rotation.y = -tu.s * .12 * gl(.20, .44, t); } else if (o.kraftTuer && t < ab + .04) o.kraftTuer(E.art, E.scharnier, t, dt);
        if (t > ab) einmal('weg', () => { const r = N ? w.von.clone().sub(m.position) : aussen.clone(); r.y = 0; r.normalize().multiplyScalar(N ? 9.5 : 6.5); r.y = N ? 5.8 : 4.6; r.x += aussen.x * 1.6; r.z += aussen.z * 1.6; wegReissen(c, r); }); if (t > ab + .10) einmal('raus', () => fahrerWeg(c));
        const a = ab + .14, f = klemm((t - a) / .42, 0, 1), nah = ort(.20, 0); nah.y = m.position.y + .20; E.ort = w.von.clone().lerp(nah, f * f * (3 - 2 * f)); E.ort.y += Math.sin(Math.PI * f) * .75; E.blick = winkel(E.blick, zu, gl(0, .5, f)); E.sitz = gl(a + .32, a + .66, t);
      } else if (E.art === 'fenster') {
        const f = klemm(t / .32, 0, 1), nah = ort(.24, 0); nah.y = m.position.y + .34; E.ort = w.von.clone().lerp(nah, f); E.ort.y += Math.sin(Math.PI * f) * .34; E.sitz = gl(.28, .62, t);
        einmal('hopp', () => o.SFX.swoosh()); if (t > .26) einmal('glas', () => { const r = aussen.clone().multiplyScalar(-2.5); WG.scheibe(T, m, r); o.SFX.glas(.12); o.wackel(.06); fahrerWeg(c); });
      } else { fahrerWeg(c); const steh = ort(.46, -.20); E.ort = w.von.clone().lerp(steh, gl(0, .14, t)); if (t > .10) hinein(E.ort.clone(), .12, .40); E.sitz = gl(.34, .74, t); }
      if (E.drueber && E.sitz < .5) E.ort.y += Math.sin(Math.PI * klemm(t / .3, 0, 1)) * 1.7;
      if (E.t >= E.dauer) { w.ein = null; w.t = .46; if (E.inHand && !E.geworfen) WG.wirf(T, E.inHand, aussen.clone().multiplyScalar(4)); if (o.einFertig) o.einFertig(); }
    }
    const _eq = new T.Quaternion(), _eh = V(0, 1, 0), _ev = V();
    function wegReissen(c, v) {
      const p = V(0, 0, 0); c.mesh.userData.tuer.g.getWorldPosition(p); p.y = c.mesh.position.y + 1; const f = WG.reissen(T, c.mesh, v); const l = WG.flug[WG.flug.length - 1]; if (l) l.klang = (n) => o.SFX.blech(.10 / n);
      o.SFX.crash(.13, 0); o.SFX.blech(.12); o.funken(p, 1.3, 0xffd9a0); o.wackel(.15); o.halt(.05); return f;
    }
    /* Punkt neben der Tuer; seite 1 = Fahrerseite. */
    function tuer(c, seite, weit) {
      const m = c.mesh, sitz = m.userData.fahrerSitz || m.userData.cockpit && m.userData.cockpit.seat || m.userData.sitzplaetze && m.userData.sitzplaetze[0] || { x: .44, z: 0 }, ts = m.userData.tuer && F.auto === c && c.held && c.held.ein ? m.userData.tuer.s : 0, s = (ts || (c.typ && c.typ.art === 'bus' ? -1 : Math.sign(sitz.x || 1))) * seite, q = s * (halb(c)[0] + (weit || .62)), l = sitz.z || 0;
      const co = Math.cos(m.rotation.y), si = Math.sin(m.rotation.y);
      return V(m.position.x + q * co + l * si, m.position.y, m.position.z - q * si + l * co);
    }

    /* ---- Aussteigen ---- */
    function aus(hart) {
      const c = F.auto; if (!c) return; const w = c.held, m = c.mesh, tempo = Math.hypot(c.vx, c.vz); if (w.ein && !hart) return; w.ein = null;
      F.auto = null; F.rausCd = .5; anzeige(false); o.SFX.fahrMotor(0, 0, 0, 0); o.heldFrei();
      P.state = 'ground'; P.facing = m.rotation.y; w.rollt = true;
      const liegt36 = FW && FW.gekippt(c), fuss = liegt36 ? o.groundY(m.position.x, m.position.z, m.position.y + .3) : m.position.y, dach = fuss + ((m.userData.collisionHull && m.userData.collisionHull.roof) || 1.9);
      if (tempo > 7 && !hart) {
        /* In voller Fahrt: durchs Fenster nach oben weg, der Schwung bleibt. */
        P.pos.set(m.position.x, dach + .25, m.position.z); P.vel.set(c.vx * .95, 15.5, c.vz * .95); P.onGround = false; P.state = 'air'; P.jumps = 1; P.katFlug = 1.2;
        o.popupWorld('Absprung!', P.pos, '#bfe8ff'); o.SFX.zip(); o.trick(); return;
      }
      for (const [s, weit] of [[1, .62], [-1, .62], [1, 1.1], [-1, 1.1]]) {
        const p = tuer(c, s, weit), y = o.groundY(p.x, p.z, fuss + .6);
        if (Math.abs(y - fuss) > 1.1 || !o.platzFrei(p.x, p.z, .36) || o.wagenDa(p.x, p.z, c)) continue;
        P.pos.set(p.x, y, p.z); P.vel.set(0, 0, 0); P.onGround = true; if (WG && s === 1 && m.userData.tuer && !m.userData.tuer.weg) { m.userData.tuer.w = .9; WG.oeffnen(m, true, 9); WG_zu.push([m, .55]); } o.SFX.autotuer(.10); return;
      }
      P.pos.set(m.position.x, dach + .1, m.position.z); P.vel.set(0, 5, 0); P.onGround = false; P.state = 'air';
    }

    /* ---- Fahrphysik ---- */
    const _n = { x: 0, z: 0 };
    function stoss(c, w, x, z, nx, nz, tief, e) {
      /* Aus dem Hindernis schieben und die Geschwindigkeit spiegeln. */
      const m = c.mesh.position; m.x += nx * tief; m.z += nz * tief;
      const vn = c.vx * nx + c.vz * nz; if (vn >= 0) return 0;
      /* Reibung nur aus dem Aufprall selbst: wer an der Wand entlangstreift,
         gleitet weiter. Frueher kostete jeder Beruehrpunkt in jedem Teilschritt
         vier Prozent, der Wagen blieb an Mauern und Gelaendern kleben. */
      const v0 = Math.hypot(c.vx, c.vz) || 1, flach = klemm(1 + vn / v0, 0, 1);      // 1 = streifend, 0 = frontal
      if (flach > .55) e *= .2; c.vx -= nx * vn * (1 + e); c.vz -= nz * vn * (1 + e);
      const rx = x - m.x, rz = z - m.z; w.dGier += klemm((rz * nx - rx * nz) * -vn * .055, -1.6, 1.6);
      const v1 = Math.hypot(c.vx, c.vz), reib = Math.min(v1, -vn * .16); if (v1 > .01) { c.vx *= 1 - reib / v1; c.vz *= 1 - reib / v1; }
      w.wandT = .3; w.wnx = nx; w.wnz = nz; if (v1 > 2.5 && flach > .3) w.laengs = { x: c.vx, z: c.vz, t: .25 };
      return -vn;
    }
    function knall(c, w, wucht, x, y, z) {
      if (wucht < 2.2 || w.hit > 0) return; w.hit = .16;
      const k = klemm(wucht / 22, 0, 1); o.SFX.crash(.05 + .16 * k, 0); o.funken(V(x, y, z), .8 + 1.5 * k, 0xffd9a0);
      if (F.auto === c) { o.wackel(.10 + .38 * k); if (wucht > 9) o.halt(.03 + .04 * k); }
      if (wucht > 4.2) verbeulen(c, x, z, wucht);
      if (wucht > 7) { o.unfall190?.(V(x,y,z),wucht); schaden(c, wucht); o.staub(V(x, y - .4, z), .7 + k); }
    }
    const verkehr224=new Map();
    const dienst=window.CITY_BERGUNG300?.(T,{...o,masse:c=>werte(c).masse,imAuto:c=>F.auto===c});
    F.dienst300=dienst;
    function uebernehmen224(c){
      const vorher=verkehr224.get(c);
      if(vorher){Object.assign(c.held,vorher);c.schaden300=c.held;c.park300=false;verkehr224.delete(c)}
    }
    F.treffer224=(c,ort,kraft,art)=>{
      if(!c.mesh||c.aufgeladen300||c.notfall||c.eventId||c.wrack||!(kraft>0))return;
      const w=c.held||verkehr224.get(c)||{schaden:0,rauch:0,heiss:0};
      if(!c.held)verkehr224.set(c,w);
      if(dienst)dienst.profil(c,w,ort,kraft,art);
      else w.schaden=Math.min(100,w.schaden+kraft*39/Math.sqrt(werte(c).masse));
      if(c.kaputt&&!c.held&&!c.leer){
        c.leer=true;
        if(!c.park300)o.fahrerRaus(c,tuer(c,1,1.35));
      }
      verbeulen(c,ort.x,ort.z,6+kraft*13,art);
      if(w.schaden>=100)c.kaputt=true;
    };
    function schaden(c, v) {
      // Nur die normale Aufprallgeschwindigkeit zählt. Ein Streifer ist kein Frontalcrash.
      const d = Math.max(0, v - 6);
      c.held.schaden = Math.min(100, c.held.schaden + d * (.80 + .075 * d) / werte(c).masse);
    }
    function loescheMotor(w) {
      if (!w?.brand) return;
      w.brand.weg = true; w.brand.brand = 0; w.brand = null;
    }
    // Der Motor bleibt auch nach dem Aussteigen am selben Wagen.
    function motorOhneLeitstelle(c, w, dt) {
      if (w.schaden < 28) { loescheMotor(w); w.heiss = 0; return; }
      if (w.schaden >= 100 && !c.kaputt) {
        c.kaputt = true;
        if (F.auto === c) o.popupScreen('Motorbrand! Steig aus und geh auf Abstand.');
      }
      const U = o.unfall?.();
      if (!U || w.heiss > 24) return;
      if (c.kaputt) w.heiss = (w.heiss || 0) + dt;
      const t = w.heiss || 0, m = c.mesh;
      if (t >= 16) loescheMotor(w);
      if (t >= 24 || m.position.distanceToSquared(P.pos) > 125 * 125) { loescheMotor(w); return; }
      if ((w.rauch -= dt) > 0 && !w.brand) return;
      const pos = V(.09, c.typ.art === 'lkw' ? 1.08 : .91, halb(c)[1] * .72).applyQuaternion(m.quaternion).add(m.position);
      if (t > .68 && t < 16) {
        const b = w.brand || (w.brand = U.stelle({ ort: pos.clone(), brand: 0 }));
        b.ort.copy(pos); b.kern.copy(pos); b.kern.y += .52; b.unten = pos.y - .13; b.weit = .82;
        b.brand = .93 * klemm(Math.min((t - .68) / 1.3, (16 - t) / 5), 0, 1);
        return;
      }
      const k = t >= 16 ? .32 : klemm((w.schaden - 28) / 60, 0, 1);
      const h = .78 - .67 * k, u = Math.sin(o.zeit() * 11);
      w.rauch = .22 - .153 * k;
      pos.x += .09 * u;
      U.wolke(pos, V(.17 + .15 * u, 1.32 + .75 * k, .13), 1.45 + .82 * k, .43 + .49 * k,
              [h, h, h + .018], (.36 + .42 * k) * klemm((24 - t) / 5, 0, 1));
      if (k > .85 && u > .81) o.funken(pos, .55, 0xffaa55);
    }
    function motor(c, w, dt) {
      if(!dienst)return motorOhneLeitstelle(c,w,dt);
      if (w.schaden < 28) { loescheMotor(w); w.heiss = 0; return; }
      const U=o.unfall?.();if(!U)return;
      if(w.brand300){
        if(!w.brand300.aus)w.brand300.kern.copy(c.mesh.position).add(V(0,.92,halb(c)[1]*.72).applyQuaternion(c.mesh.quaternion));
        return;
      }
      if(w.schaden>=70)c.kaputt=true;
      const m=c.mesh,pos=V(.09,c.typ.art==='lkw'?1.08:.91,halb(c)[1]*.72).applyQuaternion(m.quaternion).add(m.position);
      if(w.schaden>=85){
        w.heiss=(w.heiss||0)+dt;
        if(w.heiss>1.5&&dienst){
          if(F.auto===c)o.popupScreen('Motorbrand! Steig aus und geh auf Abstand.');
          dienst.brand(c,w,pos);return;
        }
      }
      if((w.rauch-=dt)>0||pos.distanceToSquared(P.pos)>15625)return;
      const t=0,k=klemm((w.schaden-28)/60,0,1);
      const h = .78 - .67 * k, u = Math.sin(o.zeit() * 11);
      w.rauch = .22 - .153 * k;
      pos.x += .09 * u;
      U.wolke(pos, V(.17 + .15 * u, 1.32 + .75 * k, .13), 1.45 + .82 * k, .43 + .49 * k,
              [h, h, h + .018], (.36 + .42 * k) * klemm((24 - t) / 5, 0, 1));
      if (k > .85 && u > .81) o.funken(pos, .55, 0xffaa55);
    }
    /* Aufprallort in Wagenkoordinaten, Richtung nach innen. */
    const _bp = V(), _br = V(), beulen = [];
    function blechTakt() { const B = beulen[0]; if (!B) return; if (WG.vorbereiten(T, B.m)) return; beulen.shift(); WG.beule(T, B.m, B.p, B.r, B.tief); }
    F.verbeulen = (c, x, z, w) => verbeulen(c, x, z, w);
    /* Teile brechen ab, Vorder- und Hinterwagen knautschen: schrott39.js */
    const S39 = F.schrott39 = WG && window.CITY_SCHROTT39 ? window.CITY_SCHROTT39(T, { WG, szene: o.szene, boden: (x, z, y) => o.groundY(x, z, y), funken: o.funken, vergiss: (m) => o.vergiss224?.(m), zeit: o.zeit, held: () => F.auto, rauch: o.rauch39, wand: o.wand39, klang: o.klangSchrott39, meldung: (c, t) => { if (F.auto === c) o.popupScreen(t); } }) : null;
    function verbeulen(c, x, z, wucht, art) {
      if (!WG || (c.beultCd || 0) > o.zeit()) return; c.beultCd = o.zeit() + .12; const m = c.mesh, [hb, hl] = halb(c), dx = x - m.position.x, dz = z - m.position.z, s = Math.sin(m.rotation.y), k = Math.cos(m.rotation.y);
      let l = dx * s + dz * k, q = dx * k - dz * s; if(Math.hypot(l,q)<.05)l=hl; const f = Math.max(Math.abs(l) / hl, Math.abs(q) / hb, .01); l /= f; q /= f; l *= .98; q *= .94;
      _bp.set(q, .72, l); _br.set(Math.abs(q) / hb > .9 && Math.abs(l) / hl < .86 ? -Math.sign(q) : -q / hb * .25, 0, Math.abs(l) / hl > .85 ? -Math.sign(l) : -l / hl * .2).normalize();
      c.dellen=true;o.vergiss224?.(m); if (S39 && art !== 'laser' && art !== 'pfeil') S39.schlag(c, { x: q, y: .72, z: l }, wucht, art);
      /* Zwei Wagen verbeulen sich im selben Augenblick: das Blech wird darum
         auf die naechsten Bilder verteilt statt alles in einem zu rechnen. */
      const B = { m, p: _bp.clone(), r: _br.clone(), tief: klemm(wucht * .0135, .06, .27) }; if (WG.vorbereiten && beulen.length < 24) beulen.push(B); else WG.beule(T, m, B.p, B.r, B.tief);
      if (wucht > 12 && !m.userData.scherben) { m.userData.scherben = true; m.localToWorld(_bp.set(q * .7, 1.35, l * .4)); WG.glas(T, _bp, V((c.vx||0) * .5, 2, (c.vz||0) * .5), 22); o.SFX.glas(.10); }
    }
    // Eingabe einmal abfragen, in begrenzten Schritten integrieren.
    function bewegen224(c,dt,E,kontakt){
      const n=Math.max(1,Math.min(6,Math.ceil(dt*90-1e-8)));
      for(let i=0;i<n;i++){
        physik(c,dt/n,E);
        if(kontakt!==null)kontakte(c,dt/n,kontakt);
      }
    }
    function physik(c, dt, E) {
      const w = c.held, m = c.mesh, W = werte(c), [hb, hl] = halb(c); let yaw = w.gier; const p = m.position;
      let fx = Math.sin(yaw), fz = Math.cos(yaw), vl = c.vx * fx + c.vz * fz, vq = c.vx * fz - c.vz * fx; const vAlt = vl;
      const gas = c.kaputt ? 0 : E.gas*(w.strom>0?.2:1), tief = 1 - .30 * klemm((w.schaden - 52) / 40, 0, 1);
      if (gas > .02) vl += (vl < -.4 ? W.brems : W.kraft * tief * Math.max(0, 1 - Math.pow(Math.max(0, vl) / (W.vmax * tief), 2))) * gas * dt;
      if (E.brems > .02) {
        if (vl > .05) {
          vl = Math.max(0, vl - W.brems * E.brems * dt);
          w.pauseR = c.ki ? 0 : .24;
        } else if (w.pauseR > 0 || E.hand || gas > .02) {
          w.pauseR = Math.max(0, (w.pauseR || 0) - dt);
          if (Math.abs(vl) < .1) vl = 0;
        } else if (!c.kaputt) vl = Math.max(-W.vmax * .28, vl - W.kraft * .6 * E.brems * dt);
      } else w.pauseR = 0;
      if (gas <= .02 && E.brems <= .02) { const r = (w.rollt ? 5.5 : 1.3) + Math.abs(vl) * .16; vl = Math.abs(vl) < r * dt ? 0 : vl - Math.sign(vl) * r * dt; }
      if (E.hand) { const r = 9; vl = Math.abs(vl) < r * dt ? 0 : vl - Math.sign(vl) * r * dt; }
      /* ---- Lenken ----
         Der Einschlag ist durch die Querbeschleunigung begrenzt: bei Schritt-
         tempo dreht der Wagen eng, bei Tempo weit und ruhig. Die Raeder
         schlagen erst zuegig, dann langsamer ein und laufen schneller zurueck,
         als sie einschlagen. */
      if(w.strom>0)w.strom-=dt;
      const haftung=1-Math.min(.28,(w.teile300?.reifen||0)/200)-.21*klemm(o.nass224?.()||0,0,1)-.13*klemm((w.schaden-40)/60,0,1);
      const av = Math.abs(vl), max = Math.min(W.lenk, Math.atan(W.quer * haftung * (E.hand ? 1.5 : 1) * W.stand / Math.max(9, av * av))), eingabe = klemm(E.lenk,-1,1);
      // Kleine Korrekturen um die Mitte, voller Einschlag bleibt verfügbar.
      // Normiert filtern, damit beim Beschleunigen nie ein alter, zu großer
      // Radeinschlag in die schnelle Kurve mitgenommen wird.
      // Antippen versetzt die Spur nur wenig. Für enge Kurven die Taste halten.
      const schnell = klemm(av / 24, 0, 1), gegen = eingabe * w.lenkwunsch < 0;
      w.halten = !eingabe ? 0 : (gegen ? 0 : w.halten || 0) + dt;
      const aufbau = c.ki || E.hand || Math.abs(eingabe) < .99 ? 1 :
        .46 + .54 * klemm(w.halten / (.14 + schnell * .12), 0, 1);
      const zielLenk = eingabe * (.40 + .60 * Math.abs(eingabe)) * aufbau;
      const rate = E.hand ? 12 : !eingabe ? 22 : gegen ? 25 : 11 - 3.4 * schnell;
      w.lenkwunsch = (w.lenkwunsch||0) + (zielLenk-(w.lenkwunsch||0))*(-Math.expm1(-rate*dt));
      // Aus dem Schlupfwinkel nur bei stabiler Vorwärtsfahrt leicht gegenlenken.
      const schlupf238=Math.atan2(vq,Math.max(3,av));
      const hilfe238=E.hand||vl<4||c.ki?0:klemm(schlupf238*.37,-.085,.085)*(1-.72*Math.abs(eingabe));
      const soll0 = klemm(w.lenkwunsch * max+hilfe238,-max,max);
      w.lenk = soll0;
      let soll = vl / W.stand * Math.tan(w.lenk) * (E.hand && av > 5 ? 1.55 : 1);
      /* Wer nicht lenkt, dem zieht der Wagen sanft gerade in die Strasse. */
      w.ruhe = Math.abs(eingabe) < .05 && !E.hand ? (w.ruhe || 0) + dt : 0;
      if (w.ruhe > .14 && vl > 4) {
        const q = Math.PI / 2, ab = yaw - Math.round(yaw / q) * q;
        soll -= ab * (1.1 + schnell) * klemm((.21 - Math.abs(ab)) / .12, 0, 1) * klemm((w.ruhe - .14) / .22, 0, 1);
      }
      w.dGier += (soll - w.dGier) * (1 - Math.exp(-dt * (E.hand ? 6 : gegen || !eingabe ? 21 : 15)));
      /* ---- An der Wand ----
         Streifend: die Nase dreht sich in die Fahrtrichtung, der Wagen legt sich
         an die Mauer und faehrt weiter. Festgefahren: mit Gas und Lenkung dreht
         er sich auf der Stelle frei, ohne dass man lange rangieren muss. */
      w.wandT = Math.max(0, (w.wandT || 0) - dt);
      if (w.laengs && (w.laengs.t -= dt) > 0 && vl > 0) { const z = Math.atan2(w.laengs.x, w.laengs.z), d = Math.atan2(Math.sin(z - yaw), Math.cos(z - yaw)); if (Math.abs(d) < .9 && E.lenk * d >= -.05) { w.dGier += d * 5 * dt * 6; w.dGier = klemm(w.dGier, -2.6, 2.6); } } else w.laengs = null;
      if (w.wandT > 0 && av < 2.4 && (gas > .1 || E.brems > .1) && !c.kaputt) {
        const vor = gas >= E.brems ? 1 : -1, an = -(fx * w.wnx + fz * w.wnz) * vor;                              // 1 = steckt mit der Nase drin
        if (an > .12) { let r = E.lenk; if (Math.abs(r) < .1) { const q = fx * w.wnz - fz * w.wnx; r = (w.fest || 0) > .5 ? -Math.sign(q || 1) * vor * .8 : 0; } w.fest = (w.fest || 0) + dt; w.dGier = klemm(r * vor * 1.75, -1.75, 1.75); w.schub = -vor * Math.min(3.2, 1.6 + an * 2) * (Math.abs(r) > .05 ? 1 : 0); }
        else { w.fest = 0; w.schub = 0; }
      } else { w.schub = 0; if (av > 3) w.fest = 0; }
      c.vx = fx * vl + fz * vq; c.vz = fz * vl - fx * vq; yaw += w.dGier * dt;
      fx = Math.sin(yaw); fz = Math.cos(yaw); let l2 = c.vx * fx + c.vz * fz, q2 = c.vx * fz - c.vz * fx;
      const griff = (E.hand ? 1.7 : W.griff * 1.45 * haftung) * (Math.abs(q2) > 5 ? .55 : 1), qVor = q2; q2 *= Math.exp(-griff * dt); // Seitenführung darf keine zusätzliche Bewegungsenergie erzeugen.
      if (!E.hand && Math.abs(l2) > .5) l2 = Math.sign(l2) * Math.sqrt(l2 * l2 + .75 * (qVor * qVor - q2 * q2));
      w.rutsch = Math.abs(q2); c.vx = fx * l2 + fz * q2; c.vz = fz * l2 - fx * q2; w.gier = yaw;
      if (o.kippen) { const ab = o.kippen().fahre(c, hb, hl, fx, fz, dt); if (ab > 0) { c.vx *= 1 - ab; c.vz *= 1 - ab; if (F.auto === c) { o.wackel(.05 + ab * .5); if (ab > .12) { w.schaden += 2; verbeulen(c, p.x + fx * hl, p.z + fz * hl, 6.5); } } } }
      /* Fahren in kleinen Teilschritten, damit bei Tempo keine Wand uebersprungen wird. */
      const weg = Math.hypot(c.vx, c.vz) * dt, n = Math.max(1, Math.ceil(weg / .35)); w.hit = Math.max(0, w.hit - dt);
      for (let i = 0; i < n; i++) {
        const ax = p.x, az = p.z; p.x += c.vx * dt / n; p.z += c.vz * dt / n;
        /* Kaimauer, Schaechte und Treppen: nicht hineinfallen, sondern anstossen. */
        /* An allen Ecken pruefen, nicht nur in der Mitte: ein Bus ist breit,
           und eine Treppe faengt mit einer kleinen Stufe an. */
        const loch = () => { for (let j = 0; j < 10; j++) { const l = (Math.floor(j / 2) / 2 - 1) * hl * .96, q = (j % 2 ? 1 : -1) * hb * .9, x = p.x + fx * l + fz * q, z = p.z + fz * l - fx * q; if (o.wasser(x, z) || o.groundY(x, z, p.y + .7) < p.y - .8 || o.schacht(x, z)) return [x, z]; } return null; };
        const L0 = loch();
        if (L0) {
          /* Wie an einer Leitplanke: die Bewegung zur Kante faellt weg, die
             entlang der Kante bleibt. Erst wenn beides nicht geht, steht er. */
          const bx = p.x, bz = p.z, gierAlt = yaw; let frei = false;
          for (const [mx, mz] of Math.abs(c.vx) > Math.abs(c.vz) ? [[1, 0], [0, 1]] : [[0, 1], [1, 0]]) {
            p.x = mx ? bx : ax; p.z = mz ? bz : az; if (loch()) continue; const quer = mx ? Math.abs(c.vz) : Math.abs(c.vx); if (Math.hypot(mx ? c.vx : 0, mz ? c.vz : 0) < .6) continue;
            w.wnx = mx ? 0 : -Math.sign(c.vx); w.wnz = mx ? -Math.sign(c.vz) : 0; if (mx) c.vz *= -.04; else c.vx *= -.04; c.vx *= 1 - Math.min(.3, quer * .012); c.vz *= 1 - Math.min(.3, quer * .012); if (quer > 5) knall(c, w, quer * .55, L0[0], p.y + .5, L0[1]); frei = true; break;
          }
          if (!frei) { p.x = ax; p.z = az; const vn = Math.hypot(c.vx, c.vz), k = 1 / (vn || 1); if (vn > 3) knall(c, w, vn * .7, L0[0], p.y + .5, L0[1]); w.wnx = -c.vx * k || -fx; w.wnz = -c.vz * k || -fz; c.vx *= -.18; c.vz *= -.18; if (loch()) { w.gier = yaw = w.gutG === undefined ? gierAlt : w.gutG; fx = Math.sin(yaw); fz = Math.cos(yaw); } }
          else w.laengs = { x: c.vx, z: c.vz, t: .25 };
          w.wandT = .3; if (!frei) break;
        }
        w.gutG = yaw;
        const kreise = hl > 3 ? [-1, -.5, 0, .5, 1] : [-1, 0, 1], r = hb * .92;
        for (const s of kreise) {
          const x = p.x + fx * (hl - r) * s, z = p.z + fz * (hl - r) * s;
          for (const k of o.nahe(x, z)) {
            if ((k.y0 || 0) > p.y + 1.3 || k.h < p.y + .42 || k.innen || k.metro) continue;
            const cx = klemm(x, k.x0, k.x1), cz = klemm(z, k.z0, k.z1), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d >= r) continue;
            if (d > .001) { _n.x = dx / d; _n.z = dz / d; } else { const a = [x - k.x0, k.x1 - x, z - k.z0, k.z1 - z], j = a.indexOf(Math.min(...a)); _n.x = j === 0 ? -1 : j === 1 ? 1 : 0; _n.z = j === 2 ? -1 : j === 3 ? 1 : 0; }
            const wu = stoss(c, w, cx, cz, _n.x, _n.z, r - d + .005, k.parkAuto ? .15 : .28); knall(c, w, wu, cx, p.y + .7, cz); if (k.parkAuto && wu > 5) o.alarm(k);
          }
        }
      }
      /* Beim Freilenken ein Stueck von der Wand weg, solange dort Platz ist. */
      if (w.schub) { const ax = p.x, az = p.z; p.x += fx * w.schub * dt * .55 + w.wnx * dt * .5; p.z += fz * w.schub * dt * .55 + w.wnz * dt * .5; if (o.wasser(p.x - fx * hl, p.z - fz * hl) || o.schacht(p.x - fx * hl, p.z - fz * hl)) { p.x = ax; p.z = az; } }
      vl = c.vx * fx + c.vz * fz; w.v = vl;
      /* Hoehe und Neigung aus dem Boden unter den Achsen. */
      const radBoden238=(a,s)=>o.groundY(p.x+fx*a*hl*.6+fz*s*hb*.76,p.z+fz*a*hl*.6-fx*s*hb*.76,p.y+.7);
      const vr=radBoden238(1,1),vlB=radBoden238(1,-1),hr=radBoden238(-1,1),hlB=radBoden238(-1,-1);
      const yv=(vr+vlB)*.5,yh=(hr+hlB)*.5,yb=(yv+yh)*.5;
      const querhang238=klemm(Math.atan2(vr+hr-vlB-hlB,3.04*hb),-.105,.105);
      if (p.y > yb + .12) { w.vy -= 24 * dt; p.y += w.vy * dt; if (p.y <= yb) { if (w.vy < -4) { o.SFX.crash(.05, 0); if (F.auto === c) o.wackel(.12); } p.y = yb; w.vy = 0; } }
      else { p.y += (yb - p.y) * Math.min(1, dt * 14); w.vy = 0; }
      const laengs = (vl - vAlt) / Math.max(dt, .001);
      const nick=klemm(-laengs*.0024,-.05,.045)-Math.atan2(yv-yh,hl*1.2);
      const roll=querhang238+klemm(w.dGier*vl*.0042,-.075,.075);
      w.vn224=((w.vn224||0)+(nick-w.nick)*236*dt)/(1+21*dt);
      w.vr224=((w.vr224||0)+(roll-w.roll)*185*dt)/(1+17*dt);
      w.nick+=w.vn224*dt;w.roll+=w.vr224*dt;
      m.rotation.set(w.nick, w.gier, w.roll);
      /* Fuer Verkehr und Passanten: Achse, Spur und Richtung mitfuehren. */
      if (Math.abs(fx) > Math.abs(fz)) { c.axis = 'x'; c.dir = fx * (vl < -.5 ? -1 : 1) > 0 ? 1 : -1; c.s = p.x; c.lane = p.z; } else { c.axis = 'z'; c.dir = fz * (vl < -.5 ? -1 : 1) > 0 ? 1 : -1; c.s = p.z; c.lane = p.x; }
      c.tempoJetzt = Math.abs(vl);
      o.raeder(m, vl, dt); const R = m.userData.cityMotion; if (R) for (const q of R.wheels) if (q.front) q.steer.rotation.y = w.lenk;
      if (R && (E.brems > .1 && vl > .3 || E.hand)) R.brake.color.setHex(0xff4038);
    }

    /* ---- Andere Wagen, Gegner, Passanten ---- */
    function kontakte(c, dt, nurWagen) {
      const w = c.held, p = c.mesh.position, [hb, hl] = halb(c), fx = Math.sin(w.gier), fz = Math.cos(w.gier), tempo = Math.hypot(c.vx, c.vz);
      for (const a of o.cars) {
        if (a === c || a.aus || !a.mesh) continue; const q = a.mesh.position; if (Math.abs(q.x - p.x) > 13 || Math.abs(q.z - p.z) > 13 || Math.abs(q.y - p.y) > 2) continue;
        if (a.schub) a.schub.t = Math.max(a.schub.t, .6);
        const [ab, al] = halb(a), ax = Math.sin(a.mesh.rotation.y), az = Math.cos(a.mesh.rotation.y), r = hb + ab - .12; let tief = 0, nx = 0, nz = 0, kx = 0, kz = 0;
        // Umkreise der beiden Kapseln können sich gar nicht berühren.
        if ((q.x-p.x)**2+(q.z-p.z)**2 > (hl+al)**2) continue;
        for (const s of [-1, 0, 1]) for (const t of al > 3 ? [-1, -.5, 0, .5, 1] : [-1, 0, 1]) {
          const x = p.x + fx * (hl - hb) * s, z = p.z + fz * (hl - hb) * s, u = q.x + ax * (al - ab) * t, v = q.z + az * (al - ab) * t, d = Math.hypot(x - u, z - v);
          if (r - d > tief) { tief = r - d; nx = d>1e-6 ? (x-u)/d : fz; nz = d>1e-6 ? (z-v)/d : -fx; kx = (x + u) / 2; kz = (z + v) / 2; }
        }
        if (!tief) continue;
        const M = werte(c).masse, N = (TYP[a.typ && a.typ.art] || TYP.pkw).masse, teil = N / (M + N), AS = !a.held && a.schub, rel = (c.vx - (AS ? AS.x : a.vx || 0)) * nx + (c.vz - (AS ? AS.z : a.vz || 0)) * nz;
        p.x += nx * tief * teil; p.z += nz * tief * teil; q.x -= nx * tief * (1 - teil); q.z -= nz * tief * (1 - teil);
        if (rel < 0) {
          c.vx -= nx * rel * (1 + .2) * teil; c.vz -= nz * rel * 1.2 * teil; const s = -rel * 1.2 * (1 - teil), dr = ((kz - q.z) * nx - (kx - q.x) * nz) * s * .05;
          if (a.held) { a.vx -= nx * s; a.vz -= nz * s; a.held.dGier += klemm(dr, -2, 2); a.held.rollt = true; }
          else if (!a.flucht && !a.eventId) {
            /* Ein Wagen im Verkehr laesst sich wegschieben, statt wie ein Pfosten
               stehen zu bleiben. Er rollt aus und faehrt danach auf seine Spur zurueck. */
            if (!a.schub) { o.verkehrLos(a); a.schub = { x: 0, z: 0, d: 0, t: 0 }; } const S = a.schub; S.x = klemm(S.x - nx * s, -14, 14); S.z = klemm(S.z - nz * s, -14, 14); S.d = klemm(S.d + dr * .8, -1.8, 1.8); S.t = 1; a.tempoJetzt = 0; if ((a.hupCd || 0) <= 0) { o.hupe(q.x, q.z); a.hupCd = 1.4; } }
          else { q.x -= nx * s * .10; q.z -= nz * s * .10; a.mesh.rotation.y += klemm(dr * .16, -.4, .4); a.tempoJetzt = 0; a.kurve = 1.5; if ((a.hupCd || 0) <= 0) { o.hupe(q.x, q.z); a.hupCd = 1.4; } }
          knall(c, w, -rel, kx, p.y + .7, kz); if (!a.held && -rel>7) F.treffer224(a,{x:kx,z:kz},Math.min(2.6,(-rel-6)*.064)); else if (-rel > 5) verbeulen(a, kx, kz, -rel * .9);
          if (a.held && -rel > 7) { schaden(a, -rel); if (F.auto === a) o.wackel(klemm(-rel / 40, .1, .4)); }
          if (F.gerammt && -rel > 4) F.gerammt(c, a, -rel);
        }
      }
      if (tempo < 3 || nurWagen) return;
      leute(c);
    }
    /* Gegner und Passanten vor dem Wagen */
    function leute(c) {
      const w = c.held, p = c.mesh.position, [hb, hl] = halb(c), fx = Math.sin(w.gier), fz = Math.cos(w.gier), tempo = Math.hypot(c.vx, c.vz); if (tempo < 3) return;
      const treffer = (u, r) => { const dx = u.x - p.x, dz = u.z - p.z; if (Math.abs(u.y - p.y) > 1.6) return false; const l = dx * fx + dz * fz, q = dx * fz - dz * fx; return Math.abs(l) < hl + r && Math.abs(q) < hb + r; };
      for (const e of o.enemies) {
        if (e.dead || e.gehalten || e.anWand || (e.autoHit || 0) > o.zeit() || !treffer(e.pos, .35)) continue; e.autoHit = o.zeit() + .8;
        o.brichAb(e); o.schadeGegner(e, Math.min(70, tempo * (e.boss ? .9 : 2.4)), 'kick'); const q = (e.pos.x - p.x) * fz - (e.pos.z - p.z) * fx;
        if (!e.boss && !(o.wucht && o.wucht(e, c.vx * .95 + fz * Math.sign(q) * 3, 3.4 + tempo * .24, c.vz * .95 - fx * Math.sign(q) * 3))) { e.vel.x = c.vx * .75 + fz * Math.sign(q) * 3; e.vel.z = c.vz * .75 - fx * Math.sign(q) * 3; e.vel.y = 4 + tempo * .18; e.geworfen = .8; e.staggerT = Math.max(e.staggerT, 1.3); }
        c.vx *= .9; c.vz *= .9; o.SFX.kick(); o.funken(V(e.pos.x, e.pos.y + 1, e.pos.z), 1.2, 0xffe0a0); o.wackel(.16); o.halt(.03);
      }
      for (const z of o.civilians) {
        if (z.state === 'hurt' || (z.autoHit || 0) > o.zeit() || !treffer(z.pos, .22)) continue; z.autoHit = o.zeit() + 2.5;
        const q = (z.pos.x - p.x) * fz - (z.pos.z - p.z) * fx, s = Math.sign(q) || 1;
        /* Ab gut 15 km/h reisst es die Person um. Der Wagen wird kaum langsamer. */
        if (tempo > 4.4 && o.anfahren && o.anfahren(z, { vx: c.vx, vz: c.vz, tempo, seite: s })) { const m = 1 - .05 / werte(c).masse; c.vx *= m; c.vz *= m; o.SFX.kick(); o.wackel(.14); o.halt(.035); continue; }
        z.pos.x += fz * s * (hb + .45 - Math.abs(q)); z.pos.z -= fx * s * (hb + .45 - Math.abs(q));
        z.state = 'flee'; z.fleeT = 3;
      }
    }

    /* ---- Ein Bild ---- */
    const WG_zu = [];
    /* 3.6: echte Koerper fuer den eigenen Wagen und fuer Angefahrene (fahrwerk36.js).
       Ohne Rapier oder mit der Einstellung "bisher" rechnet weiter physik() oben. */
    const FW = window.CITY_FAHRWERK36 ? window.CITY_FAHRWERK36(T, o, { F, werte, halb, knall, leute, schrott: S39, vergiss: (c) => { const w = verkehr224.get(c); if (w) { loescheMotor(w); verkehr224.delete(c); } } }) : null; F.fw36 = FW;
    const LEER = { gas: 0, brems: 0, lenk: 0, hand: false };
    function schritt(dt) {
      dienst?.takt(dt);
      for(const [c,w] of verkehr224){
        if(c.held){uebernehmen224(c);continue}
        if(!c.mesh||c.aus||!o.cars.includes(c)){loescheMotor(w);verkehr224.delete(c);continue}
        /* Liegengeblieben: Nach einer Weile kommt der Abschlepper (einsatz313.js) */
        if(c.kaputt&&!w.brand300&&!w.holt&&!c.aufgeladen300&&!c.schub&&o.holen&&c.mesh.position.distanceToSquared(P.pos)<130*130){
          w.holT=(w.holT||0)+dt;const auf=V(0,1,0).applyQuaternion(c.mesh.quaternion).y;
          if(w.holT>16&&auf>.8)w.holt=o.holen(c,gut=>{if(gut)verkehr224.delete(c);else w.holt='nein'})||'nein';
        }
        if(w.schaden>=28&&w.heiss<24)motor(c,w,dt);
      }
      F.rausCd = Math.max(0, F.rausCd - dt); if (WG) { WG.takt(T, dt); if (beulen.length) blechTakt(); else if (S39) S39.takt(dt); if (S39 && beulen.length && S39.rollt.length) S39.takt(dt, true); } if (o.kippen && (F.wagen.length || o.kippen().liste.length)) o.kippen().takt(dt);
      if (F.druck) { const D = F.druck; D.t += dt; if (!o.haelt() || !darf()) { F.druck = null; if (darf()) ein(D.k, 'normal'); } else if (D.t > .26) { F.druck = null; ein(D.k, art(D.k) === 'bus' ? 'normal' : 'reissen'); } }
      for (let i = WG_zu.length - 1; i >= 0; i--) if ((WG_zu[i][1] -= dt) <= 0) { WG.oeffnen(WG_zu[i][0], false, 11); WG_zu.splice(i, 1); }
      let ich = null; if (F.auto) { const w = F.auto.held; ich = o.eingabe(); if (w.ein || w.t < .45) { ich.gas = ich.lenk = 0; ich.brems = 0; ich.hand = true; } else w.rollt = false; }
      const neu36 = !!FW && FW.takt(dt, ich);
      for (let i = F.wagen.length - 1; i >= 0; i--) {
        const c = F.wagen[i], w = c.held;
        if(c.aufgeladen300){if(!o.cars.includes(c))F.wagen.splice(i,1);continue}
        if (!c.ki && (w.schaden >= 28 || w.brand || w.heiss)) motor(c, w, dt);
        if (c === F.auto) { if (!neu36) bewegen224(c,dt,ich,false); fahrt(c, dt, ich); continue; }
        /* Wagen mit eigenem Fahrer (auftrag.js): gleiche Physik, andere Haende. */
        if (c.ki) { w.rollt = false; if (!neu36) bewegen224(c,dt,c.kaputt?LEER:c.ki(c,dt),true); continue; }
        if (!neu36 && (Math.abs(w.v) > .05 || Math.hypot(c.vx, c.vz) > .1 || Math.abs(w.dGier) > .02)) { w.rollt = true; bewegen224(c,dt,LEER,null); if (Math.hypot(c.vx, c.vz) < .25) { c.vx = c.vz = w.v = w.dGier = 0; } }
        const m = c.mesh.position, d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z);
        if (d > 130 && !w.brand300 && o.zurueck(c)) { if (c.k36) FW.ab(c); c.reifen36 = null; loescheMotor(w); F.wagen.splice(i, 1); }
      }
    }
    function fahrt(c, dt, E) {
      const w = c.held, m = c.mesh, tempo = Math.hypot(c.vx, c.vz); if (w.ein) einstieg(c, dt); else w.t += dt;
      P.pos.copy(m.position); P.pos.y += .02; P.vel.set(c.vx, 0, c.vz); P.onGround = true; P.state = 'ground'; P.facing = w.gier; P.platform = null; P.jumps = 0;
      if (o.gefallen(P.pos)) { aus(true); return; }
      if (FW && o.figur) FW.sitz(c, w, dt, o.heldSitzt, o.figur); else o.heldSitzt(c, w, dt);
      o.kamera(w.gier, w.v, dt); F.kamDist += (werte(c).kam + tempo * .055 + Math.min(.7,(w.rutsch||0)*.09) - F.kamDist) * (-Math.expm1(-dt*3));
      const gang = klemm(Math.abs(w.v) / werte(c).vmax, 0, 1) * 4.2, dreh = c.kaputt ? 0 : .22 + .78 * (gang >= 4 ? .9 : (gang % 1) * .72 + .12 * Math.floor(gang));
      o.SFX.fahrMotor(c.kaputt ? 0 : 1, dreh, Math.max(E.gas, E.brems > 0 && w.v < .5 ? E.brems : 0), klemm((w.rutsch - 2.2) / 6, 0, 1));
      if (c.typ.art === 'polizei') { const b = m.userData.blaulicht; if (b) { const t = (o.zeit() * 6) % 2 < 1; b.children[0].visible = w.licht && t; b.children[1].visible = w.licht && !t; } if (w.licht) { w.sir = (w.sir || 0) - dt; if (w.sir <= 0) { w.sir = .55; w.hoch = !w.hoch; o.SFX.sirene(w.hoch ? 880 : 640, .05, 0); } } }
      if ((F.sehen -= dt) <= 0) { F.sehen = .1; tacho.textContent = Math.round(tempo * 3.6); hud.dataset.kaputt = c.kaputt ? 'ja' : 'nein'; hud.style.setProperty('--z', Math.round(klemm(w.schaden, 0, 100)) + '%'); }
    }
    /* Tasten, die im Wagen etwas anderes tun. true = erledigt. */
    function taste(code) {
      const c = F.auto; if (!c) return false;
      if (code === 'KeyC' || code === 'KeyF' || code === 'Enter') { aus(); return true; }
      if (code === 'KeyE') { o.hupe(P.pos.x, P.pos.z); return true; }
      if (code === 'KeyQ') { if (c.typ.art === 'polizei') c.held.licht = !c.held.licht; return true; }
      if (code === 'KeyR') { if (FW && FW.gekippt(c)) { FW.richteAuf(c); return true; } if (Math.abs(c.held.v) < 2) { const l = o.strasse(c.mesh.position); if (l) { c.mesh.position.set(l.x, l.y, l.z); c.held.gier = l.ry; c.vx = c.vz = c.held.v = c.held.dGier = 0; o.popupScreen('Zurück auf die Straße'); } } return true; }
      return /^(Space|KeyG|KeyV|KeyT|KeyX|KeyY|Digit[123]|Control|Shift|Alt)/.test(code);
    }

    function anzeige(an) {
      if (!hud) {
        hud = document.createElement('div'); hud.id = 'fahrHud';
        hud.innerHTML = '<div class="tacho"><b>0</b><span>km/h</span></div><i></i><small></small>';
        const st = document.createElement('style');
        st.textContent = '#fahrHud{position:fixed;right:26px;bottom:64px;z-index:31;pointer-events:none;color:#f4f8fc;font-family:system-ui,sans-serif;text-align:right;text-shadow:0 2px 8px rgba(0,0,0,.55)}#fahrHud .tacho b{font-size:54px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.02em}#fahrHud .tacho span{font-size:15px;margin-left:6px;opacity:.85}#fahrHud i{display:block;height:5px;width:150px;margin:7px 0 7px auto;border-radius:3px;background:linear-gradient(90deg,#ff7a5c var(--z,0%),rgba(255,255,255,.28) var(--z,0%))}#fahrHud small{font-size:13px;opacity:.9}#fahrHud[data-kaputt=ja] .tacho{color:#ff9c80}body.touch #fahrHud{right:auto;left:50%;bottom:12px;transform:translateX(-50%);text-align:center}body.touch #fahrHud i{margin:5px auto}body.touch #fahrHud .tacho b{font-size:34px}';
        document.head.appendChild(st); (document.getElementById('hud') || document.body).appendChild(hud); tacho = hud.querySelector('b'); zeile = hud.querySelector('small');
      }
      hud.style.display = an ? 'block' : 'none';
      zeile.textContent = o.touch ? 'Handeln: aussteigen' : '';
      /* Die Tastenleiste unten rechts zeigt solange die Tasten des Wagens. */
      const leiste = document.getElementById('hint');
      if (leiste) {
        if (F.leiste === undefined) F.leiste = leiste.innerHTML;
        const k = (t, w) => '<kbd>' + t + '</kbd> ' + w + ' ';
        leiste.innerHTML = an ? k('C', 'Aussteigen') + k('Leertaste', 'Handbremse') + k('E', 'Hupe') + (F.auto && F.auto.typ.art === 'polizei' ? k('Q', 'Blaulicht') : '') + k('R', 'Auf die Straße') : F.leiste;
      }
    }
    /* Einen fertigen Wagen uebernehmen, ohne dass jemand einsteigt. */
    F.nimm = (c, gier) => {
      c.held = { alt: { axis: c.axis, lane: c.lane, dir: c.dir, s: c.s }, v: 0, vq: 0, lenk: 0, gier, dGier: 0, y: c.mesh.position.y, vy: 0, nick: 0, roll: 0, schaden: 0, rauch: 0, hit: 0, t: 9, fahrerDrin: false };
      uebernehmen224(c); c.vx = c.vz = 0; c.mesh.rotation.order = 'YXZ'; c.mesh.rotation.set(0, gier, 0); if (!o.cars.includes(c)) o.cars.push(c); F.wagen.push(c); return c;
    };
    F.lass = (c) => { if (c.k36) FW.ab(c); dienst?.entfernen(c); loescheMotor(c.held); const i = F.wagen.indexOf(c); if (i >= 0) F.wagen.splice(i, 1); const j = o.cars.indexOf(c); if (j >= 0) o.cars.splice(j, 1); };
    F.hinweis = hinweis; F.naechstes = naechstes; F.ein = ein; F.aus = aus; F.schritt = schritt; F.taste = taste; F.TYP = TYP; F.tuer = tuer;
    return F;
  };
})();
