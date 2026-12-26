/* ======================= Helden im Kampf =======================
   Drei Dinge, die den Helden im Kampf lebendig machen:
     Reaktion  Er steckt einen Treffer dort ein, wo er ankommt: der Haken
               reisst den Kopf herum, der Tritt knickt den Bauch ein. Ein
               schwerer Schlag wirft ihn zurueck - und jeder faengt sich
               auf seine Art: SALTO mit einem Rueckwaertssalto, SEHNE rollt
               ab, KOBALT bremst mit den Duesen, ORKAN und BASALT stemmen
               sich in den Boden.
     Fluss     Ausweichen laesst sich vormerken, aus dem Ausweichen kommt
               man sofort zum Schlag, und aus dem Rueckwurf auch.
     Muster    SALTOs Schlagfolgen wechseln, mit eigenen Tritten dazwischen.
   window.CITY_HELDENKAMPF(THREE, o) -> { getroffen, schritt, pose, folge, tritt, ... } */
(function () {
  'use strict';
  window.CITY_HELDENKAMPF = function (T, o) {
    const S = {}, p = o.player, klemm = (x, a, b) => x < a ? a : x > b ? b : x, weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); };

    /* ---- Muster ----
       Ausschnitt der Bewegungsdatei als Anteil, treff = Kontakt im Ausschnitt */
    S.FENSTER = { g_tritt_rund: { von: .04, bis: .62, treff: .49 }, g_tritt_seit: { von: .05, bis: .60, treff: .50 }, g_tritt_dreh: { von: .10, bis: .60, treff: .46 }, g_tritt_vorn: { von: .06, bis: .60, treff: .49 }, fangsalto: { von: .27, bis: .49 } };
    const L = (art, ziel, arm, w) => Object.assign({ art, ziel, arm }, w), TR = { frei: true, tritt: true };
    const RUND = L('g_tritt_rund', .46, 'L', Object.assign({ reich: 1.04, name: 'Rundtritt' }, TR)), SEIT = L('g_tritt_seit', .45, 'R', Object.assign({ reich: 1.08, name: 'Seittritt' }, TR)),
      DREH = L('g_tritt_dreh', .56, 'L', Object.assign({ reich: 1.05, name: 'Drehtritt', finisher: true }, TR)), VORN = L('g_tritt_vorn', .44, 'L', Object.assign({ reich: .96, name: 'Stosstritt' }, TR));
    S.MUSTER = [null,      // null = die gewohnte Folge
      [L('punch', .31, 'R'), L('punch2', .33, 'L'), SEIT, L('hook', .36, 'L'), L('hook2', .38, 'R'), DREH],
      [L('hook', .36, 'L'), L('punch3', .38, 'R'), RUND, L('punch2', .34, 'L'), L('punch', .32, 'R'), L('kick', .54, 'R', { finisher: true })]];
    let muster = 0; S.muster = () => muster; S.setzeMuster = (n) => { muster = n; };
    const da = (k) => !k || !/^g_/.test(k.art) || o.hatClip(k.art);
    /* Schlag Nummer stufe des Haupthelden, null = gewohnte Folge */
    S.folge = function (stufe) { if (stufe === 0) { const alt = muster; muster = Math.floor(Math.random() * S.MUSTER.length); if (muster === alt) muster = (muster + 1) % S.MUSTER.length; } const M = S.MUSTER[muster], k = M && M[stufe % M.length]; return k && da(k) ? k : null; };
    /* Tritte. Hintereinander: Stosstritt, Rundtritt, Drehtritt. Nach Schlaegen
       bleibt es beim Feger (nach dem ersten) und beim Abschluss (ab dem dritten). */
    let tn = 0, tBis = 0, ab = 0;
    S.tritt = function (stufe) {
      const z = o.zeit(); let k = null; if (stufe === 0) { tn = z < tBis ? (tn + 1) % 3 : 0; tBis = z + 1.15; k = [VORN, RUND, DREH][tn]; } else if (stufe === 2) k = RUND; else if (stufe >= 3) k = ab++ % 2 ? DREH : null; return k && da(k) ? k : null;
    };

    /* ---- Getroffen ----
       von = Ort des Schlagenden, a = sein Schlag (oder nichts bei Wurf, Boss, Auto) */
    const seiteVon = { jab_r: 1, haken: 1, hieb_a: 1, dreh: 1, rund: 1, jab_l: -1, hieb_b: -1 };
    S.W = null; let schwerCd = 0; S.zaehler = { leicht: 0, schwer: 0, abgefangen: 0, puffer: 0, ausWeich: 0 };
    function lies(a, dmg) {
      const E = a && a.eigen, n = E ? E.name : a ? a.art : '', w = E ? E.wucht || 1 : a ? a.wucht || 1 : 1; let art = 'gerade', seite = 0;
      if (E) { seite = seiteVon[n] || 0; art = E.klinge ? (n === 'stich' ? 'bauch' : 'haken') : E.art === 'hook' || n === 'dreh' || n === 'rund' ? 'haken' : E.art === 'kick' || n === 'hammer' || n === 'boden' ? 'bauch' : 'gerade'; }
      else if (a) art = /hook/.test(n) ? 'haken' : /kick|knie|luft/.test(n) || a.type === 'kick' ? 'bauch' : /upper/.test(n) ? 'hoch' : 'gerade'; else art = dmg > 14 || Math.random() < .5 ? 'bauch' : 'haken';
      return { art, seite, schwer: !!(E && E.schwer) || w >= 1.45 || dmg >= 15, k: klemm(.55 + dmg / 34 + (w - 1) * .3, .6, 1.12) };
    }
    /* Wie weit und wie lange es den Helden zurueckwirft */
    const FANG = { haupt: { art: 'salto', v: 6.4, hoch: 7.4, dauer: 1.0 }, sehne: { art: 'rolle', v: 6.8, hoch: 0, dauer: .62 }, kobalt: { art: 'duese', v: 9.0, hoch: 0, dauer: .72 }, orkan: { art: 'stemm', v: 8.2, hoch: 0, dauer: .68 }, basalt: { art: 'fels', v: 3.6, hoch: 0, dauer: .46 } };
    S.FANG = FANG;
    S.getroffen = function (dmg, von, a) {
      if (!von || !p.onGround) return false; const R = lies(a, dmg), x = p.pos.x - von.x, z = p.pos.z - von.z, d = Math.hypot(x, z) || 1, dx = x / d, dz = z / d;
      p.hitT = .32; o.einschlag(R.art, dx, dz, R.k, R.seite);
      if (!R.schwer || schwerCd > 0 || S.W || p.hp <= 0 || !o.frei()) { S.zaehler.leicht++; p.vel.x += dx * (3 + 2.4 * R.k); p.vel.z += dz * (3 + 2.4 * R.k); return true; }
      const F = FANG[o.wer()] || FANG.haupt; S.zaehler.schwer++; schwerCd = 2.4;
      S.W = { t: 0, F, dx, dz, v: F.v * klemm(.7 + dmg / 34, .8, 1.25), seite: Math.random() < .5 ? -1 : 1, spur: 0, lag: false, blick: Math.atan2(-dx, -dz), frei: F.art === 'salto' ? .30 : .20 };
      p.hitT = F.dauer; p.iFrames = Math.max(p.iFrames || 0, F.dauer * .8); p.vel.x = dx * S.W.v; p.vel.z = dz * S.W.v; p.facing = S.W.blick;
      if (F.hoch) { p.ein = null; p.vel.y = F.hoch; p.onGround = false; p.state = 'air'; o.dreh('fangsalto', .54, .07); } else if (F.art === 'rolle') { p.ein = null; o.dreh('rolle_h', .56); }
      o.stoss(F.art, p.pos); return true;
    };
    /* Aus dem Rueckwurf heraus: Ausweichen und Schlagen gehen frueher als das Ende */
    S.abfangen = function () { const W = S.W; if (!W) return true; if (W.t < W.frei || W.F.art === 'salto' && !p.onGround) return false; S.zaehler.abgefangen++; ende(); return true; };
    function ende() { S.W = null; p.hitT = 0; }
    S.fliegt = () => !!S.W;
    /* Vor der Bewegung in jedem Bild. true: das Tempo steht schon */
    S.schritt = function (dt) {
      if (schwerCd > 0) schwerCd -= dt;
      if (p.ausweichPuffer) { const b = p.ausweichPuffer; b.t -= dt; if (b.t <= 0 || p.dead) p.ausweichPuffer = null; else if (!(p.dodgeT > 0) && (!S.W || S.W.t >= S.W.frei && (p.onGround || S.W.F.art !== 'salto'))) { p.ausweichPuffer = null; S.zaehler.puffer++; o.ausweichen(); } }
      const W = S.W; if (!W) return false; W.t += dt; const F = W.F;
      if (p.dead || W.t > F.dauer + .25 || !o.frei() || W.t > .1 && p.dodgeT > 0 || W.t > .1 && p.attack) { ende(); return false; }
      const quer = p.vel.x * W.dx + p.vel.z * W.dz; if (W.t <= dt * 1.5) W.v = klemm(Math.max(W.v, quer * .8), 0, 13);
      if (F.art === 'salto') { if (!p.onGround) { W.luft = true; p.vel.x = W.dx * W.v * .8; p.vel.z = W.dz * W.v * .8; return true; } if (W.luft && !W.lag) { W.lag = true; W.ab = W.t; p.landT = 0; p.dreiPunktT = .54; p.dreiPunktSeite = W.seite > 0 ? 'R' : 'L'; o.staub(p.pos, .9); o.landung(); } }
      const seit = W.ab !== undefined ? W.t - W.ab : W.t, lang = W.ab !== undefined ? .36 : F.dauer, u = klemm(seit / lang, 0, 1), v = W.v * (W.ab !== undefined ? .75 : 1) * Math.pow(1 - u, 1.6);
      p.vel.x = W.dx * v; p.vel.z = W.dz * v; p.facing = W.blick; p.hitT = W.lag ? 0 : Math.max(p.hitT, .05);
      if ((W.spur -= dt) < 0 && v > 1.2) { W.spur = .045; o.spur(F.art, p.pos, W.dx, W.dz, v); }
      if (u >= 1) { ende(); return false; }
      return true;
    };
    /* Haltung ueber der Bewegung, gerufen am Ende der Figur */
    S.pose = function (v, dt) {
      const W = S.W; if (!W || !v.bremsStand) { return; } const F = W.F;
      if (F.art === 'salto' || F.art === 'rolle') return;
      const u = klemm(W.t / F.dauer, 0, 1), k = F.art === 'fels' ? .8 : 1.15; v.bremsStand(p.pos, v.root.rotation.y, .06 + u * .94, k, W.seite); void dt;
    };

    /* ---- Angeschlagen ----
       Unter einem Viertel Leben haelt er sich die Seite, solange gekaempft wird */
    let wund = 0; S.wund = () => wund;
    S.wundPose = function (v, dt, ruhig) {
      const z = ruhig && p.hp > 0 && p.hp < o.maxHp() * .25 && !S.W && o.hatClip('g_wund') ? 1 : 0; wund += (z - wund) * (1 - Math.exp(-dt * (z ? 5 : 11))); if (wund < .02) return; S.uhr = (S.uhr || 0) + dt; v.clipHaltung('g_wund', S.uhr % v.clipDauer('g_wund'), wund * .8);
    };
    return S;
  };
})();
