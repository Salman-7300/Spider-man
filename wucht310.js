/* ======================= Wucht =======================
   Kraefte trafen bisher viele Gegner, aber keiner flog: Der Wurf brach im
   ersten Bild wieder ab, sechzehn Leute standen nach einem Donnerschlag noch
   genauso da. Hier fliegt, wer getroffen wird - als Koerper mit Gewicht, vom
   ersten Moment an:

     flieg    hebt jemanden von den Fuessen. Ein Brecher fliegt halb so weit
              wie ein Mitlaeufer, ein Boss gar nicht
     Kegel    wer durch andere hindurchfliegt, reisst sie mit
     Wand     Hauswaende bekommen Risse, Scheiben platzen
     Auto     das Blech gibt nach, die Alarmanlage geht an
     Tote     auch wer schon liegt, wird von der naechsten Welle mitgerissen

   Nach dem Flug bleibt er liegen und steht aus genau dieser Lage wieder auf
   (nieder.js).
   window.CITY_WUCHT310(THREE, o) -> { flieg, stoss, druck, takt, zaehler } */
(function () {
  'use strict';
  window.CITY_WUCHT310 = function (T, o) {
    const p = o.player, G = o.enemies, H = Math.hypot, V = () => new T.Vector3(), klemm = (x, a, b) => x < a ? a : x > b ? b : x, zf = Math.random;
    const S = { zaehler: { flug: 0, wand: 0, auto: 0, kegel: 0, leiche: 0 }, serie: { n: 0, t: 0 } }, q = V(), n = V();
    /* So viel vom Stoss kommt an: 1 = Schlaeger. */
    S.leicht = function (e) { const t = e.typ || {}; return klemm(1.1 - (t.standfest || 0) * .42 - ((t.groesse || 1) - 1) * .55, .32, 1.18); };
    const frei = (e) => e && e.pos && e.visual && !e.film && !e.finish && !e.gehalten && !e.gepackt && !e.greift && !e.anWand && !e.luftFinish && !e.wandFinish && !e.training && !e.klon && !e.policeCustody && !(e.webT > 0 && e.webStufe >= 3);

    function anstoss(L, vx, vy, vz) {
      if (L.rig244) { L.rig244.ende(); L.rig244 = null; L.rapier244 = false; }
      for (const v of L.v) { v.x = v.x * .3 + vx * (.7 + .3 * zf()); v.y = Math.max(v.y, 0) * .3 + vy * (.7 + .3 * zf()); v.z = v.z * .3 + vz * (.7 + .3 * zf()); }
      L.still = false; L.ruhe = 0; L.t = Math.min(L.t, .3); L.auf = false; L.hochMax = 30;
    }
    /* Geschwindigkeit in m/s. Wahr, wenn die Koerperphysik uebernommen hat. */
    S.flieg = function (e, vx, vy, vz, x) {
      if (!frei(e)) return false; x = x || {};
      if (e.boss) { e.vel.x += vx * .16; e.vel.z += vz * .16; return true; }
      /* Ein Koloss faellt nicht vom ersten Stoss: der Druck sammelt sich, dann kippt er. */
      if (e.typ && e.typ.koloss && !e.dead && !e.nieder && !x.roh) { const v = H(vx, vz) + Math.max(0, vy) * .5; e.druck310 = (e.druck310 || 0) + v; e.vel.x += vx * .12; e.vel.z += vz * .12; if (e.druck310 < 46) { e.staggerT = Math.max(e.staggerT || 0, Math.min(.5, v * .03)); return true; } e.druck310 = 0; o.gefaellt && o.gefaellt(e); return S.flieg(e, vx * .55, Math.max(4.5, vy * .6), vz * .55, { roh: true, lang: 1.6, dreh: .3 }); }
      const f = x.roh ? 1 : S.leicht(e), s = .9 + zf() * .2; vx *= f * s; vz *= f * s; vy *= (.55 + .45 * f) * (.92 + zf() * .16);
      if (e.dead) {
        const L = e.sturz; e.vel.set(vx, vy, vz); if (L && L.v) { anstoss(L, vx, vy, vz); e.liegt = false; e.deadT = Math.max(e.deadT, 1.6); S.zaehler.leiche++; }
        return true;
      }
      if (!o.nieder || !o.nieder.start) return false;
      o.brichAb(e); e.vor = null; e.iFrames = 0; e.vel.set(vx, vy, vz); e.kegelZahl = 0; e.flugVa = null; e.attackCd = Math.max(e.attackCd || 0, .9); S.zaehler.flug++;
      /* Schon in der Luft oder am Boden: derselbe Koerper bekommt neuen Schwung */
      const N = e.nieder; if (N && N.ph < 2 && N.S.v) { anstoss(N.S, vx, vy, vz); N.frei = true; N.ph = 0; N.t = 0; N.auf = undefined; N.ruhe246 = 0; return true; }
      if (N) o.nieder.ende(e);
      if (!o.nieder.start(e, vx, vy, vz, null, { frei: true, dreh: (x.dreh === undefined ? 1 : x.dreh) * (zf() < .5 ? -1 : 1) * (2 + 4 * zf()), lang: x.lang })) { S.zaehler.flug--; return false; }
      return true;
    };
    /* Der alte Stoss der Helden (Richtung, Kraft, Steigung) in m/s uebersetzt. Kleine Schubser bleiben, wie sie waren. */
    S.stoss = function (e, x, z, kraft, steig, art) { if (kraft < 7 && steig < 6) return false; return S.flieg(e, x * (2.5 + kraft * .95), 2.2 + steig * .85, z * (2.5 + kraft * .95), art); };
    /* Eine Welle kommt nicht ueberall gleichzeitig an: wer weiter weg steht, hebt spaeter ab. Das verteilt auch die Rechenarbeit. */
    const spaeter = []; S.welle = function (e, x, z, kraft, steig, weit) {
      if (kraft < 4 && steig < 5 || !frei(e)) return false; const v = 3 + kraft * .95, w = [x * v, 2.6 + steig * .85, z * v]; if (e.dead || e.boss || !(weit > 1.4)) return S.flieg(e, ...w); spaeter.push({ e, t: weit / 34, w, x: null }); e.staggerT = Math.max(e.staggerT || 0, .4); return true; };
    /* Druckwelle: alle im Kreis, innen am haertesten. Liegende bekommen auch etwas ab. */
    S.druck = function (ort, weit, tempo, hoch, dmg, x) {
      x = x || {}; let k = 0; for (const e of G.slice()) {
        if (!e.pos || e.gehalten || e.film || x.ohne && x.ohne.has(e)) continue; const dx = e.pos.x - ort.x, dz = e.pos.z - ort.z, dy = Math.abs(e.pos.y + .8 - ort.y), d = H(dx, dz); if (d > weit || dy > (x.hoehe || 4)) continue;
        const s = 1 - .5 * d / weit, l = d || 1; if (!e.dead) { if (e.nieder) e.iFrames = 0; o.brichAb(e); if (dmg) o.schaden(e, dmg * s, x.art || 'kick'); k++; }
        if (tempo || hoch) { const w = [dx / l * tempo * s, hoch * (.55 + .45 * s), dz / l * tempo * s]; if (e.dead || e.boss || d < 1.4) S.flieg(e, ...w, x); else { e.staggerT = Math.max(e.staggerT || 0, .4); spaeter.push({ e, t: d / 34, w, x }); } } } return k; };

    function wandNormal(P, waende) {
      let b = null, bd = .75; for (const c of waende || []) {
        const y0 = c.y0 || 0; if (P.y > c.h + .3 || P.y < y0 - .3) continue; const x = klemm(P.x, c.x0, c.x1), z = klemm(P.z, c.z0, c.z1), d = H(P.x - x, P.z - z);
        if (d < bd) { bd = d; const l = P.x - c.x0, r = c.x1 - P.x, u = P.z - c.z0, w = c.z1 - P.z, m = Math.min(Math.abs(l), Math.abs(r), Math.abs(u), Math.abs(w)); b = { c, x, z, nx: m === Math.abs(l) ? -1 : m === Math.abs(r) ? 1 : 0, nz: m === Math.abs(u) ? -1 : m === Math.abs(w) ? 1 : 0 }; if (b.nx) b.nz = 0; } } return b; }
    /* Angekommen: Wand, Auto oder Mast */
    function klatsch(e, N, vorher, tempo) {
      const P = N.p[1], w = wandNormal(P, N.waende) || wandNormal(N.p[0], N.waende); if (!w) return false; const auto = w.c.auto276 || w.c.parkAuto, haus = !auto && !w.c.klein && w.c.h > 3.2;
      q.set(w.x, P.y, w.z); e.wandBis = o.zeit() + .5; const gross = klemm((tempo - 5) / 9, .15, 1.4);
      if (!e.dead) o.schaden(e, Math.min(34, 7 + (tempo - 5) * 2), 'kick');
      if (auto) { S.zaehler.auto++; o.auto(w.c, q, vorher, gross); } else { S.zaehler.wand++; if (haus) o.wand(q, gross, tempo); o.staub(q, .8 + gross * .7); }
      o.knall(q, gross, auto ? 'auto' : haus ? 'wand' : 'mast', e); return true;
    }
    function kegel(e, N, v, tempo) {
      if (e.kegelZahl >= 5) return; const h = N.p[0];
      for (const z of G) {
        if (z === e || z.dead || (z.boss || z.typ.koloss) && tempo < 6 || !frei(z) || z.nieder || z.iFrames > 0 || (z.kegelBis || 0) > o.zeit()) continue; const dx = z.pos.x - h.x, dz = z.pos.z - h.z, dy = h.y - z.pos.y; if (dy < -.2 || dy > 1.9 || dx * dx + dz * dz > 1.0) continue;
        if (z.boss || z.typ.koloss) { o.schaden(z, z.boss ? 8 + tempo * .8 : 20 + tempo * 1.6, 'kick'); z.kegelBis = o.zeit() + .5; if (z.typ.koloss) { S.flieg(z, v.x * 1.1, 2, v.z * 1.1); for (const u of N.v) { u.x *= -.3; u.z *= -.3; } n.set(z.pos.x, z.pos.y + 1.6, z.pos.z); o.knall(n, .9, 'koloss', z); } continue; }
        z.kegelBis = o.zeit() + .7; e.kegelZahl = (e.kegelZahl || 0) + 1; S.zaehler.kegel++; const l = H(v.x, v.z) || 1, seit = (dx * v.z - dz * v.x) / l > 0 ? 1 : -1; o.brichAb(z); o.schaden(z, 5 + tempo * .7, 'kick');
        S.flieg(z, v.x * .62 + v.z / l * seit * 2.2, 2.6 + tempo * .22, v.z * .62 - v.x / l * seit * 2.2, { von: 'kegel' }); for (const u of N.v) { u.x *= .84; u.z *= .84; }
        S.serie.n++; S.serie.t = 1.1; n.set(z.pos.x, z.pos.y + 1, z.pos.z); o.knall(n, .35, 'koerper', z);
      }
    }
    /* Je Bild nach den Gegnern */
    S.takt = function (dt) {
      if (!(dt > 0)) return; for (let i = spaeter.length - 1; i >= 0; i--) { const L = spaeter[i]; if ((L.t -= dt) > 0) continue; spaeter.splice(i, 1); if (G.indexOf(L.e) >= 0) S.flieg(L.e, ...L.w, L.x); }
      const A = S.serie; if (A.t > 0 && (A.t -= dt) <= 0) { if (A.n >= 3) o.serie(A.n); A.n = 0; }
      for (const e of G) {
        const N = e.nieder && e.nieder.frei && e.nieder.ph === 0 ? e.nieder.S : e.dead && e.sturz && !e.sturz.still && e.sturz.t < 2.6 ? e.sturz : null; if (!N) { if (e.flugVa) { e.flugVa = null; e.kegelZahl = 0; } continue; }
        const v = N.v[0], a = e.flugVa || (e.flugVa = V().copy(v)), t0 = H(a.x, a.z), t1 = H(v.x, v.z);
        if (t0 > 5 && t0 - t1 > Math.max(2.6, t0 * .30) && N.p[0].y - N.boden[0] > .28 && (e.wandBis || 0) < o.zeit()) klatsch(e, N, a, t0);
        else if (t1 > 5) kegel(e, N, v, t1);
        a.copy(v);
      }
    };
    return S;
  };
})();
