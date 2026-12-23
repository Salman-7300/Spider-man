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
      pkw:     { vmax: 32, kraft: 11.5, brems: 24, griff: 8.0, lenk: .60, stand: 2.7, masse: 1.0, kam: 7.0 },
      sport:   { vmax: 42, kraft: 16.0, brems: 28, griff: 9.0, lenk: .58, stand: 2.7, masse: 1.0, kam: 7.0 },
      taxi:    { vmax: 32, kraft: 11.0, brems: 23, griff: 7.6, lenk: .60, stand: 2.7, masse: 1.05, kam: 7.2 },
      polizei: { vmax: 39, kraft: 14.5, brems: 27, griff: 8.8, lenk: .60, stand: 2.8, masse: 1.1, kam: 7.3 },
      bus:     { vmax: 21, kraft: 5.6, brems: 14, griff: 10, lenk: .52, stand: 5.4, masse: 3.4, kam: 12.5 },
      lkw:     { vmax: 23, kraft: 6.2, brems: 15, griff: 10, lenk: .52, stand: 4.6, masse: 2.8, kam: 11.5 } };
    const F = { auto: null, wagen: [], kamDist: 7, spruch: 0, sehen: 0, rausCd: 0, tipps: 0 };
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
        if (c.aus || !c.mesh || c.notfall || c.notfallWeg || c.notfallEinsatz || c.eventId || c.flucht || c.leer && !c.held || c.kaputt) continue;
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
    function hinweis() {
      const k = naechstes(); if (!k) return null;
      return { text: 'Einsteigen · ' + NAME[k.c ? k.c.typ.art : k.p.art], tun: () => ein(k) };
    }

    /* ---- Einsteigen ---- */
    function ein(k) {
      let c = k.c;
      if (!c) { c = o.ausParken(k.p); if (!c) return; c.ausPark = k.p; o.cars.push(c); }
      if (!c.held) {
        const fahrer = !c.ausPark;
        c.held = { alt: { axis: c.axis, lane: c.lane, dir: c.dir, s: c.s }, v: 0, vq: 0, lenk: 0, gier: c.mesh.rotation.y, dGier: 0, y: c.mesh.position.y, vy: 0, nick: 0, roll: 0, schaden: 0, rauch: 0, hit: 0 };
        c.held.v = (c.tempoJetzt || 0) * .3; F.wagen.push(c); c.leer = true; c.mesh.rotation.order = 'YXZ';
        if (fahrer) { o.fahrerRaus(c, tuer(c, 1)); o.popupWorld(['Hey! Mein Auto!', 'Was soll das?!', 'Bring ihn heil zurück!'][F.spruch++ % 3], c.mesh.position, '#ffd9a8'); }
      }
      F.auto = c; const w = c.held; w.t = 0; w.von = P.pos.clone(); w.licht = false; w.steht = 0;
      P.platform = null; P.attackBuffer = null; P.ziel = null; P.vel.set(0, 0, 0); P.onGround = true; P.state = 'ground'; P.duckt = false; P.hockeT = 0;
      F.kamDist = werte(c).kam; o.SFX.autotuer(.10); anzeige(true);
      if (F.tipps++ < 2) o.popupScreen(o.touch ? 'Stick: Gas, Bremse, Lenken · Handeln: aussteigen' : 'W Gas · S Bremse · A/D lenken · Leertaste Handbremse · C aussteigen');
    }
    /* Punkt neben der Tuer; seite 1 = Fahrerseite. */
    function tuer(c, seite, weit) {
      const m = c.mesh, sitz = m.userData.fahrerSitz || m.userData.cockpit && m.userData.cockpit.seat || m.userData.sitzplaetze && m.userData.sitzplaetze[0] || { x: -.44, z: 0 }, s = Math.sign(sitz.x || -1) * seite, q = s * (halb(c)[0] + (weit || .62)), l = sitz.z || 0;
      const co = Math.cos(m.rotation.y), si = Math.sin(m.rotation.y);
      return V(m.position.x + q * co + l * si, m.position.y, m.position.z - q * si + l * co);
    }

    /* ---- Aussteigen ---- */
    function aus(hart) {
      const c = F.auto; if (!c) return; const w = c.held, m = c.mesh, tempo = Math.hypot(c.vx, c.vz);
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
        P.pos.set(p.x, y, p.z); P.vel.set(0, 0, 0); P.onGround = true; o.SFX.autotuer(.10); return;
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
      if (wucht > 6) { w.schaden += (wucht - 5) * 2.1 / werte(c).masse; o.staub(V(x, y - .4, z), .7 + k); }
      if (w.schaden > 100 && !c.kaputt) { c.kaputt = true; if (F.auto === c) o.popupScreen('Motorschaden! Der Wagen fährt nicht mehr'); }
    }
    function physik(c, dt, E) {
      const w = c.held, m = c.mesh, W = werte(c), [hb, hl] = halb(c); let yaw = w.gier; const p = m.position;
      let fx = Math.sin(yaw), fz = Math.cos(yaw), vl = c.vx * fx + c.vz * fz, vq = c.vx * fz - c.vz * fx; const vAlt = vl;
      const gas = c.kaputt ? 0 : E.gas, tief = c.held.schaden > 60 ? .7 : 1;
      if (gas > .02) vl += (vl < -.4 ? W.brems : W.kraft * tief * Math.max(0, 1 - Math.pow(Math.max(0, vl) / (W.vmax * tief), 2))) * gas * dt;
      if (E.brems > .02) { if (vl > .5) vl = Math.max(0, vl - W.brems * E.brems * dt); else if (!c.kaputt) vl = Math.max(-W.vmax * .28, vl - W.kraft * .6 * E.brems * dt); }
      if (gas <= .02 && E.brems <= .02) { const r = (w.rollt ? 5.5 : 1.3) + Math.abs(vl) * .16; vl = Math.abs(vl) < r * dt ? 0 : vl - Math.sign(vl) * r * dt; }
      if (E.hand) { const r = 9; vl = Math.abs(vl) < r * dt ? 0 : vl - Math.sign(vl) * r * dt; }
      /* Lenken: bei Tempo kleinerer Einschlag; die Handbremse laesst das Heck kommen. */
      const max = W.lenk / (1 + Math.pow(Math.abs(vl) / 12, 1.35)); w.lenk += (E.lenk * max - w.lenk) * Math.min(1, dt * (Math.abs(E.lenk) > .05 ? 6.5 : 10));
      const soll = vl / W.stand * Math.tan(w.lenk) * (E.hand && Math.abs(vl) > 5 ? 1.7 : 1);
      w.dGier += (soll - w.dGier) * Math.min(1, dt * (E.hand ? 5 : 11));
      c.vx = fx * vl + fz * vq; c.vz = fz * vl - fx * vq; yaw += w.dGier * dt;
      fx = Math.sin(yaw); fz = Math.cos(yaw); let l2 = c.vx * fx + c.vz * fz, q2 = c.vx * fz - c.vz * fx;
      const griff = (E.hand ? 1.7 : W.griff) * (Math.abs(q2) > 5 ? .55 : 1), qVor = q2; q2 *= Math.exp(-griff * dt); l2 += Math.sign(l2) * Math.abs(qVor - q2) * .35;
      w.rutsch = Math.abs(q2); c.vx = fx * l2 + fz * q2; c.vz = fz * l2 - fx * q2; w.gier = yaw;
      /* Fahren in kleinen Teilschritten, damit bei Tempo keine Wand uebersprungen wird. */
      const weg = Math.hypot(c.vx, c.vz) * dt, n = Math.max(1, Math.ceil(weg / .35)); w.hit = Math.max(0, w.hit - dt);
      for (let i = 0; i < n; i++) {
        const ax = p.x, az = p.z; p.x += c.vx * dt / n; p.z += c.vz * dt / n;
        /* Kaimauer, Schaechte und Treppen: nicht hineinfallen, sondern anstossen. */
        for (const s of [1, -1]) { const x = p.x + fx * hl * .92 * s, z = p.z + fz * hl * .92 * s; if (o.wasser(x, z) || o.groundY(x, z, p.y + .7) < p.y - .8) { p.x = ax; p.z = az; const vn = Math.hypot(c.vx, c.vz); knall(c, w, vn, x, p.y + .5, z); c.vx *= -.25; c.vz *= -.25; break; } }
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
    function kontakte(c, dt) {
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
          knall(c, w, -rel, kx, p.y + .7, kz);
        }
      }
      if (tempo < 3) return;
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
    const LEER = { gas: 0, brems: 0, lenk: 0, hand: false };
    function schritt(dt) {
      F.rausCd = Math.max(0, F.rausCd - dt);
      for (let i = F.wagen.length - 1; i >= 0; i--) {
        const c = F.wagen[i], w = c.held;
        if (c === F.auto) { const E = o.eingabe(); if (w.t < .45) { E.gas = E.brems = 0; } else w.rollt = false; physik(c, dt, E); kontakte(c, dt); fahrt(c, dt, E); continue; }
        if (Math.abs(w.v) > .05 || Math.hypot(c.vx, c.vz) > .1 || Math.abs(w.dGier) > .02) { w.rollt = true; physik(c, dt, LEER); if (Math.hypot(c.vx, c.vz) < .25) { c.vx = c.vz = w.v = w.dGier = 0; } }
        const m = c.mesh.position, d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z);
        if (d > 130 && o.zurueck(c)) F.wagen.splice(i, 1);
      }
    }
    function fahrt(c, dt, E) {
      const w = c.held, m = c.mesh, tempo = Math.hypot(c.vx, c.vz); w.t += dt;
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
    F.hinweis = hinweis; F.naechstes = naechstes; F.ein = ein; F.aus = aus; F.schritt = schritt; F.taste = taste; F.TYP = TYP; F.tuer = tuer;
    return F;
  };
})();
