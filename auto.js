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
      const k = naechstes(), schnell = Math.hypot(P.vel.x, P.vel.z) > 6.2;
      if (k) return { text: (schnell && WG && art(k) !== 'bus' ? 'Durchs Fenster · ' : 'Einsteigen · ') + NAME[art(k)] + (WG && !o.touch && !schnell ? ' (halten: Tür abreißen)' : ''), tun: () => {
        if (!WG) return ein(k); if (schnell && art(k) !== 'bus') return ein(k, 'fenster');
        if (o.haelt()) F.druck = { k, t: 0 }; else ein(k, 'normal'); } };
      const f = o.ohneNetz && o.ohneNetz() ? null : fernes(); if (f) return { text: 'Tür mit dem Netz aufreißen · ' + NAME[art(f)], tun: () => ein(f, 'netz') };
      return null;
    }

    /* ---- Einsteigen ---- */
    function ein(k, wie) {
      let c = k.c;
      if (!c) { c = o.ausParken(k.p); if (!c) return; c.ausPark = k.p; o.cars.push(c); }
      if (!c.held) {
        const fahrer = !c.ausPark;
        c.held = { alt: { axis: c.axis, lane: c.lane, dir: c.dir, s: c.s }, v: 0, vq: 0, lenk: 0, gier: c.mesh.rotation.y, dGier: 0, y: c.mesh.position.y, vy: 0, nick: 0, roll: 0, schaden: 0, rauch: 0, hit: 0 };
        if (o.verkehrLos) o.verkehrLos(c); c.held.v = (c.tempoJetzt || 0) * .3; F.wagen.push(c); c.leer = true; c.mesh.rotation.order = 'YXZ';
        c.held.fahrerDrin = fahrer;
      }
      F.auto = c; const w = c.held; w.t = 0; w.von = P.pos.clone(); w.vonGier = P.facing;
      if (WG) { const m = c.mesh, sx = (P.pos.x - m.position.x) * Math.cos(m.rotation.y) - (P.pos.z - m.position.z) * Math.sin(m.rotation.y), sd = c.typ.art === 'bus' ? -1 : Math.sign(sx) || 1, t = WG.tuer(T, m, c.typ.art, sd); if (t.weg) wie = 'offen'; else if (t.ohneGlas && wie === 'normal') wie = 'fenster'; w.ein = { art: wie || 'normal', t: 0, dauer: { normal: 1.35, reissen: 1.45, netz: 1.25, fenster: .62, offen: .7 }[wie || 'normal'], drueber: t.s !== sd }; } else w.ein = null;
      if (!w.ein) fahrerWeg(c); w.licht = false; w.steht = 0;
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
      const g = V(tu.griff[0], tu.griff[1], tu.griff[2]); if (!tu.weg) tu.g.localToWorld(g.set(tu.griff[0] - tu.s * Math.abs(tu.griff[0] - 0) + tu.s * .03, tu.griff[1], tu.griff[2] - tu.zs)); else m.localToWorld(g);
      const steh = tuer(c, 1, E.art === 'reissen' ? .80 : .62), q = m.rotation.y; steh.x -= Math.sin(q) * .32; steh.z -= Math.cos(q) * .32; const aussen = V(Math.cos(q) * tu.s, 0, -Math.sin(q) * tu.s), zu = Math.atan2(-aussen.x, -aussen.z); steh.y = o.groundY(steh.x, steh.z, m.position.y + .5);
      E.griff = g; E.blick = zu; E.ort = steh; E.hand = 0; E.sitz = 0; E.lehn = 0; E.faden = 0; E.bogen = 0; E.gang = 0;
      if (E.art === 'normal') {
        const a = gl(0, .26, t); E.ort = w.von.clone().lerp(steh, a); E.gang = t < .26 ? 1 : 0; E.hand = gl(.20, .34, t) * (1 - gl(.74, .86, t));
        if (t > .34) einmal('auf', () => { WG.oeffnen(m, true, 8); o.SFX.autotuer(.10); }); if (t > .55) einmal('raus', () => fahrerWeg(c));
        E.ort.addScaledVector(aussen, .34 * gl(.34, .58, t) * (1 - gl(.70, .90, t))); E.lehn = -.18 * gl(.34, .55, t) * (1 - gl(.7, .9, t)); E.sitz = gl(.80, 1.16, t); if (t > 1.12) einmal('zu', () => { WG.oeffnen(m, false, 11); }); if (t > 1.28) einmal('klapp', () => o.SFX.autotuer(.12));
      } else if (E.art === 'reissen') {
        const a = gl(0, .22, t); E.ort = w.von.clone().lerp(steh, a); E.gang = t < .22 ? 1 : 0; E.hand = 2 * gl(.16, .30, t) * (1 - gl(.70, .80, t)); const zug = gl(.32, .62, t) * (1 - gl(.66, .86, t)); E.lehn = -.55 * zug; E.ort.addScaledVector(aussen, .16 * zug);
        if (t > .30 && t < .62) { tu.g.rotation.z = Math.sin(t * 90) * .012; tu.g.position.x = tu.s * (Math.abs(tu.griff[0]) - .03) + tu.s * .05 * zug; einmal('knarz', () => o.SFX.blech(.07)); }
        if (t > .62) einmal('weg', () => { const r = aussen.clone().multiplyScalar(5.5); r.x -= Math.sin(q) * 3; r.z -= Math.cos(q) * 3; r.y = 5.2; wegReissen(c, r); }); if (t > .72) einmal('raus', () => fahrerWeg(c)); E.sitz = gl(.95, 1.35, t);
      } else if (E.art === 'netz') {
        E.ort = w.von.clone(); E.blick = Math.atan2(g.x - w.von.x, g.z - w.von.z); E.hand = 2 * gl(0, .10, t) * (1 - gl(.46, .56, t)); E.faden = t < .52 && !E.weg ? gl(0, .13, t) : 0; E.lehn = -.42 * gl(.18, .40, t) * (1 - gl(.44, .60, t));
        einmal('schuss', () => o.SFX.web()); if (t > .18 && !tu.weg) { tu.g.rotation.y = -tu.s * .10 * gl(.18, .40, t); }
        if (t > .42) einmal('weg', () => { const r = w.von.clone().sub(m.position); r.y = 0; r.normalize().multiplyScalar(9.5); r.y = 5.8; r.x += aussen.x * 1.6; r.z += aussen.z * 1.6; wegReissen(c, r); }); if (t > .52) einmal('raus', () => fahrerWeg(c));
        const f = klemm((t - .56) / .40, 0, 1), nah = tuer(c, 1, .30); nah.y = m.position.y + .30; E.ort = w.von.clone().lerp(nah, f * f * (3 - 2 * f)); E.ort.y += Math.sin(Math.PI * f) * .55; E.sitz = gl(.92, 1.20, t); E.flug = t > .56;
      } else if (E.art === 'fenster') {
        const f = klemm(t / .34, 0, 1), nah = tuer(c, 1, .34); nah.y = m.position.y + .52; E.ort = w.von.clone().lerp(nah, f); E.ort.y += Math.sin(Math.PI * f) * .30; E.blick = zu; E.sitz = gl(.30, .56, t); E.flug = true; E.lehn = .55 * f;
        einmal('hopp', () => o.SFX.swoosh()); if (t > .30) einmal('glas', () => { const r = aussen.clone().multiplyScalar(-2.5); WG.scheibe(T, m, r); o.SFX.glas(.12); o.wackel(.06); fahrerWeg(c); });
      } else { fahrerWeg(c); E.sitz = gl(.12, .62, t); E.gang = t < .2 ? 1 : 0; }
      if (E.drueber && E.sitz < .5) E.ort.y += Math.sin(Math.PI * klemm(t / .3, 0, 1)) * 1.7;
      if (E.t >= E.dauer) { w.ein = null; w.t = .46; }
    }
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
      const dach = m.position.y + ((m.userData.collisionHull && m.userData.collisionHull.roof) || 1.9);
      if (tempo > 7 && !hart) {
        /* In voller Fahrt: durchs Fenster nach oben weg, der Schwung bleibt. */
        P.pos.set(m.position.x, dach + .25, m.position.z); P.vel.set(c.vx * .95, 15.5, c.vz * .95); P.onGround = false; P.state = 'air'; P.jumps = 1; P.katFlug = 1.2;
        o.popupWorld('Absprung!', P.pos, '#bfe8ff'); o.SFX.zip(); o.trick(); return;
      }
      for (const [s, weit] of [[1, .62], [-1, .62], [1, 1.1], [-1, 1.1]]) {
        const p = tuer(c, s, weit), y = o.groundY(p.x, p.z, m.position.y + .6);
        if (Math.abs(y - m.position.y) > 1.1 || !o.platzFrei(p.x, p.z, .36) || o.wagenDa(p.x, p.z, c)) continue;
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
      c.vx -= nx * vn * (1 + e); c.vz -= nz * vn * (1 + e);
      const rx = x - m.x, rz = z - m.z; w.dGier += klemm((rz * nx - rx * nz) * -vn * .055, -1.6, 1.6);
      c.vx *= .96; c.vz *= .96; return -vn;
    }
    function knall(c, w, wucht, x, y, z) {
      if (wucht < 2.2 || w.hit > 0) return; w.hit = .16;
      const k = klemm(wucht / 22, 0, 1); o.SFX.crash(.05 + .16 * k, 0); o.funken(V(x, y, z), .8 + 1.5 * k, 0xffd9a0);
      if (F.auto === c) { o.wackel(.10 + .38 * k); if (wucht > 9) o.halt(.03 + .04 * k); }
      if (wucht > 4.2) verbeulen(c, x, z, wucht);
      if (wucht > 7) { w.schaden += (wucht - 6) * .75 / werte(c).masse; o.staub(V(x, y - .4, z), .7 + k); }
      if (w.schaden > 100 && !c.kaputt) { c.kaputt = true; if (F.auto === c) o.popupScreen('Motorschaden! Der Wagen fährt nicht mehr'); }
    }
    /* Aufprallort in Wagenkoordinaten, Richtung nach innen. */
    const _bp = V(), _br = V();
    function verbeulen(c, x, z, wucht) {
      if (!WG || (c.beultCd || 0) > o.zeit()) return; c.beultCd = o.zeit() + .12; const m = c.mesh, [hb, hl] = halb(c), dx = x - m.position.x, dz = z - m.position.z, s = Math.sin(m.rotation.y), k = Math.cos(m.rotation.y);
      let l = dx * s + dz * k, q = dx * k - dz * s; const f = Math.max(Math.abs(l) / hl, Math.abs(q) / hb, .01); l /= f; q /= f; l *= .98; q *= .94;
      _bp.set(q, .72, l); _br.set(Math.abs(q) / hb > .9 && Math.abs(l) / hl < .86 ? -Math.sign(q) : -q / hb * .25, 0, Math.abs(l) / hl > .85 ? -Math.sign(l) : -l / hl * .2).normalize();
      WG.beule(T, m, _bp, _br, klemm(wucht * .0135, .06, .27));
      if (wucht > 12 && !m.userData.scherben) { m.userData.scherben = true; m.localToWorld(_bp.set(q * .7, 1.35, l * .4)); WG.glas(T, _bp, V(c.vx * .5, 2, c.vz * .5), 22); o.SFX.glas(.10); }
    }
    function physik(c, dt, E) {
      const w = c.held, m = c.mesh, W = werte(c), [hb, hl] = halb(c); let yaw = w.gier; const p = m.position;
      let fx = Math.sin(yaw), fz = Math.cos(yaw), vl = c.vx * fx + c.vz * fz, vq = c.vx * fz - c.vz * fx; const vAlt = vl;
      const gas = c.kaputt ? 0 : E.gas, tief = c.held.schaden > 60 ? .7 : 1;
      if (gas > .02) vl += (vl < -.4 ? W.brems : W.kraft * tief * Math.max(0, 1 - Math.pow(Math.max(0, vl) / (W.vmax * tief), 2))) * gas * dt;
      if (E.brems > .02) { if (vl > .5) vl = Math.max(0, vl - W.brems * E.brems * dt); else if (!c.kaputt) vl = Math.max(-W.vmax * .28, vl - W.kraft * .6 * E.brems * dt); }
      if (gas <= .02 && E.brems <= .02) { const r = (w.rollt ? 5.5 : 1.3) + Math.abs(vl) * .16; vl = Math.abs(vl) < r * dt ? 0 : vl - Math.sign(vl) * r * dt; }
      if (E.hand) { const r = 9; vl = Math.abs(vl) < r * dt ? 0 : vl - Math.sign(vl) * r * dt; }
      /* ---- Lenken ----
         Der Einschlag ist durch die Querbeschleunigung begrenzt: bei Schritt-
         tempo dreht der Wagen eng, bei Tempo weit und ruhig. Die Raeder
         schlagen erst zuegig, dann langsamer ein und laufen schneller zurueck,
         als sie einschlagen. */
      const av = Math.abs(vl), max = Math.min(W.lenk, Math.atan(W.quer * (E.hand ? 1.5 : 1) * W.stand / Math.max(9, av * av))), soll0 = E.lenk * max;
      const zurueck = Math.abs(soll0) < Math.abs(w.lenk) || soll0 * w.lenk < 0;
      w.lenk += (soll0 - w.lenk) * (1 - Math.exp(-dt * (zurueck ? 13 : 7.5 - 2.5 * klemm(av / 25, 0, 1))));
      let soll = vl / W.stand * Math.tan(w.lenk) * (E.hand && av > 5 ? 1.55 : 1);
      /* Wer nicht lenkt, dem zieht der Wagen sanft gerade in die Strasse. */
      if (Math.abs(E.lenk) < .05 && !E.hand && vl > 4) { const q = Math.PI / 2, ab = yaw - Math.round(yaw / q) * q; if (Math.abs(ab) < .24) soll -= ab * Math.min(2.2, .5 + av * .10); }
      w.dGier += (soll - w.dGier) * (1 - Math.exp(-dt * (E.hand ? 5 : 12)));
      c.vx = fx * vl + fz * vq; c.vz = fz * vl - fx * vq; yaw += w.dGier * dt;
      fx = Math.sin(yaw); fz = Math.cos(yaw); let l2 = c.vx * fx + c.vz * fz, q2 = c.vx * fz - c.vz * fx;
      const griff = (E.hand ? 1.7 : W.griff) * (Math.abs(q2) > 5 ? .55 : 1), qVor = q2; q2 *= Math.exp(-griff * dt); l2 += Math.sign(l2) * Math.abs(qVor - q2) * .35;
      w.rutsch = Math.abs(q2); c.vx = fx * l2 + fz * q2; c.vz = fz * l2 - fx * q2; w.gier = yaw;
      if (o.kippen) { const ab = o.kippen().fahre(c, hb, hl, fx, fz, dt); if (ab > 0) { c.vx *= 1 - ab; c.vz *= 1 - ab; if (F.auto === c) { o.wackel(.05 + ab * .5); if (ab > .12) { w.schaden += 2; verbeulen(c, p.x + fx * hl, p.z + fz * hl, 6.5); } } } }
      /* Fahren in kleinen Teilschritten, damit bei Tempo keine Wand uebersprungen wird. */
      const weg = Math.hypot(c.vx, c.vz) * dt, n = Math.max(1, Math.ceil(weg / .35)); w.hit = Math.max(0, w.hit - dt);
      for (let i = 0; i < n; i++) {
        const ax = p.x, az = p.z; p.x += c.vx * dt / n; p.z += c.vz * dt / n;
        /* Kaimauer, Schaechte und Treppen: nicht hineinfallen, sondern anstossen. */
        /* An allen Ecken pruefen, nicht nur in der Mitte: ein Bus ist breit,
           und eine Treppe faengt mit einer kleinen Stufe an. */
        let loch = null;
        for (let j = 0; j < 10 && !loch; j++) { const l = (Math.floor(j / 2) / 2 - 1) * hl * .96, q = (j % 2 ? 1 : -1) * hb * .9, x = p.x + fx * l + fz * q, z = p.z + fz * l - fx * q; if (o.wasser(x, z) || o.groundY(x, z, p.y + .7) < p.y - .8 || o.schacht(x, z)) loch = [x, z]; }
        if (loch) { p.x = ax; p.z = az; const vn = Math.hypot(c.vx, c.vz); knall(c, w, vn * .7, loch[0], p.y + .5, loch[1]); c.vx *= -.22; c.vz *= -.22; w.dGier *= -.3; w.gier = yaw = w.gutG === undefined ? yaw : w.gutG; fx = Math.sin(yaw); fz = Math.cos(yaw); break; }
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
      w.gier += 0; vl = c.vx * fx + c.vz * fz; w.v = vl;
      /* Hoehe und Neigung aus dem Boden unter den Achsen. */
      const yv = o.groundY(p.x + fx * hl * .6, p.z + fz * hl * .6, p.y + .7), yh = o.groundY(p.x - fx * hl * .6, p.z - fz * hl * .6, p.y + .7), yb = (yv + yh) / 2;
      if (p.y > yb + .12) { w.vy -= 24 * dt; p.y += w.vy * dt; if (p.y <= yb) { if (w.vy < -4) { o.SFX.crash(.05, 0); if (F.auto === c) o.wackel(.12); } p.y = yb; w.vy = 0; } }
      else { p.y += (yb - p.y) * Math.min(1, dt * 14); w.vy = 0; }
      const laengs = (vl - vAlt) / Math.max(dt, .001); w.nick += (klemm(-laengs * .0024, -.05, .045) - Math.atan2(yv - yh, hl * 1.2) - w.nick) * Math.min(1, dt * 7);
      w.roll += (klemm(w.dGier * vl * .0042, -.075, .075) - w.roll) * Math.min(1, dt * 6);
      m.rotation.set(w.nick, w.gier, w.roll);
      /* Fuer Verkehr und Passanten: Achse, Spur und Richtung mitfuehren. */
      if (Math.abs(fx) > Math.abs(fz)) { c.axis = 'x'; c.dir = fx * (vl < -.5 ? -1 : 1) > 0 ? 1 : -1; c.s = p.x; c.lane = p.z; } else { c.axis = 'z'; c.dir = fz * (vl < -.5 ? -1 : 1) > 0 ? 1 : -1; c.s = p.z; c.lane = p.x; }
      c.tempoJetzt = Math.abs(vl);
      o.raeder(m, vl, dt); const R = m.userData.cityMotion; if (R) for (const q of R.wheels) if (q.front) q.steer.rotation.y = w.lenk;
      if (R && (E.brems > .1 && vl > .3 || E.hand)) R.brake.color.setHex(0xff4038);
      if (w.schaden > 60 && (w.rauch -= dt) <= 0) { w.rauch = .28; o.staub(V(p.x + fx * hl * .8, p.y + .9, p.z + fz * hl * .8), .55); }
    }

    /* ---- Andere Wagen, Gegner, Passanten ---- */
    function kontakte(c, dt, nurWagen) {
      const w = c.held, p = c.mesh.position, [hb, hl] = halb(c), fx = Math.sin(w.gier), fz = Math.cos(w.gier), tempo = Math.hypot(c.vx, c.vz);
      for (const a of o.cars) {
        if (a === c || a.aus || !a.mesh) continue; const q = a.mesh.position; if (Math.abs(q.x - p.x) > 13 || Math.abs(q.z - p.z) > 13 || Math.abs(q.y - p.y) > 2) continue;
        const [ab, al] = halb(a), ax = Math.sin(a.mesh.rotation.y), az = Math.cos(a.mesh.rotation.y), r = hb + ab - .12; let tief = 0, nx = 0, nz = 0, kx = 0, kz = 0;
        for (const s of [-1, 0, 1]) for (const t of al > 3 ? [-1, -.5, 0, .5, 1] : [-1, 0, 1]) {
          const x = p.x + fx * (hl - hb) * s, z = p.z + fz * (hl - hb) * s, u = q.x + ax * (al - ab) * t, v = q.z + az * (al - ab) * t, d = Math.hypot(x - u, z - v);
          if (r - d > tief) { tief = r - d; nx = (x - u) / (d || 1); nz = (z - v) / (d || 1); kx = (x + u) / 2; kz = (z + v) / 2; }
        }
        if (!tief) continue;
        const M = werte(c).masse, N = (TYP[a.typ && a.typ.art] || TYP.pkw).masse, teil = N / (M + N), rel = (c.vx - (a.vx || 0)) * nx + (c.vz - (a.vz || 0)) * nz;
        p.x += nx * tief * teil; p.z += nz * tief * teil; q.x -= nx * tief * (1 - teil); q.z -= nz * tief * (1 - teil);
        if (rel < 0) {
          c.vx -= nx * rel * (1 + .2) * teil; c.vz -= nz * rel * 1.2 * teil; const s = -rel * 1.2 * (1 - teil), dr = ((kz - q.z) * nx - (kx - q.x) * nz) * s * .05;
          if (a.held) { a.vx -= nx * s; a.vz -= nz * s; a.held.dGier += klemm(dr, -2, 2); a.held.rollt = true; }
          else { q.x -= nx * s * .10; q.z -= nz * s * .10; a.mesh.rotation.y += klemm(dr * .16, -.4, .4); a.tempoJetzt = 0; a.kurve = 1.5; if ((a.hupCd || 0) <= 0) { o.hupe(q.x, q.z); a.hupCd = 1.4; } }
          knall(c, w, -rel, kx, p.y + .7, kz); if (-rel > 5) verbeulen(a, kx, kz, -rel * .9);
          if (a.held && -rel > 7) { a.held.schaden += (-rel - 6) * .7 / N; if (F.auto === a) o.wackel(klemm(-rel / 40, .1, .4)); }
          if (F.gerammt && -rel > 4) F.gerammt(c, a, -rel);
        }
      }
      if (tempo < 3 || nurWagen) return;
      const treffer = (u, r) => { const dx = u.x - p.x, dz = u.z - p.z; if (Math.abs(u.y - p.y) > 1.6) return false; const l = dx * fx + dz * fz, q = dx * fz - dz * fx; return Math.abs(l) < hl + r && Math.abs(q) < hb + r; };
      for (const e of o.enemies) {
        if (e.dead || e.gehalten || e.anWand || (e.autoHit || 0) > o.zeit() || !treffer(e.pos, .35)) continue; e.autoHit = o.zeit() + .8;
        o.brichAb(e); o.schadeGegner(e, Math.min(70, tempo * (e.boss ? .9 : 2.4)), 'kick'); const q = (e.pos.x - p.x) * fz - (e.pos.z - p.z) * fx;
        if (!e.boss) { e.vel.x = c.vx * .75 + fz * Math.sign(q) * 3; e.vel.z = c.vz * .75 - fx * Math.sign(q) * 3; e.vel.y = 4 + tempo * .18; e.geworfen = .8; e.staggerT = Math.max(e.staggerT, 1.3); }
        c.vx *= .9; c.vz *= .9; o.SFX.kick(); o.funken(V(e.pos.x, e.pos.y + 1, e.pos.z), 1.2, 0xffe0a0); o.wackel(.16); o.halt(.03);
      }
      for (const z of o.civilians) {
        if (z.state === 'hurt' || (z.autoHit || 0) > o.zeit() || !treffer(z.pos, .22)) continue; z.autoHit = o.zeit() + 2.5;
        const q = (z.pos.x - p.x) * fz - (z.pos.z - p.z) * fx, s = Math.sign(q) || 1; z.pos.x += fz * s * (hb + .45 - Math.abs(q)); z.pos.z -= fx * s * (hb + .45 - Math.abs(q));
        if (tempo > 9) { o.verletze(z); c.vx *= .8; c.vz *= .8; } else { z.state = 'flee'; z.fleeT = 3; }
      }
    }

    /* ---- Ein Bild ---- */
    const WG_zu = [];
    const LEER = { gas: 0, brems: 0, lenk: 0, hand: false };
    function schritt(dt) {
      F.rausCd = Math.max(0, F.rausCd - dt); if (WG) WG.takt(T, dt); if (o.kippen && (F.wagen.length || o.kippen().liste.length)) o.kippen().takt(dt);
      if (F.druck) { const D = F.druck; D.t += dt; if (!o.haelt() || !darf()) { F.druck = null; if (darf()) ein(D.k, 'normal'); } else if (D.t > .26) { F.druck = null; ein(D.k, art(D.k) === 'bus' ? 'normal' : 'reissen'); } }
      for (let i = WG_zu.length - 1; i >= 0; i--) if ((WG_zu[i][1] -= dt) <= 0) { WG.oeffnen(WG_zu[i][0], false, 11); WG_zu.splice(i, 1); }
      for (let i = F.wagen.length - 1; i >= 0; i--) {
        const c = F.wagen[i], w = c.held;
        if (c === F.auto) { const E = o.eingabe(); if (w.ein || w.t < .45) { E.gas = E.lenk = 0; E.brems = 0; E.hand = true; } else w.rollt = false; physik(c, dt, E); kontakte(c, dt); fahrt(c, dt, E); continue; }
        /* Wagen mit eigenem Fahrer (auftrag.js): gleiche Physik, andere Haende. */
        if (c.ki) { w.rollt = false; physik(c, dt, c.kaputt ? LEER : c.ki(c, dt)); kontakte(c, dt, true); continue; }
        if (Math.abs(w.v) > .05 || Math.hypot(c.vx, c.vz) > .1 || Math.abs(w.dGier) > .02) { w.rollt = true; physik(c, dt, LEER); if (Math.hypot(c.vx, c.vz) < .25) { c.vx = c.vz = w.v = w.dGier = 0; } }
        const m = c.mesh.position, d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z);
        if (d > 130 && o.zurueck(c)) F.wagen.splice(i, 1);
      }
    }
    function fahrt(c, dt, E) {
      const w = c.held, m = c.mesh, tempo = Math.hypot(c.vx, c.vz); if (w.ein) einstieg(c, dt); else w.t += dt;
      P.pos.copy(m.position); P.pos.y += .02; P.vel.set(c.vx, 0, c.vz); P.onGround = true; P.state = 'ground'; P.facing = w.gier; P.platform = null; P.jumps = 0;
      if (o.gefallen(P.pos)) { aus(true); return; }
      o.heldSitzt(c, w, dt);
      o.kamera(w.gier, w.v, dt); F.kamDist += (werte(c).kam + tempo * .055 - F.kamDist) * Math.min(1, dt * 2);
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
      if (code === 'KeyR') { if (Math.abs(c.held.v) < 2) { const l = o.strasse(c.mesh.position); if (l) { c.mesh.position.set(l.x, l.y, l.z); c.held.gier = l.ry; c.vx = c.vz = c.held.v = c.held.dGier = 0; o.popupScreen('Zurück auf die Straße'); } } return true; }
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
      c.vx = c.vz = 0; c.mesh.rotation.order = 'YXZ'; c.mesh.rotation.set(0, gier, 0); if (!o.cars.includes(c)) o.cars.push(c); F.wagen.push(c); return c;
    };
    F.lass = (c) => { const i = F.wagen.indexOf(c); if (i >= 0) F.wagen.splice(i, 1); const j = o.cars.indexOf(c); if (j >= 0) o.cars.splice(j, 1); };
    F.hinweis = hinweis; F.naechstes = naechstes; F.ein = ein; F.aus = aus; F.schritt = schritt; F.taste = taste; F.TYP = TYP; F.tuer = tuer;
    return F;
  };
})();
