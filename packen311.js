/* ======================= KOBALT packt zu (3.11) =======================
   Im Flug greift er sich einen Gegner und nimmt ihn mit. Was dann passiert,
   entscheidet der Spieler:

     R            hinfliegen und packen, nochmal R: loslassen
     Wand         einfach dagegen fliegen: er drueckt ihn in die Fassade
                  und kann ihn daran entlangziehen (W A S D, hoch, runter)
     Klick        werfen, an der Wand: Impulsstoss aus naechster Naehe
     G            mit ihm zusammen in den Boden einschlagen

   Wer aus grosser Hoehe faellt, schlaegt entsprechend hart auf und reisst
   die anderen unter sich um. Bosse lassen sich nur kurz festhalten.
   window.CITY_PACKEN311(THREE, K, o, w) */
(function () {
  'use strict';
  window.CITY_PACKEN311 = function (T, K, o, w) {
    const p = o.player, G = o.enemies, g3 = o.griff311, V = (x, y, z) => new T.Vector3(x, y, z), H = Math.hypot, klemm = (x, a, b) => x < a ? a : x > b ? b : x, weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); }, zu = () => Math.random() - .5;
    const W = { weit: 24, nah: 6, tempo: 40, cd: 1.1, cdBoss: 14, halt: 10, haltSchwer: 6, haltBoss: 4, schleif: 12, schleifT: 20, wurf: 32 };
    const S = { an: null, cd: 0, faellt: [], zaehler: { gepackt: 0, wand: 0, durch: 0, geschleift: 0, wurf: 0, fallen: 0, aufprall: 0, einschlag: 0, los: 0, tiefster: 0 }, hinweis: 0 };
    const t1 = V(), t2 = V(), t3 = V(), griff = V(), gross = (e) => (e.typ && e.typ.groesse) || 1, schwer = (e) => !!(e.boss || e.typ && e.typ.koloss);
    const schade = (e, d, a) => { d = Math.min(d, e.hp - 1); if (d >= 1) o.schaden(e, d, a); };      // solange er ihn haelt, geht keiner K.o.
    const darf = (e) => w.lebt(e) && e.visual && !e.film && !e.finish && !e.gepackt && !e.greift && !e.luftFinish && !e.wandFinish && !e.training && !e.klon && !e.reich && !e.policeCustody && !e.kran && !e.strom && !e.ein310 && !(e.webT > 0 && e.webStufe >= 3) && (!e.boss || g3.bossPackbar(e));

    /* ================= Zupacken ================= */
    S.ziel = function () {
      const l = w.ziele(4, W.weit, .72).filter(darf); let b = l[0] || null;
      if (!b) { let bd = W.nah; for (const e of G) { if (!darf(e)) continue; const d = e.pos.distanceTo(p.pos); if (d < bd) { bd = d; b = e; } } }
      return b && o.frei(p.pos.x, p.pos.y + 1.2, p.pos.z, b.pos.x, b.pos.y + 1.1, b.pos.z) ? b : null;
    };
    S.start = function () {
      if (S.an || !K.flug || p.dead) return false; if (o.traegt && o.traegt()) { w.klang.leer(); o.popup('Erst die Person absetzen'); return true; } if (S.cd > 0) { w.klang.leer(); return true; }
      const e = S.ziel(); if (!e) { w.klang.leer(); o.popup(G.some((q) => w.lebt(q) && q.boss && q.pos.distanceTo(p.pos) < W.nah + 4 && !g3.bossPackbar(q)) ? 'Den bekommt er gerade nicht zu fassen' : 'Niemand zum Packen in Reichweite'); return true; }
      S.an = { e, ph: 'hin', t: 0, T: 0, ein: 0, u: 0, ph2: Math.random() * 6 }; K.sturz = null; K.dash = null; w.klang.impuls(); return true;
    };
    function zugepackt(A) {
      const e = A.e; o.brichAb(e); if (e.nieder) { e.iFrames = 0; g3.niederEnde(e); } if (e.anWand) e.anWand = null;
      e.attack = null; e.warnT = 0; e.geworfen = 0; e.ein310 = { mod: 'pack311', t: 0 }; A.ph = 'hand'; A.t = 0; A.u = K.u || 0; A.rest = e.boss ? W.haltBoss : schwer(e) ? W.haltSchwer : W.halt; S.zaehler.gepackt++;
      schade(e, 8, 'punch'); w.klang.landung(.55); w.blitz(t1.set(e.pos.x, e.pos.y + 1.3, e.pos.z), 1.0, .5); o.halt(.05); o.ruck(.16); p.vel.multiplyScalar(.35); p.vel.y = Math.max(p.vel.y, 5); p.iFrames = Math.max(p.iFrames || 0, .5);
      if (S.hinweis < 4) { S.hinweis++; o.popup('Gepackt! Flieg gegen eine Wand oder hoch · R loslassen · Klick werfen · G Einschlag'); }
    }

    /* Wo seine Faust den Kragen haelt. Der Gegner haengt daran, die Haende zielen dorthin. */
    function greife(A, ziel) {
      const u = A.u, f = p.facing, F = { x: Math.sin(f), z: Math.cos(f) }, s = weich(A.sturz || 0), q = A.seit || 0, vor = (.44 + .50 * u) * (1 - s) + .62 * s + q * .12, hoch = (1.56 - .20 * u) * (1 - s) + .06 * s, seit = -(.50 - .32 * u) * (1 - q) * (1 - s);
      return ziel.set(p.pos.x + F.x * vor + F.z * seit, p.pos.y + hoch + .015 * Math.sin(K.zeit * 2.3), p.pos.z + F.z * vor - F.x * seit);
    }

    /* ================= Je Bild, vor der Bewegung =================
       Gibt 'selbst' zurueck, wenn die Geschwindigkeit schon feststeht. */
    const wandVor = (weit) => g3.wand(p.pos.x, p.pos.y + 1.1, p.pos.z, weit);
    S.lenke = function (dt, hebt, senkt, d, turbo) {
      const A = S.an; if (!A) return null; const e = A.e; A.t += dt; A.T += dt; A.seit = (A.seit || 0) + ((A.ph === 'wand' ? 1 : 0) - (A.seit || 0)) * (1 - Math.exp(-dt * 12)); A.ein = Math.min(1, A.ein + dt / .16);
      if (A.ph === 'hin') {
        if (!darf(e) || A.t > 1.1) { S.an = null; S.cd = .35; return null; }
        t1.set(e.pos.x - p.pos.x, e.pos.y + .25 * gross(e) - p.pos.y, e.pos.z - p.pos.z); const fl = H(t1.x, t1.z), l = t1.length(); p.iFrames = Math.max(p.iFrames || 0, .15);
        if (fl < 1.15 && Math.abs(t1.y) < 1.5) { p.facing = Math.atan2(t1.x, t1.z) || p.facing; zugepackt(A); return 'selbst'; }
        const v = Math.min(W.tempo * klemm(A.t / .10, .45, 1), Math.max(6, (l - .7) / Math.max(dt, .001))); p.vel.copy(t1).multiplyScalar(v / (l || 1)); const zb = Math.atan2(t1.x, t1.z); p.facing += Math.atan2(Math.sin(zb - p.facing), Math.cos(zb - p.facing)) * (1 - Math.exp(-dt * 18)); return 'selbst';
      }
      if (e.dead || !e.ein310) { S.los('tot'); return null; }
      if ((A.rest -= dt) <= 0) { o.popup(e.boss ? 'Er sprengt deinen Griff' : 'Er hat sich losgerissen'); S.los('frei'); return null; }
      A.sturz = klemm((A.sturz || 0) + (K.sturz ? dt / .16 : -dt / .2), 0, 1);
      if (A.ph === 'hand') {
        A.u += (Math.min(1, (K.u || 0) * 1.1) - A.u) * (1 - Math.exp(-dt * 8)); if (K.sturz) return null;
        /* Schraeg angeflogen zaehlt fast das ganze Tempo */ const v = H(p.vel.x, p.vel.z), c = A.t > .18 && v > 3 ? wandVor(1.35 + v * dt * 1.5) : null; if (c && p.pos.y + 1.6 < c.h) { const rein = -(p.vel.x * c.nx + p.vel.z * c.nz); if (rein > 3.2) { anWand(A, c, rein > .6 * v ? Math.max(rein, v * .92) : rein); return 'selbst'; } }
        return null;
      }
      /* ---- An der Wand: druecken und schleifen ---- */
      const c = wandVor(2.1); if (!c || p.pos.y + 1.2 > c.h || Math.abs(c.nx - A.n.x) + Math.abs(c.nz - A.n.z) > .5) { ab(A, 2); return null; }
      const Q = { x: A.n.z, z: -A.n.x }, rein = d ? -(d.x * A.n.x + d.z * A.n.z) : 0, quer = d ? d.x * Q.x + d.z * Q.z : 0; if (rein < -.55 && A.t > .25) { ab(A, 9); return null; }
      const tempo = (turbo ? W.schleifT : W.schleif) * (schwer(e) ? .65 : 1), vq = Math.abs(quer) > .35 ? Math.sign(quer) * tempo : 0, vh = (hebt ? 1 : 0) * tempo * .9 - (senkt ? 1 : 0) * tempo; A.v.x += (vq - A.v.x) * (1 - Math.exp(-dt * 7)); A.v.y += (vh - A.v.y) * (1 - Math.exp(-dt * 7));
      const tief = g3.tiefe(c, A.n.x, A.n.z, p.pos.y + 1.1), fl = { x: c.x - A.n.x * tief, z: c.z - A.n.z * tief }, ist = (p.pos.x - fl.x) * A.n.x + (p.pos.z - fl.z) * A.n.z, soll = Math.max(1.02 + .22 * (gross(e) - 1), tief + .5), zug = (soll - ist) * 12;
      p.vel.set(Q.x * A.v.x + A.n.x * zug, A.v.y, Q.z * A.v.x + A.n.z * zug); A.tief = tief; A.u += (0 - A.u) * (1 - Math.exp(-dt * 12)); const soll2 = Math.atan2(-A.n.x, -A.n.z); p.facing += Math.atan2(Math.sin(soll2 - p.facing), Math.cos(soll2 - p.facing)) * (1 - Math.exp(-dt * 16));
      const weg = H(A.v.x, A.v.y) * dt; A.weg += weg; S.zaehler.geschleift += weg; rutscht(A, e, fl, weg, dt);
      if (o.boden(p.pos.x, p.pos.z, p.pos.y + .4) > p.pos.y - .25 && A.v.y < 0) { A.v.y = 0; p.vel.y = 1.5; } return 'selbst';
    };
    function ab(A, v) { A.ph = 'hand'; A.t = 0; p.vel.x += A.n.x * v; p.vel.z += A.n.z * v; }
    function anWand(A, c, v) {
      const e = A.e, k = klemm(v / 20, .35, 2.1) * (K.schwer ? 1.3 : 1), tief = g3.tiefe(c, c.nx, c.nz, p.pos.y + 1.1), q = V(c.x - c.nx * tief, p.pos.y + 1.25, c.z - c.nz * tief); A.ph = 'wand'; A.t = 0; A.n = { x: c.nx, z: c.nz }; A.v = V(0, 0, 0); A.weg = 0; A.hieb = k; S.zaehler.wand++;
      const r = g3.haus(q, 'wucht', klemm(k * (v > 26 ? .9 : .62), .3, 1.7)); o.staub(q, 1.2 + k); w.blitz(q, 1.1 + .7 * k, .55); for (let i = 0; i < 12; i++) w.funke(q, t2.set(c.nx * 5 + zu() * 7, 1 + Math.random() * 4, c.nz * 5 + zu() * 7), .05, .5, [1, .72, .38]); w.klang.landung(klemm(.5 + k * .4, 0, 1)); w.klang.stoss(); o.halt(.04 + .03 * k); o.ruck(.16 + .14 * k);
      p.vel.set(0, 0, 0); schade(e, e.boss ? Math.min(40, 14 + v * .8) : 10 + v * .8, 'kick'); if (v > 26) o.kombo && o.kombo();
      /* Mit Turbo ins Erdgeschoss: die Wand gibt nach, er fliegt hindurch */
      if (r && r.loch === 2 && !e.boss && p.pos.y < 4.2 && v > 24) { S.zaehler.durch++; const x = e; x.pos.set(q.x - c.nx * .2, Math.max(p.pos.y, o.boden(q.x, q.z, p.pos.y + .5)), q.z - c.nz * .2); S.los('durch', [-c.nx * 13, 3.2, -c.nz * 13]); g3.ruf('DURCH DIE WAND!', q); p.vel.set(c.nx * 6, 3, c.nz * 6); }
    }
    /* Solange er an der Fassade entlanggezogen wird: Funken, Staub, Risse, Schaden */
    function rutscht(A, e, fl, weg, dt) {
      const v = weg / Math.max(dt, .001); if (v < 2) { A.druck = (A.druck || 0) + dt; if (A.druck > .45) { A.druck = 0; schade(e, e.boss ? 3 : 4, 'punch'); o.ruck(.05); t1.set(fl.x, p.pos.y + 1.2, fl.z); o.staub(t1, .5); } return; }
      t1.set(fl.x + zu() * .3, p.pos.y + .5 + Math.random() * 1.1, fl.z + zu() * .3); const Q = { x: A.n.z, z: -A.n.x }; for (let i = 0; i < 2; i++) w.funke(t1, t2.set(A.n.x * (2 + Math.random() * 3) - Q.x * A.v.x * .35, -A.v.y * .3 + Math.random() * 2, A.n.z * (2 + Math.random() * 3) - Q.z * A.v.x * .35), .04, .38, [1, .7, .32]); o.ruck(.045);
      A.spur = (A.spur || 0) + weg; if (A.spur > 1.5) { A.spur = 0; t1.set(fl.x, p.pos.y + 1.25, fl.z); g3.haus(t1, 'faust', 1.25); o.staub(t1, .9); schade(e, e.boss ? 4 : 4, 'kick'); w.klang.kratz(); }
    }

    /* ================= Loslassen, werfen, einschlagen ================= */
    S.los = function (art, v) {
      const A = S.an; if (!A) return; S.an = null; if (A.ph === 'hin') { S.cd = .35; return; } const e = A.e; S.cd = e.boss ? W.cdBoss : W.cd; S.zaehler.los++;
      if (e.ein310 && e.ein310.mod === 'pack311') e.ein310 = null; if (e.visual && e.visual.root) e.visual.root.rotation.set(0, e.facing || 0, 0);
      if (e.film || o.film && o.film() && o.film().an) { const y = o.boden(e.pos.x, e.pos.z, e.pos.y + .6); if (e.pos.y > y + 1.5) e.pos.y = y; return; }
      const b = v || [p.vel.x * .7, Math.min(0, p.vel.y * .6) - (art === 'hand' ? 9 : 1), p.vel.z * .7], y0 = e.pos.y; if (!v && A.ph === 'wand') { b[0] = A.n.x * 2.2; b[2] = A.n.z * 2.2; } if (v && A.ph !== 'wand') e.facing = Math.atan2(-b[0], -b[2]);
      if (e.boss && !e.dead) { g3.bossWurf(e, b[0] * .75, Math.min(b[1], 6), b[2] * .75); } else g3.flieg(e, b[0], b[1], b[2], { roh: true, lang: .7, dreh: art === 'wurf' ? .8 : .5 });
      S.faellt.push({ e, y0, t: 0, art, tot: !!e.dead, v: H(b[0], b[2]) }); if (S.faellt.length > 12) S.faellt.shift(); if (art === 'hand') S.zaehler.fallen++;
    };
    S.wirf = function () {
      const A = S.an; if (!A || A.ph === 'hin') return; const e = A.e, k = K.schwer ? 1.15 : 1; w.klang.impuls();
      if (A.ph === 'wand') { const q = V(p.pos.x - A.n.x * (1 + (A.tief || 0)), p.pos.y + 1.25, p.pos.z - A.n.z * (1 + (A.tief || 0))), r = g3.haus(q, 'wucht', 1.05 * k); w.blitz(q, 2.4, .8); w.welle && w.welle(V(q.x, p.pos.y + .05, q.z), 4, .4); o.schaden(e, (e.boss ? 30 : 36) * k, 'kick'); o.staub(q, 2); o.halt(.08); o.ruck(.34); w.klang.stoss(); p.vel.set(A.n.x * 9, 3, A.n.z * 9); const durch = r && r.loch === 2 && !e.boss && p.pos.y < 4.2; if (durch) { S.zaehler.durch++; e.pos.set(q.x, e.pos.y, q.z); g3.ruf('DURCH DIE WAND!', q); } S.zaehler.wurf++; S.los('stoss', durch ? [-A.n.x * 14, 3.5, -A.n.z * 14] : [A.n.x * 4 + zu() * 3, 2, A.n.z * 4 + zu() * 3]); return; }
      /* Auf einen anderen Gegner, sonst dorthin, wohin er schaut */
      const z = w.ziele(6, 55, .80).find((q) => q !== e && w.lebt(q) && !q.ein310), von = t1.copy(e.pos), v = (e.boss ? 17 : schwer(e) ? 22 : W.wurf) * k; let b;
      if (z) { t2.set(z.pos.x - von.x, z.pos.y + .5 - von.y, z.pos.z - von.z); const l = t2.length() || 1, t = l / v; b = [t2.x / l * v, t2.y / l * v + 4.9 * t, t2.z / l * v]; } else { const q = w.ziel(40, 2).ort; t2.set(q.x - von.x, q.y - von.y, q.z - von.z).normalize(); b = [t2.x * v, t2.y * v + 2, t2.z * v]; }
      S.zaehler.wurf++; o.schaden(e, 10 * k, 'kick'); w.blitz(greife(A, griff), 1.2, .6); o.ruck(.14); p.vel.x -= b[0] * .16; p.vel.z -= b[2] * .16; K.streck = .3; S.los('wurf', b);
    };
    /* Aufsetzen mit dem Gegner in der Hand. Im Sturzflug liegt er unten. */
    S.boden = function (sturz) {
      const A = S.an; if (!A) return; if (A.ph === 'hin') { S.an = null; return; } const e = A.e, f = p.facing, k = K.schwer ? 1.4 : 1; e.pos.set(p.pos.x + Math.sin(f) * .8, p.pos.y, p.pos.z + Math.cos(f) * .8);
      if (!sturz) { S.los('ab', [Math.sin(f) * 4, 1.5, Math.cos(f) * 4]); return; }
      S.zaehler.einschlag++; o.schaden(e, (e.boss ? 46 : 62) * k, 'kick'); o.bruch(e.pos, 1.3); o.staub(e.pos, 2.4); g3.ruf('EINSCHLAG!', e.pos); S.los('einschlag', [Math.sin(f) * 5, 6.5, Math.cos(f) * 5]);
    };

    /* ================= Wer faellt, kommt unten an ================= */
    S.takt = function (dt) {
      if (S.cd > 0) S.cd -= dt; if (S.an && (!K.flug || p.dead)) S.los('frei');
      for (let i = S.faellt.length - 1; i >= 0; i--) {
        const F = S.faellt[i], e = F.e; F.t += dt; if (e.ein310 || e.film || G.indexOf(e) < 0 || F.t > 9) { S.faellt.splice(i, 1); continue; }
        const N = e.nieder; if (N && N.ph === 0 && N.auf === undefined && N.t > 4 && N.S.v && N.S.v[0].y < -2) N.t = 4;      // langer Sturz: erst unten ist Schluss
        /* Gerechnet wird der Koerper, nicht e.pos: das liegt waehrend des Falls schon am Boden. */
        const L = N && N.ph === 0 ? N.S : e.dead && e.sturz && e.sturz.p ? e.sturz : null, q = L ? L.p[0] : e.pos, y = o.boden(q.x, q.z, q.y + .4), unten = F.t > .12 && (e.boss && !e.dead ? !(e.arena310 && e.arena310.akt && e.arena310.akt.art === 'flug') : q.y - y < (L ? .62 : .35) || !!(L && L.still)); if (!unten) continue;
        S.faellt.splice(i, 1); aufschlag(e, Math.max(0, F.y0 - e.pos.y), F);
      }
    };
    function aufschlag(e, h, F) {
      if (h < 3.5 && F.art !== 'wurf') return; S.zaehler.aufprall++; S.zaehler.tiefster = Math.max(S.zaehler.tiefster, Math.round(h)); const k = klemm(h / 22, 0, 1.6), q = V(e.pos.x, e.pos.y, e.pos.z);
      o.staub(q, 1 + 1.6 * k); if (k > .25) { o.bruch(q, klemm(.4 + .7 * k, 0, 1.3)); w.welle(q, 2.4 + 2.2 * k, .45); w.klang.landung(klemm(.4 + k * .5, 0, 1)); }
      const fern = q.distanceTo(p.pos); o.ruck(klemm((.10 + .22 * k) * (1 - fern / 70), 0, .32)); if (k > .6 && fern < 40) { o.halt(.05); g3.ruf(Math.round(h) + ' METER', q); }
      g3.druck(V(q.x, q.y + .6, q.z), 2.0 + 1.6 * k, 7 + 5 * k, 4.5 + 2 * k, 10 + 18 * k, { ohne: new Set([e]) }); if (!e.dead && h > 3.5) { if (!e.boss) e.iFrames = 0; o.schaden(e, e.boss ? Math.min(85, 2.6 * h) : 4.6 * (h - 2), 'kick'); }
    }

    /* ================= Der Gepackte ================= */
    const P = { h: [0, 0, .93, 0, 0, 0], s: [0, 0, 0], kopf: [0, 0], k: [0, 0], hl: [0, 0, 0], hr: [0, 0, 0], fl: [0, 0, 0, 0], fr: [0, 0, 0, 0], b: 0 }, m3 = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
    S.fuehrt = function (e, dt) {
      const E = e.ein310, A = S.an; if (!E || E.mod !== 'pack311') return false; if (!A || A.e !== e) { e.ein310 = null; return false; } if (e.dead) return false;
      E.t += dt; e.vel.set(0, 0, 0); e.staggerT = Math.max(e.staggerT || 0, .3); e.onGround = false; if (e.warn) e.warn.visible = false; if (e.eliteZeichen) e.eliteZeichen.visible = false; const g = gross(e), v = e.visual, z = E.t, wand = A.ph === 'wand', u = A.u, s = weich(A.sturz || 0);
      greife(A, griff); e.facing = p.facing + Math.PI; const fx = Math.sin(p.facing), fz = Math.cos(p.facing), in_ = weich(E.t / .14);
      /* Ort: der Kragen sitzt an der Faust */
      t3.set(griff.x + fx * .13 * g, griff.y - 1.40 * g, griff.z + fz * .13 * g); if (wand) { const d = (A.tief || 0) + .24 * g, c = g3.wand(p.pos.x, p.pos.y + 1.1, p.pos.z, 2.4); if (c) { t3.x = c.nx ? c.x - c.nx * ((A.tief || 0) - .24 * g) : t3.x; t3.z = c.nz ? c.z - c.nz * ((A.tief || 0) - .24 * g) : t3.z; } }
      const y = o.boden(t3.x, t3.z, t3.y + .9); if (s < .5 && t3.y < y + .02) t3.y = y + .02; if (in_ < 1) e.pos.lerp(t3, Math.max(.25, in_)); else e.pos.copy(t3);
      v.root.visible = true; e.hpBar.g.visible = true; if (e.hpBar.g.position) e.hpBar.g.position.set(e.pos.x, e.pos.y + 2.25 * g, e.pos.z);
      if (!v.marionette || !v.knochen || !v.knochen.hips) { v.root.position.copy(e.pos); v.root.rotation.set(0, e.facing, 0); return true; }
      v.play('idle', { t: K.zeit, speed: 0, speed01: 0, phase: e.phase || 0 }, dt);
      const za = Math.sin(z * 11 + A.ph2), zb = Math.sin(z * 8.3 + 1.7), zap = wand ? .45 : 1, seit = klemm(-(K.roll || 0) * .5, -.4, .4);
      /* haengt: strampelt, haelt sich am Arm fest. Schnell: die Beine wehen unter KOBALT zurueck. An der Wand: Ruecken flach, Arme gespreizt. Sturz: liegt auf dem Ruecken voran. */
      const hg = { h: [-.02, .03 * za, .90, -.10, .06 * zb, seit], s: [.10, .10 * zb, .05 * za], kopf: [-.20 + .08 * zb, .16 * za], hl: [.27, .11, 1.42], hr: [.28, -.07, 1.34], fl: [.14 + .20 * za, .13, .15 + .08 * zb, .9], fr: [-.02 - .20 * za, -.13, .11 - .08 * zb, 1.0] };
      const sc = { h: [.14, 0, .90, -.42, 0, seit], s: [.28, .08 * zb, 0], kopf: [-.05, .18 * za], hl: [.30, .12, 1.40], hr: [.16 + .2 * zb, -.52, 1.36 + .12 * za], fl: [.66 + .06 * za, .15, .38 + .06 * zb, 1.2], fr: [.60 - .06 * za, -.17, .24 - .05 * zb, 1.25] };
      const wa = { h: [-.02, .02 * za * zap, .92, -.07, 0, .03 * zb], s: [-.10, .07 * zb * zap, .04 * za], kopf: [-.18 + .07 * za, .25 * zb], hl: [.24, .13, 1.40], hr: [-.02, -.62, 1.28 + .08 * za], fl: [.10 + .09 * za, .17, .16, .7], fr: [.02, -.17, .07 + .07 * zb, .8] };
      for (const n of ['h', 's', 'kopf', 'hl', 'hr', 'fl', 'fr']) P[n] = wand ? wa[n] : m3(hg[n], sc[n], u); P.b = 0;
      if (s > 0) { const st = { h: [.46, 0, 1.38, -1.42, 0, 0], s: [-.10, 0, 0], kopf: [.3, .2 * za], hl: [.50, .50, 1.35 + .1 * za], hr: [.46, -.52, 1.30 - .1 * za], fl: [.34 + .1 * za, .20, .16, .6], fr: [.20 - .1 * za, -.20, .10, .7] }; for (const n in st) P[n] = m3(P[n], st[n], s); P.b = s; }
      v.marionette(P, e.pos, e.facing, g); return true;
    };

    /* ================= KOBALTs Haltung mit jemandem in der Hand ================= */
    const zuWelt = (q, B) => { const y = p.facing, dx = q.x - p.pos.x, dz = q.z - p.pos.z; return [dx * Math.sin(y) + dz * Math.cos(y), dx * Math.cos(y) - dz * Math.sin(y), q.y - p.pos.y]; };
    S.haltung = function (B, c) {
      const A = S.an; if (!A) return; const w_ = weich(A.ein), u = A.u, s = weich(A.sturz || 0), sn = Math.sin(K.zeit * 2.1), wand = A.ph === 'wand'; let L;
      if (A.ph === 'hin') { const r = zuWelt(t1.set(A.e.pos.x, A.e.pos.y + 1.4 * gross(A.e), A.e.pos.z)), l = H(r[0], r[1], r[2] - 1.35) || 1, a = [r[0] / l * .58 + .25, r[1] / l * .5, 1.30 + (r[2] - 1.35) / l * .5]; B.hl = c(B.hl, [a[0], a[1] + .17, a[2]], w_); B.hr = c(B.hr, [a[0], a[1] - .17, a[2]], w_); B.b *= 1 - w_; return; }
      const q = zuWelt(greife(A, griff)), roll = (K.roll || 0) * (1 - s);
      const schwebt = { h: [-.03, 0, .95 + .02 * sn, .12, -.16, roll * .5], s: [.05, -.20, 0], kopf: [-.04, .12], hl: [-.04, .48, .90 + .02 * sn], hr: [q[0], q[1], q[2]], fl: [-.05, .14, .13 + .03 * sn, .95], fr: [-.28, -.14, .30 - .03 * sn, 1.15] };
      const schiebt = { h: [-.02, 0, 1.02, 1.00, 0, roll], s: [-.16, 0, 0], kopf: [-.62, 0], hl: [q[0] - .01, q[1] + .15, q[2] - .03], hr: [q[0] - .01, q[1] - .13, q[2]], fl: [-.74, .11, .60, 1.35], fr: [-.68, -.11, .48, 1.40] };
      const druecke = { h: [-.06, 0, .93, .34, 0, 0], s: [.10, -.06, 0], kopf: [-.20, 0], hl: [q[0], q[1] + .17, q[2] - .05], hr: [q[0], q[1] - .05, q[2] + .02], fl: [-.44, .15, .26 + .02 * sn, 1.15], fr: [-.66, -.13, .44, 1.3] };
      L = {}; for (const n in schwebt) L[n] = wand ? druecke[n] : m3(schwebt[n], schiebt[n], weich(u));
      if (s > 0) { const st = { h: [0, 0, 1.15, 2.45, 0, 0], s: [-.10, 0, 0], kopf: [-.5, 0], hl: [q[0], q[1] + .16, q[2] + .04], hr: [q[0], q[1] - .16, q[2] + .04], fl: [-.52, .12, 1.78, 1.3], fr: [-.40, -.12, 1.62, 1.35] }; for (const n in st) L[n] = m3(L[n], st[n], s); }
      for (const n in L) B[n] = c(B[n], L[n], w_); B.b *= 1 - w_;
    };

    /* Welche Tasten ihm jetzt gehoeren. true = erledigt */
    S.aktion = function (n, a) {
      const A = S.an; if (!A) return n === 'haken' && K.flug ? S.start() : null;
      if (A.ph === 'hin') return n === 'haken' || n === 'angriff' || n === 'griff' ? true : null;
      switch (n) {
        case 'haken': S.los('hand'); w.klang.leer(); return true;
        case 'angriff': S.wirf(); return true;
        case 'griff': if (A.ph === 'wand') { ab(A, 5); } if (p.pos.y - o.boden(p.pos.x, p.pos.z, p.pos.y) > 3.5) { K.sturz = { t: 0 }; w.klang.start(); } else { A.ph = 'hand'; S.boden(true); w.welle(V(p.pos.x, p.pos.y, p.pos.z), 5, .45); p.vel.y = 5; } return true;
        case 'ausweichen': if (A.ph === 'wand') { ab(A, 10); return true; } return null;
        case 'netz': case 'zug': w.klang.leer(); return true;
        case 'katapult': S.los('hand'); return null;
      }
      return null;
    };
    S.anzeige = () => { const A = S.an; if (A && A.ph !== 'hin') return [{ k: 'R', n: 'Loslassen', v: klemm(A.rest / (A.e.boss ? W.haltBoss : schwer(A.e) ? W.haltSchwer : W.halt), 0, 1), an: true }, { k: 'Klick', n: A.ph === 'wand' ? 'Impulsstoß' : 'Werfen', v: 1, an: true }, { k: 'G', n: 'Einschlag', v: 1, an: true }]; return K.flug ? [{ k: 'R', n: 'Packen', v: 1 - klemm(S.cd / W.cd, 0, 1), zu: S.cd > 0 }] : null; };
    S.W = W; return S;
  };
})();
