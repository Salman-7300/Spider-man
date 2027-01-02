/* ======================= Panoramalift der Base =======================
   Ein glaeserner Schacht aussen am Turm: unten ein Portal in den Farben der
   Fassade, oben eine Glaskabine auf der Terrasse. Die Kabine faehrt wirklich,
   der Held steht darin und sieht ueber die Stadt.

   Aufruf: window.CITY_LIFT({ T, ... }) - siehe base.js.
   Eigene Achsen: +z zeigt vom Haus weg zur Strasse, y = 0 ist der Gehweg. */
(function () {
  'use strict';
  const klemm = (v, a, b) => v < a ? a : v > b ? b : v, glatt = (t) => { t = klemm(t, 0, 1); return t * t * (3 - 2 * t); };
  const FARBE = [ /* wie towerStyles in city-visuals.js */
    { rahmen: 0x58808a, dunkel: 0x263e50, licht: 0x73cddc }, { rahmen: 0xcab993, dunkel: 0x554539, licht: 0xffd58f },
    { rahmen: 0xb68159, dunkel: 0x40302d, licht: 0xeeae64 }, { rahmen: 0x8c9da9, dunkel: 0x273b4d, licht: 0xaac6ff }];
  const HB = 1.15, KH = 2.62, SPALT = .56;                               // halbe Schachtbreite, Kabinenhoehe

  /* Wo passt der Schacht hin? Erst die Strassenseite mit der Terrasse, dann
     links und rechts. Frei sein muss er vom Gehweg bis zur Plattform. */
  window.CITY_LIFT_PLATZ = function (o) {
    const L = o.turm, X = L.x, Z = L.z; let best = null;
    const pruef = (rx, rz, nx, nz, strafe) => {
      const x = X + rx, z = Z + rz, r = HB + .15, y = o.boden(x, z); if (y > .9 || y < -.1) return;
      for (const c of o.kollider) if (!c.base && !(Math.abs((c.x0 + c.x1) / 2 - X) < .4 && Math.abs((c.z0 + c.z1) / 2 - Z) < .4 && c.x1 - c.x0 < L.w + 2) && c.x1 > x - r && c.x0 < x + r && c.z1 > z - r && c.z0 < z + r && (c.h || 0) > y + .5 && (c.y0 || 0) < o.oben - .7) return;
      for (const s of [1.9, 2.9]) if (!o.platzFrei(x + nx * s, z + nz * s)) return;
      if (!best || strafe < best.strafe) best = { x, z, nx, nz, y, strafe };
    };
    /* SPALT: das Dachgesims ragt 45 cm vor die Wand. */
    const zz = L.d / 2 + HB + SPALT; if (zz > 9.2 && zz < 14.4) [-5.6, -5.1, -6.2, 5.0, 4.6, -4.4].forEach((rx, i) => { if (Math.abs(rx) + HB < L.w / 2 + .4) pruef(rx, zz, 0, 1, i * .1); });
    const xx = L.w / 2 + HB + SPALT; if (xx < 12.7 && xx > 4.6) for (const s of [-1, 1]) (xx < 9.4 ? [4.1, 3.6, 4.7] : [8.4, 8.1, 8.7]).forEach((rz, i) => { if (rz - HB < L.d / 2 - .4) pruef(s * xx, rz, s, 0, 1 + i * .1); });
    return best;
  };

  window.CITY_LIFT = function (o) {
    const T = o.T, U = o.ort, H = o.oben - U.y, F_ = FARBE[o.turm.stil || 0], G = new T.Group(); G.name = 'BaseLift'; G.position.set(U.x, U.y, U.z); G.rotation.y = Math.atan2(U.nx, U.nz); G.updateMatrixWorld(true);
    const Q = { y: 0, v: 0, ziel: 0, z: 'steht', tU: 0, tO: 0, gast: false, t: 0, war: false, lauf: null, kam: 0, G, H, unten: U };
    const p = o.spieler, V = (x, y, z) => new T.Vector3(x || 0, y || 0, z || 0), welt = (x, y, z, ziel) => (ziel || V()).set(U.x + x * U.nz + z * U.nx, U.y + y, U.z - x * U.nx + z * U.nz);
    const lokal = (w) => { const dx = w.x - U.x, dz = w.z - U.z; return { x: dx * U.nz - dz * U.nx, y: w.y - U.y, z: dx * U.nx + dz * U.nz }; };

    /* ---------------- Bauen ---------------- */
    const kiste = new T.BoxGeometry(1, 1, 1).toNonIndexed(), kp = kiste.attributes.position, kn = kiste.attributes.normal, C = new T.Color();
    const stapel = () => ({ p: [], n: [], c: [] });
    const dazu = (s, b, h, t, x, y, z, f) => { C.setHex(f); for (let i = 0; i < kp.count; i++) { s.p.push(x + kp.getX(i) * b, y + kp.getY(i) * h, z + kp.getZ(i) * t); s.n.push(kn.getX(i), kn.getY(i), kn.getZ(i)); s.c.push(C.r, C.g, C.b); } };
    const geo = (s) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(s.c, 3)); return g; };
    const fest = new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x3a4148 }), hell = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const glas = new T.MeshPhongMaterial({ color: 0x9fc4d2, transparent: true, opacity: .10, shininess: 120, specular: 0xbfd6e2, side: T.DoubleSide, depthWrite: false });
    const netz = (s, m, name, wohin) => { const q = new T.Mesh(geo(s), m); q.name = name; q.castShadow = m === fest; q.receiveShadow = m === fest; if (m === glas) q.renderOrder = 4; (wohin || G).add(q); return q; };
    function baue() {
      const S = stapel(), W = stapel(), L = stapel(), r = F_.rahmen, d = F_.dunkel, l = F_.licht, oben = H + 2.92;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) dazu(S, .13, oben, .13, sx * (HB - .065), oben / 2, sz * (HB - .065), r);
      /* Ringe im Geschossmass, dazwischen schlanke Sprossen */
      const n = Math.round(H / 3.3), schritt = H / n;
      for (let i = 1; i <= n; i++) {
        const y = i * schritt; for (const s of [-1, 1]) { dazu(S, 2 * HB - .2, .10, .07, 0, y, s * (HB - .05), d); dazu(S, .07, .10, 2 * HB - .2, s * (HB - .05), y, 0, d); }
        /* Ausleger zur Fassade: dort, wo der Turm zurueckspringt, werden sie laenger */
        const weit = o.luecke(y); if (weit > .05 && i < n) for (const s of [-1, 1]) dazu(S, .09, .12, weit, s * (HB - .3), y, -HB - weit / 2 + .02, d);
      }
      for (const s of [-1, 1]) dazu(L, .030, oben - .1, .030, s * (HB - .065), oben / 2, HB + .006, l);            // Lichtlinien ueber die ganze Hoehe
      /* Glas: hinten nur bis unter die Terrasse, vorn erst ueber dem Portal */
      for (const s of [-1, 1]) dazu(W, .02, oben - .1, 2 * HB - .26, s * (HB - .06), oben / 2, 0, 0xffffff);
      dazu(W, 2 * HB - .26, H - .7, .02, 0, H / 2 - .35, -HB + .06, 0xffffff); dazu(W, 2 * HB - .26, oben - KH - .2, .02, 0, KH + .1 + (oben - KH - .2) / 2, HB - .06, 0xffffff);
      /* Kopf auf der Terrasse */
      dazu(S, 2 * HB + .34, .16, 2 * HB + .34, 0, oben + .05, 0, d); dazu(S, 2 * HB + .10, .10, 2 * HB + .10, 0, oben + .17, 0, r); dazu(L, 2 * HB + .36, .035, .03, 0, oben - .01, -HB - .165, l); dazu(L, 2 * HB + .36, .035, .03, 0, oben - .01, HB + .165, l);
      dazu(S, 2 * HB + .24, .05, .5, 0, H + .012, -HB - .16, d); dazu(L, 1.5, .012, .05, 0, H + .042, -HB - .32, l);
      /* Portal an der Strasse */
      for (const s of [-1, 1]) { dazu(S, .34, 3.25, .62, s * (HB + .12), 1.625, HB - .08, d); dazu(S, .06, 3.05, .66, s * (HB - .09), 1.55, HB - .08, r); dazu(L, .035, 2.55, .03, s * (HB - .055), 1.30, HB + .255, l); }
      dazu(S, 2 * HB + .58, .58, .66, 0, KH + .40, HB - .08, d); dazu(S, 2 * HB + 1.5, .11, 1.75, 0, 3.32, HB + .52, r); dazu(S, 2 * HB + 1.36, .06, 1.62, 0, 3.24, HB + .52, d);
      for (const s of [-1, 1]) dazu(L, .05, .02, 1.45, s * (HB + .45), 3.205, HB + .52, l); dazu(L, 2 * HB + 1.5, .035, .03, 0, 3.33, HB + 1.40, l);
      dazu(S, 2 * HB + .2, .03, 1.7, 0, .018, HB + .86, 0x2b3036); for (const s of [-1, 1]) dazu(L, .05, .012, 1.35, s * .92, .036, HB + .86, l);
      netz(S, fest, 'Lift-Stahl'); netz(W, glas, 'Lift-Glas'); netz(L, hell, 'Lift-Licht');
      const css = '#' + l.toString(16).padStart(6, '0'), cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const g = cv.getContext('2d'); g.fillStyle = '#0b1117'; g.fillRect(0, 0, 512, 112); g.fillStyle = css; g.font = '800 74px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('B A S E', 276, 82); g.beginPath(); g.moveTo(62, 78); g.lineTo(92, 30); g.lineTo(122, 78); g.fill();
      const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; const s = new T.Mesh(new T.PlaneGeometry(2.0, .4375), new T.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(0, KH + .40, HB + .255); s.name = 'Lift-Schild'; G.add(s);
      /* Kabine */
      const K = new T.Group(), a = stapel(), b = stapel(), c = stapel(), k = HB - .17; K.name = 'Lift-Kabine'; dazu(a, 2 * k, .10, 2 * k, 0, -.035, 0, 0x2a3036); dazu(a, 2 * k, .12, 2 * k, 0, KH - .10, 0, d); for (const s2 of [-1, 1]) { dazu(b, 2 * k - .3, .02, .07, 0, KH - .168, s2 * (k - .19), 0xfff3dc); dazu(b, .07, .02, 2 * k - .3, s2 * (k - .19), KH - .168, 0, 0xfff3dc); }
      for (const sx of [-1, 1]) { for (const sz of [-1, 1]) dazu(a, .05, KH - .1, .05, sx * (k - .025), KH / 2 - .05, sz * (k - .025), r); dazu(a, .035, .035, 2 * k - .1, sx * (k - .07), 1.02, 0, 0xc6ced3); dazu(c, .012, KH - .3, 2 * k - .12, sx * (k - .02), KH / 2 - .05, 0, 0xffffff); dazu(b, .02, .02, 2 * k - .1, sx * (k - .05), .025, 0, l); }
      dazu(a, .09, .34, .05, k - .09, 1.30, -k + .30, 0x14191e); dazu(b, .05, .05, .056, k - .09, 1.38, -k + .30, l); dazu(b, .05, .05, .056, k - .09, 1.26, -k + .30, 0xffb35a);
      netz(a, fest, 'Kabine', K); netz(b, hell, 'Kabine-Licht', K); netz(c, glas, 'Kabine-Glas', K);
      const se = stapel(); for (const s2 of [-1, 1]) dazu(se, .022, 1, .022, s2 * .16, .5, 0, 0x15181c); Q.seil = netz(se, fest, 'Lift-Seil'); Q.K = K; G.add(K);
      /* Schiebetueren: unten zur Strasse, oben zur Terrasse */
      Q.fl = []; for (const [seite, y] of [[1, 0], [-1, H]]) for (const s2 of [-1, 1]) {
        const m = new T.Group(), f = stapel(), v = stapel(), li = stapel(), bt = HB - .19; dazu(f, .06, KH - .22, .05, -s2 * (bt / 2 - .03), KH / 2 - .06, 0, r); dazu(f, .05, KH - .22, .05, s2 * (bt / 2 - .025), KH / 2 - .06, 0, r); dazu(f, bt, .07, .05, 0, .04, 0, r); dazu(f, bt, .07, .05, 0, KH - .20, 0, r); dazu(v, bt - .1, KH - .32, .016, 0, KH / 2 - .06, 0, 0xffffff); dazu(li, .02, .5, .056, -s2 * (bt / 2 - .10), 1.15, 0, l);
        netz(f, fest, 'Lift-Tuer', m); netz(v, glas, 'Lift-Tuerglas', m); netz(li, hell, 'Lift-Tuerlicht', m); m.position.set(s2 * (bt / 2 + .004), y, seite * (HB - .02)); m.userData = { s: s2, bt, seite }; G.add(m); Q.fl.push(m);
      }
      o.szene.add(G); stelle();
    }
    /* Hindernisse: vier Waende, die Tueroeffnungen gehen mit den Tueren auf. */
    const W_ = { bau: { name: 'BaseLift' }, keinKlettern: true };
    function wand(x0, x1, y0, y1, z0, z1, mehr) { const a = welt(x0, 0, z0), b = welt(x1, 0, z1), c = Object.assign({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y0: U.y + y0, h: U.y + y1 }, W_, mehr); o.addCollider(c); return c; }
    Q.hindernisse = function () {
      wand(-HB, HB, H - .25, H, -HB - .2, HB);                        // Boden der Glaskabine, auch wo sie ueber den Plattformrand steht
      const o_ = H + 2.95; wand(-HB - .2, -HB + .14, -.2, o_, -HB, HB + .2); wand(HB - .14, HB + .2, -.2, o_, -HB, HB + .2); wand(-HB, HB, -.2, H - .08, -HB, -HB + .12); wand(-HB, HB, KH, o_, HB - .12, HB + .12); wand(-HB - .1, HB + .1, H + KH, o_ + .2, -HB - .1, HB + .1); wand(-HB - .74, HB + .74, 3.2, 3.38, HB - .3, HB + 1.4);
      Q.tor = [wand(-HB, HB, -.2, KH, HB - .1, HB + .06), wand(-HB, HB, H, H + KH, -HB - .06, -HB + .1)]; Q.torH = Q.tor.map((c) => [c.y0, c.h]); torTakt();
    };
    function torTakt() { if (!Q.tor) return; [Q.tU, Q.tO].forEach((a, i) => { const c = Q.tor[i], offen = a > .72; c.y0 = offen ? -500 : Q.torH[i][0]; c.h = offen ? -499 : Q.torH[i][1]; }); }
    function stelle() {
      Q.K.position.y = Q.y; Q.seil.position.y = Q.y + KH - .05; Q.seil.scale.y = Math.max(.05, H + 2.85 - Q.y - KH);
      for (const m of Q.fl) { const a = m.userData.seite > 0 ? Q.tU : Q.tO; m.position.x = m.userData.s * (m.userData.bt / 2 + .004 + glatt(a) * (m.userData.bt - .16)); m.position.z = m.userData.seite * (HB - .02 - .045 * glatt(a * 3)); }
    }

    /* ---------------- Fahren ---------------- */
    const S = o.SFX, drin = (l) => Math.abs(l.x) < .86 && Math.abs(l.z) < .80 && Math.abs(l.y - Q.y) < .8;
    function los(nach) { Q.ziel = nach; Q.z = 'zu'; Q.t = 0; S.autotuer(.06); }
    Q.kandidat = function () {
      if (Q.gast) return Q.z === 'faehrt' ? { text: 'Fahrt überspringen', tun: () => { Q.rasch = true; } } : null; const l = lokal(p.pos); if (!p.onGround || Q.lauf || drin(l)) return null;
      const unten = Math.abs(l.y) < 1.2 && l.z > .8 && l.z < 4.2 && Math.abs(l.x) < 2, oben = Math.abs(l.y - H) < 1.2 && l.z < -.8 && l.z > -3.6 && Math.abs(l.x) < 2; if (!unten && !oben) return null;
      const da = Q.z === 'steht' && Math.abs(Q.y - (unten ? 0 : H)) < .01; return { text: da ? (unten ? 'Mit dem Lift in die Base' : 'Mit dem Lift zur Straße') : 'Der Lift kommt gleich', tun: () => { if (da) Q.lauf = { t: 0, von: p.pos.clone() }; } };
    };
    Q.beschaeftigt = () => Q.gast || !!Q.lauf;
    /* Statt der normalen Bewegung: true, solange der Held gefuehrt wird. */
    Q.fuehrt = function (dt) {
      if (Q.lauf) {
        const L = Q.lauf; L.t += dt; const u = klemm(L.t / .75, 0, 1), z = welt(0, Q.y, 0); p.pos.lerpVectors(L.von, z, glatt(u)); p.pos.y = U.y + Q.y; p.vel.set((z.x - L.von.x) * 1.1, 0, (z.z - L.von.z) * 1.1); if (u < .8) p.facing = Math.atan2(z.x - L.von.x, z.z - L.von.z); p.anim = u < 1 ? 'walk' : 'idle';
        if (u >= 1) { Q.lauf = null; p.vel.set(0, 0, 0); einsteigen(); }
      } else if (!Q.gast) return false;
      p.state = 'ground'; p.onGround = true; p.wall = null; p.platform = null; p.attack = null; p.jumps = 0; p.sturz = null;
      if (Q.gast) {
        fahre(dt); welt(0, Q.y, 0, p.pos); p.vel.set(0, 0, 0); p.anim = 'idle';
        /* Erst schaut er hinaus, kurz vor dem Halt dreht er sich zur Tuer. */
        const raus = Math.atan2(U.nx, U.nz), nah = Math.abs(Q.ziel - Q.y) < 5 || Q.z === 'auf', soll = nah && Q.ziel > 0 ? raus + Math.PI : raus, d = Math.atan2(Math.sin(soll - p.facing), Math.cos(soll - p.facing)); p.facing += d * (1 - Math.exp(-dt * 3.4));
      }
      return true;
    };
    function einsteigen() { Q.gast = true; Q.war = true; Q.rasch = false; los(Q.y < H / 2 ? H : 0); Q.von = Q.y; }
    let summen = 0;
    /* Die Kabine bewegt sich vor der Figur, sonst haengt sie ein Bild hinterher. */
    function fahre(dt) {
      if (Q.z !== 'faehrt') return; const rest = Q.ziel - Q.y, s = Math.sign(rest), max = Q.gast ? (Q.rasch ? 70 : 17) : 42, brems = Q.gast && !Q.rasch ? 7 : 30; Q.v = Math.min(max, Q.v + (Q.gast && !Q.rasch ? 6.5 : 32) * dt, Math.sqrt(2 * brems * Math.abs(rest)) + .15); Q.y += s * Math.min(Math.abs(rest), Q.v * dt);
      if (Q.gast && (summen -= dt) <= 0) { summen = .34; S.tone(62 + Q.v * 2.2, .42, 'sine', .035, 1.02); if (Q.v > 9) S.noise(.36, .012 * Q.v / 17, 300, { tp: 900 }); }
      if (Math.abs(Q.ziel - Q.y) < .004) { Q.y = Q.ziel; Q.v = 0; Q.z = 'auf'; Q.t = 0; const l = lokal(p.pos); if (Math.hypot(l.x, l.z) < 8 && Math.abs(l.y - Q.y) < 4) { S.tone(660, .3, 'sine', .07, 1); S.tone(880, .45, 'sine', .06, 1, { bei: .13 }); } }
    }
    Q.takt = function (dt) {
      Q.t += dt; const l = lokal(p.pos), weit = Math.hypot(l.x, l.z), rein = drin(l);
      if (!rein) Q.war = false;
      const da = Q.z === 'steht', beiU = Q.y < .01, beiO = Q.y > H - .01, vorU = weit < 4.4 && Math.abs(l.y) < 2, vorO = weit < 4.2 && Math.abs(l.y - H) < 2, w = Math.min(1, dt * 2.6);
      const sollU = (da || Q.z === 'auf') && beiU && (vorU || Q.gast || Q.lauf) ? 1 : 0, sollO = (da || Q.z === 'auf') && beiO && (vorO || Q.gast || Q.lauf) ? 1 : 0; const auU = Q.tU, auO = Q.tO;
      Q.tU = klemm(Q.tU + (sollU > Q.tU ? w : -w), 0, 1); Q.tO = klemm(Q.tO + (sollO > Q.tO ? w : -w), 0, 1); if ((auU === 0 && Q.tU > 0 || auO === 0 && Q.tO > 0) && weit < 12) S.autotuer(.05); if (Q.tor) torTakt();
      if (da) {
        if (rein && !Q.war && !Q.gast && p.onGround && !p.dead && (beiU ? Q.tU : Q.tO) > .9) { if ((Q.steht = (Q.steht || 0) + dt) > .28) einsteigen(); } else Q.steht = 0;
        /* leer hinterherfahren, damit er dort wartet, wo man ihn braucht */
        if (!Q.gast && !Q.lauf && !rein) { if (beiO && weit < 34 && l.y < 12) los(0); else if (beiU && o.oben - p.pos.y < 3 && weit < 26 && l.y > H - 4) los(H); }
      } else if (Q.z === 'zu') { if (Q.tU <= 0 && Q.tO <= 0) { Q.z = 'faehrt'; Q.t = 0; Q.v = 0; if (Q.gast) S.tone(196, .5, 'sine', .06, 1.5); } }
      else if (Q.z === 'faehrt') { if (!Q.gast) fahre(dt); }
      else if (Q.z === 'auf' && Q.t > (Q.gast ? .62 : .2)) { Q.z = 'steht'; if (Q.gast) { Q.gast = false; Q.war = true; o.blick(Q.ziel > 0 ? Math.atan2(-U.nx, -U.nz) : Math.atan2(U.nx, U.nz)); } }
      if (weit < 260) stelle();
    };

    /* ---------------- Kamera: Strasse, Mitfahrt, Terrasse ---------------- */
    const kpos = V(), kziel = V(), M = new T.Matrix4(), q1 = new T.Quaternion(), HOCH = V(0, 1, 0); let g = 0, fov = 60;
    Q.kamera = function (cam, dt) {
      const an = Q.gast && !p.dead && (Q.z === 'faehrt' || Q.z === 'zu' && Q.t > .25 || Q.z === 'auf'); g = klemm(g + (an ? dt / .30 : -dt / .45), 0, 1); if (g <= 0) return false;
      if (an) {
        const ab = Q.y, zuOben = Q.ziel > 0;
        if (ab < 8.5) { welt(4.1, 1.45, 6.6, kpos); welt(0, ab + 1.25, 0, kziel); fov = 58; }
        else if (ab > H - 5.5) { const s = o.terrasseSeite || 1; welt(2.7 * s, H + 1.75, -5.6, kpos); welt(0, Math.max(H - .3, ab) + 1.2, 0, kziel); fov = 60; }
        else { const u = klemm(ab / H, 0, 1); welt(-.72, ab + 1.80, -.74, kpos); welt(.62 + .45 * Math.sin(Q.t * .22), ab + 1.46 - .18 * u, 2.2, kziel); fov = 80; }
      }
      const e = g * g * (3 - 2 * g), hart = an && g >= 1; if (hart) cam.position.copy(kpos); else cam.position.lerp(kpos, e); M.lookAt(kpos, kziel, HOCH); q1.setFromRotationMatrix(M); if (hart) cam.quaternion.copy(q1); else cam.quaternion.slerp(q1, e); cam.fov += (fov - cam.fov) * e; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return true;
    };
    Q.nah = () => { const l = lokal(p.pos); return Math.hypot(l.x, l.z) < 2.6; };
    baue(); Q.welt = welt; Q.lokal = lokal; return Q;
  };
})();
