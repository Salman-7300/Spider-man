/* ======================= Gangart: jeder geht, schaut und steht anders =======================
   Alle Passanten spielten dieselbe Gehbewegung, mit starrem Kopf und beiden
   Armen in der Luft. Das liest das Auge sofort als Spielfigur. Hier kommt auf
   die laufende Bewegung obendrauf, was Menschen unterscheidet:

   - Haltung    wer es eilig hat, lehnt sich vor; Aeltere gehen gebeugt;
                Touristen aufrecht, der Schuechterne schaut auf den Boden
   - Blick      Kopf und Hals folgen dem Helden, dem Begleiter, dem Verkehr an
                der Ampel, Entgegenkommenden, Schaufenstern, Hochhaeusern
   - Arme       Hand in der Hosentasche, Daumen am Taschengurt, verschraenkt
                beim Warten, Hand in die Huefte, Gesten beim Reden
   - Zu zweit   laeuft man nebeneinander, schaut sich an und erzaehlt
   - Andrang    wer weit weg und verdeckt ist, kommt ausser Sicht in der Naehe
                des Helden wieder auf die Strasse. Es werden nicht mehr Leute.

   Alles wird vor dem naechsten Bild zurueckgenommen, die Grundbewegung bleibt
   unberuehrt. window.CITY_GANGART(THREE, o) -> { zurueck, nach, paar, takt } */
(function () {
  'use strict';
  window.CITY_GANGART = function (T, o) {
    const G = { zaehler: { heldBlick: 0, umgesetzt: 0, gesten: 0 }, nah: 0, soll: 0 }, P = o.spieler, klemm = (x, a, b) => x < a ? a : x > b ? b : x, wickel = (a) => Math.atan2(Math.sin(a), Math.cos(a)), gl = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const hash = (n, k) => { const x = Math.sin(n * 91.7 + k * 263.1 + 5.7) * 43758.5453; return x - Math.floor(x); };
    let keim = 0x3ad71b; const zf = () => { keim ^= keim << 13; keim ^= keim >>> 17; keim ^= keim << 5; return (keim >>> 0) / 4294967296; };
    const _q = new T.Quaternion(), _p = new T.Quaternion(), _d = new T.Quaternion(), _e = new T.Euler(0, 0, 0, 'YXZ'), _v = new T.Vector3(), _h = new T.Vector3(), _w = new T.Vector3(), HOCH = new T.Vector3(0, 1, 0), _f1 = new T.Vector3(), _f2 = new T.Vector3();

    /* ---- Wer ist das? ---- einmal je Passant, aus seiner Nummer */
    function wer(c) {
      if (c.ga) return c.ga; const n = c.ziviNr || 0, u = (k) => hash(n, k), alt = !!(c.visual.passant && c.visual.passant.alt), w = c.wesen || '';
      const g = { u, w: !!w, lehn: (u(1) - .45) * .07, seit: (u(2) - .5) * .05, dreh: (u(3) - .5) * .10, kopf: (u(4) - .5) * .12, arm: null, neugier: .35 + .65 * u(5), blick: null, bT: u(6) * 3, y: 0, x: 0, armW: 0, wechsel: 0, seite: u(7) < .5 ? 'left' : 'right' };
      if (w === 'eilig') { g.lehn += .085; g.kopf -= .05; } else if (w === 'scheu') { g.lehn += .05; g.kopf += .16; g.neugier *= .5; } else if (w === 'tourist') { g.lehn -= .035; g.kopf -= .10; g.neugier = 1; } else if (w === 'bummler') g.lehn -= .02;
      if (alt) { g.lehn += .15; g.kopf -= .06; }
      const r = u(8); g.arm = r < .24 ? 'tasche' : r < .34 ? 'taschen' : r < .50 ? 'gurt' : null; g.steh = ['verschraenkt', 'huefte', 'taschen', 'tasche', 'gurt', null][Math.floor(u(9) * 6)];
      /* im Kleid gibt es keine Hosentaschen */
      if (c.visual.passant && c.visual.passant.rock >= 0) { if (/tasche/.test(g.arm || '')) g.arm = null; if (/tasche/.test(g.steh || '')) g.steh = 'verschraenkt'; }
      return c.ga = g;
    }

    /* ---- Drehen in Weltachsen und wieder zuruecknehmen ---- */
    const gleich = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) + Math.abs(a.w - b.w) < 1e-6;
    G.zurueck = function (v) { const Z = v.gaZusatz; if (!Z) return; for (let i = Z.length - 1; i >= 0; i--) { const [b, a, n] = Z[i]; if (gleich(b.quaternion, n)) b.quaternion.copy(a); } v.gaZusatz = null; };
    const elternWelt = (b) => { _p.set(0, 0, 0, 1); for (let k = b.parent; k; k = k.parent) if (k.quaternion) _p.premultiply(k.quaternion); return _p; };
    function drehe(v, b, dq) {
      if (!b) return; const Z = v.gaZusatz || (v.gaZusatz = []); let e = Z.find((q) => q[0] === b); if (!e) { e = [b, b.quaternion.clone(), new T.Quaternion()]; Z.push(e); }
      elternWelt(b); _q.copy(_p).invert().multiply(dq).multiply(_p); b.quaternion.premultiply(_q); e[2].copy(b.quaternion);
    }
    /* Neigung vor (x), Drehung (y), Seite (z) im Koerper der Figur */
    const _qe = new T.Quaternion(); function weltDreh(blick, x, y, z) { _d.setFromAxisAngle(HOCH, blick); _q.copy(_d).invert(); _e.set(x, y, z); return _d.multiply(_qe.setFromEuler(_e)).multiply(_q); }

    /* ---- Wohin schaut er? ---- */
    function ziel(c, g, dt, tempo) {
      g.bT -= dt; const hx = P.pos.x - c.pos.x, hz = P.pos.z - c.pos.z, hd = Math.hypot(hx, hz), hy = P.pos.y - c.pos.y, luft = hy > 3;
      if (g.blick === 'held' && (hd > (luft ? 60 : 19) || Math.abs(wickel(Math.atan2(hx, hz) - c.facing)) > 1.9)) g.bT = 0;
      if (g.bT > 0) return; const vorher = g.blick; g.blick = null; g.bT = .8 + 2.2 * zf();
      const q = c.sozialPartner; if (q) { g.blick = zf() < .82 ? q : null; g.bT = 1.4 + 2.6 * zf(); return; }
      if (vorher !== 'held' && !o.innen() && hd < (luft ? 46 : 15) && Math.abs(wickel(Math.atan2(hx, hz) - c.facing)) < 1.75 && zf() < g.neugier * (luft ? 1 : .8)) { g.blick = 'held'; g.bT = 1.6 + 2.8 * zf(); G.zaehler.heldBlick++; return; }
      const b = c.begleiter; if (b && b.state === 'walk' && Math.hypot(b.pos.x - c.pos.x, b.pos.z - c.pos.z) < 2.4 && zf() < .62) { g.blick = b; g.bT = 1.1 + 1.9 * zf(); return; }
      if (c.gehZustand === 'warten') { g.blick = [zf() < .5 ? 1.05 : -1.05, .04]; g.bT = .9 + 1.1 * zf(); return; }       // links, rechts, dann erst gehen
      if (c.gehZustand === 'queren') { g.blick = [zf() < .5 ? .8 : -.8, .02]; g.bT = .7 + .6 * zf(); return; }
      if (zf() < .34) { let n = null, nd = 5.5; for (const a of o.nachbarn(c)) { if (a === c) continue; const dx = a.pos.x - c.pos.x, dz = a.pos.z - c.pos.z, d = Math.hypot(dx, dz); if (d < nd && d > .8 && Math.abs(wickel(Math.atan2(dx, dz) - c.facing)) < 1.2) { nd = d; n = a; } } if (n) { g.blick = n; g.bT = .7 + .8 * zf(); return; } }
      const r = zf(); if (c.wesen === 'tourist' && r < .6) { g.blick = [(zf() - .5) * 1.6, -.28]; g.bT = 1.6 + 2 * zf(); } else if (r < .30) g.blick = [(zf() < .5 ? 1 : -1) * (.5 + .6 * zf()), .03]; else if (r < .42) { g.blick = [0, .32]; g.bT = 1 + 1.4 * zf(); }
    }
    function schaue(c, v, g, dt, fern, belegt) {
      let y = 0, x = 0; const z = g.blick;
      if (z && !belegt) {
        if (Array.isArray(z)) { y = z[0]; x = z[1]; }
        else { const p = z === 'held' ? P.pos : z.pos, dx = p.x - c.pos.x, dz = p.z - c.pos.z, d = Math.max(.6, Math.hypot(dx, dz)), w = wickel(Math.atan2(dx, dz) - c.facing); if (Math.abs(w) < 2) { y = klemm(w, -1.25, 1.25); x = klemm(-Math.atan2(p.y - c.pos.y + (z === 'held' ? .1 : 0), d), -.85, .4); } }
      }
      const k = 1 - Math.exp(-dt * (z === 'held' ? 7 : 5)); g.y += (y - g.y) * k; g.x += (x - g.x) * k; if (fern || Math.abs(g.y) + Math.abs(g.x) < .01) return;
      const K = v.knochen, r = c.visual.root.rotation.y; if (Math.abs(g.y) > .7) drehe(v, K.spine2 || K.spine1, weltDreh(r, 0, g.y * .20, 0));
      drehe(v, K.neck, weltDreh(r, g.x * .38, g.y * .36, 0)); drehe(v, K.head, weltDreh(r, g.x * .55, g.y * .46, -g.y * .06));
    }

    /* ---- Haende ---- */
    const _hand = (c, s, vor, seit, hoch) => { const f = c.facing, sn = Math.sin(f), cs = Math.cos(f), q = c.visual.root.scale.y || 1; return _w.set(c.pos.x + (sn * vor + cs * seit * s) * q, c.pos.y + hoch * q, c.pos.z + (cs * vor - sn * seit * s) * q); };
    const voll = (c, seite) => { const v = c.visual; if (v.traegt) for (const b of v.traegt) if (b.visible && !b.userData.steht && (/left/i.test(b.parent.name) ? 'left' : 'right') === seite) return true; return !!(c.ding && (c.ding.seite === 'L' ? 'left' : 'right') === seite) || c.hund && seite === 'left'; };
    /* Form der Hand: [Form, Finger, Handflaeche], in [vorn, links, hoch] der Figur; fuer links gespiegelt */
    const FORM = { tasche: ['faust', [.10, -.22, -1], [-.1, -1, .1]], gurt: ['faust', [.15, .75, .65], [-1, .1, 0]], arme: ['halten', [.10, 1, .02], [-1, 0, 0]], huefte: ['halten', [.55, .35, -.55], [.1, 1, .2]], geste: ['offen', [1, .18, .16], [0, .35, 1]] };
    function haende(c, v, g, dt, tempo, zu) {
      const art = tempo > .1 ? g.arm : g.steh, geste = g.rede > 0; let soll = art && !zu ? 1 : 0; if (art !== g.artAlt) { soll = 0; if (g.armW < .03) g.artAlt = art; }
      g.armW += (soll - g.armW) * (1 - Math.exp(-dt * 4.2)); if (g.armW < .02 && !geste && !(g.gW > .02)) return; const a = g.artAlt, w = gl(0, 1, g.armW); if (!c.hH) { const q = v.root.scale.y || 1, s = v.knochen.leftarm; c.hH = (v.knochen.hips.getWorldPosition(_v).y - c.pos.y) / q; c.sH = s ? (s.getWorldPosition(_v).y - c.pos.y) / q : c.hH + .45; }
      const H = c.hH, B = c.sH - c.hH, wipp = Math.sin(c.phase || 0) * .010 * Math.min(1, tempo);
      /* s = 1 links, -1 rechts */
      const hin = (s, vor, seit, hoch, form, k) => { const n = s > 0 ? 'left' : 'right', S = g.frei || (g.frei = { left: 0, right: 0 }); S[n] = klemm(S[n] + (voll(c, n) ? -dt : dt) * 4, 0, 1); const m = w * (k || 1) * gl(0, 1, S[n]); if (m < .02) return; v.greif(n, _hand(c, s, vor, seit, hoch), m); if (form && v.handForm && m > .35) { const F = FORM[form], f = c.facing, sn = Math.sin(f), cs = Math.cos(f), welt = (q, z) => z.set(sn * q[0] - cs * q[1] * s, q[2], cs * q[0] + sn * q[1] * s); v.handForm(s > 0 ? 'L' : 'R', F[0], welt(F[1], _f1), welt(F[2], _f2), m); } };
      const eine = g.seite === 'left' ? 1 : -1;
      if (a === 'tasche') hin(eine, .018 + wipp, .168, H - .045, 'tasche');
      else if (a === 'taschen') { hin(1, .018 + wipp, .168, H - .045, 'tasche'); hin(-1, .018 - wipp, .168, H - .045, 'tasche'); }
      else if (a === 'gurt') hin(eine, .135, .10, H + B * .70 + wipp, 'gurt');
      else if (a === 'verschraenkt') { if (!voll(c, 'left') && !voll(c, 'right') || g.vS) { g.vS = !voll(c, 'left') && !voll(c, 'right'); hin(1, .205, -.055, H + B * .52, 'arme'); hin(-1, .165, -.075, H + B * .44, 'arme'); } }
      else if (a === 'huefte') hin(eine, -.005, .170, H + .085, 'huefte');
      /* Beim Reden geht die freie Hand mit */
      const s = voll(c,eine>0?'right':'left') ? eine : -eine;
      const n = s > 0 ? 'left' : 'right'; g.gW = klemm((g.gW || 0) + (geste && !zu && !voll(c, n) ? dt : -dt) * 2.6, 0, 1); const e = gl(0, 1, g.gW); if (e < .02) return;
      const t = o.zeit() * 5.2 + g.u(3) * 9, f = c.facing, sn = Math.sin(f), cs = Math.cos(f), welt = (q, z) => z.set(sn * q[0] - cs * q[1] * s, q[2], cs * q[0] + sn * q[1] * s), F = FORM.geste;
      v.greif(n, _hand(c, s, .26 + .045 * Math.sin(t), .16 + .06 * Math.sin(t * .63), H + B * (.34 + .13 * Math.sin(t * .81))), .94 * e); if (v.handForm && e > .4) v.handForm(s > 0 ? 'L' : 'R', F[0], welt(F[1], _f1), welt(F[2], _f2), e);
    }

    /* ---- Am Ende des Figurenschritts ---- */
    G.nach = function (c, dt, fern, tempo, ruhig) {
      const v = c.visual; if (!v || v.procedural || !v.knochen || fern > 34 || c.state === 'hurt') return; let g = wer(c); const K = v.knochen; if (c.wesen && !g.w) { c.ga = null; g = wer(c); }
      const posiert = !!(c.vorhaben && c.vorhaben.an), handy = !!(c.handy && c.handy.visible), schirm = !!(c.schirm && c.schirm.visible), rennt = tempo > 2.7 || c.state === 'flee';
      ziel(c, g, dt, tempo); const r = v.root.rotation.y;
      if (!posiert && !ruhig && !rennt) { const m = Math.min(1, tempo / 1.2), s = Math.sin((c.phase || 0) * .5) * .018 * m; drehe(v, K.spine1 || K.spine, weltDreh(r, g.lehn * (.55 + .45 * m), g.dreh * .5 + s, g.seit)); if (Math.abs(g.kopf) > .01 && !handy) drehe(v, K.head, weltDreh(r, g.kopf - g.lehn * .7, 0, -g.seit * .8)); }
      if (tempo < .1 && !posiert && !ruhig && fern < 40 && v.stehRuhe) { g.stW = Math.min(1, (g.stW || 0) + dt * 2.6); const e = gl(0, 1, g.stW); v.stehRuhe(e * .94);
        /* Gewicht auf einem Bein, das andere locker; alle paar Sekunden wechselt es */
        const n = g.u(10) * 9 + o.zeit() / (7 + 8 * g.u(11)), m = n % 2, b = m < 1 ? gl(0, .14, m) : 1 - gl(1, 1.14, m), sp = .10 + .06 * g.u(12);
        for (const [s, f] of [['left', b], ['right', 1 - b]]) { const q = s === 'left' ? 1 : -1, x = f * sp * e; if (K[s + 'upleg']) { drehe(v, K[s + 'upleg'], weltDreh(r, -x * 1.15, q * .10 * e, q * (.025 + .05 * f) * e)); drehe(v, K[s + 'leg'], weltDreh(r, x * 2.1, 0, 0)); drehe(v, K[s + 'foot'], weltDreh(r, -x * .95, q * .10 * e, -q * (.025 + .05 * f) * e)); } }
        drehe(v, K.spine1 || K.spine, weltDreh(r, 0, 0, (b - .5) * .05 * e)); } else g.stW = Math.max(0, (g.stW || 0) - dt * 5);
      if (fern < 28) schaue(c, v, g, dt, false, posiert && c.vorhaben.art !== 'fan' || handy && g.blick !== 'held' || c.gafft && c.filmt);
      // Dieselbe Rollenverteilung wie bei der Sprache. Die Zuhörerin
      // nickt gegen Ende der Phrase. Keine zweite Animation über Handy,
      // Sitzpose oder einer belegten Hand.
      const dialog=fern<17 && !c.gafft && !posiert && !ruhig && !rennt && !handy && !schirm &&
        c.gehZustand==='sozial' && c.sozialPartner && c.ruhePose!=='winken';
      if(dialog){
        const spricht=c.ruhePose==='froh', t=c.sozialT||0;
        const u=(t+.18*(c.saPlatz||0))%2.24, los=gl(.07,.32,u)*(1-gl(1.48,1.96,u));
        g.rede=spricht && los>.2 ? .18 : 0;
        const nah=c.sozialPartner;
        const weite=Math.max(.65,c.pos.distanceTo(nah.pos));
        const zielHoehe=(nah.visual?.root?.scale?.y||1)-(v.root.scale.y||1);
        const neig=.085+klemm(-Math.atan2(nah.pos.y-c.pos.y+zielHoehe*1.52,weite),-.12,.15);
        const nick=spricht?.041*Math.sin(6.7*u):.133*Math.sin(11.9*(u-.82))*gl(.82,1.,u)*(1-gl(1.24,1.57,u));
        if(K.head)drehe(v,K.head,weltDreh(r,neig+nick*los,0,(spricht?.032:-.054)*los));
        if(K.spine2)drehe(v,K.spine2,weltDreh(r,(spricht?.052:-.019)*los,.047*los*Math.sin(4*u),0));
      }
      const zu = fern > 17 || posiert || ruhig || rennt || handy || schirm || c.isst > 0 || c.jogger || c.geisel; if (v.greif && (!zu || g.armW > .02 || g.gW > .02)) haende(c, v, g, dt, tempo, zu);
      if (g.rede > 0) g.rede -= dt;
    };

    /* ---- Zu zweit ---- Der mit der groesseren Nummer haelt sich neben dem anderen. */
    const frei = (c) => c && c.state === 'walk' && !c.vorhaben && !c.saAnker && !c.geisel && !c.sozialPartner && c.bahnsteig === undefined && !(c.autoWeg > 0) && !c.gafft;
    G.paar = function (c, dt) {
      const b = c.begleiter; if (!b || b.begleiter !== c || !frei(c)) return null; const dx = b.pos.x - c.pos.x, dz = b.pos.z - c.pos.z, d = Math.hypot(dx, dz);
      /* Der andere kauft sich etwas oder macht ein Foto: dann wartet man auf ihn. */
      if (!frei(b)) { const g = wer(c); if (d < 6 && b.state === 'walk' && !c.strasse && c.gehZustand !== 'queren' && (g.wartet = (g.wartet || 0) + dt) < 24) { if (d > 2.6 && !b.ausser) return { x: dx / d, z: dz / d, v: 1 }; g.blick = b; g.bT = .5; return { x: 0, z: 0, v: 0 }; } return null; }
      wer(c).wartet = 0; if ((c.ziviNr || 0) < (b.ziviNr || 0)) return null; if (d > 7 || Math.abs(b.pos.y - c.pos.y) > 1) { if (d > 14 && b.pos.y > -.5) holeNach(c, b); return null; }
      const f = b.facing, s = Math.sin(f), k = Math.cos(f), g = wer(c); g.sT = (g.sT || 0) - dt; const ort = (q) => [b.pos.x + k * .68 * q, b.pos.z - s * .68 * q], gut = (q) => { const [x, z] = ort(q); return o.platz(x, z, .34) && (b.gehZustand === 'queren' || !o.asphalt(x, z)); };
      if (g.sT <= 0) { const jetzt = (-dx * k + dz * s) > 0 ? 1 : -1; g.neben = gut(jetzt) ? jetzt : gut(-jetzt) ? -jetzt : 0; g.sT = .5; }
      let x, z; if (g.neben) [x, z] = ort(g.neben); else { x = b.pos.x - s * .95; z = b.pos.z - k * .95; }
      const vor = b.gehV || 0; if (vor > .2) { x += s * .30; z += k * .30; } const ex = x - c.pos.x, ez = z - c.pos.z, e = Math.hypot(ex, ez);
      if (b.gehZustand === 'queren' || b.gehZustand === 'warten') c.gehZustand = b.gehZustand; c.route = b.route; c.routeI = b.routeI; c.knoten = b.knoten;
      /* Einer erzaehlt, der andere schaut hin; dann wechseln sie. */
      if ((g.redeT = (g.redeT === undefined ? 1 + 3 * zf() : g.redeT) - dt) <= 0) { g.redeT = 2.4 + 3.6 * zf(); const r = zf() < .5 ? c : b, a = wer(r), q = wer(r === c ? b : c); a.rede = 1.3 + 1.5 * zf(); q.blick = r; q.bT = a.rede + .4; if (zf() < .6) { a.blick = r === c ? b : c; a.bT = a.rede; } G.zaehler.gesten++; }
      if (vor < .2 && e < .16) return { x: 0, z: 0, v: 0 }; return { x: ex / (e || 1), z: ez / (e || 1), v: vor < .2 ? Math.min(1.5, e * 2) : klemm(vor + (e - .30) * 1.5, .25, vor + 1.6) };
    };

    /* Haben sie sich verloren, steht der eine ausser Sicht wieder neben dem anderen. */
    const holeNach = (c, b) => { if (o.sichtbar(c.pos.x, c.pos.z, 170) || o.sichtbar(b.pos.x, b.pos.z, 170)) return; const s = Math.sin(b.facing), k = Math.cos(b.facing); for (const q of [1, -1]) { const x = b.pos.x + k * .7 * q, z = b.pos.z - s * .7 * q; if (o.platz(x, z, .34) && !o.asphalt(x, z)) { o.neben(c, b, x, z); return; } } };

    /* ---- Andrang rund um den Helden ---- */
    /* Sieht man diese Stelle? Hinter der Kamera genuegen 16 m, sonst muss ein Haus davor stehen. */
    const sicht = (x, z) => { const k = o.kamera(); _v.set(x - k.position.x, 1 - k.position.y, z - k.position.z); const d = _v.length(); if (d < 16) return true; k.getWorldDirection(_h); if (_v.dot(_h) / d < .22) return false; return !o.verdeckt(x, 1.1, z, 1.3); };
    let uhr = 1;
    G.takt = function (dt) {
      if ((uhr -= dt) > 0) return; uhr = .3; const p = P.pos; if (p.y < -3 || o.innen()) return; let nah = 0; const fern = [];
      for (const c of o.leute) { if (c.bahnsteig !== undefined || c.metro || c.ausser) continue; const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (d < 78) nah++; else if (d > 118 && frei(c) && !(c.begleiter && c.begleiter.begleiter === c) && !c.eventId && !c.hund && !c.fest && !c.gefallenWar && !o.sichtbar(c.pos.x, c.pos.z, 230)) fern.push([d, c]); }
      const t = o.tag(), nacht = t < .22 || t > .92 ? .55 : t < .28 || t > .84 ? .78 : 1; G.nah = nah; G.soll = Math.round(o.dichte(p.x, p.z) * nacht * (o.regen() > .3 ? .7 : 1)); let fehlt = Math.min(2, G.soll - nah); if (fehlt <= 0 || !fern.length) return; fern.sort((a, b) => b[0] - a[0]);
      if (fern.length > 3 && zf() < .5 && runde(p, fern, nacht)) return;
      while (fehlt-- > 0 && fern.length) { const n = platz(p); if (n < 0) return; const c = fern.shift()[1]; o.setze(c, n, gegenueber(p, n)); G.zaehler.umgesetzt++;
        /* Jeder Dritte kommt zu zweit */
        const b = zf() < .36 && fern.length && fern[0][1]; if (b && !c.begleiter) { fern.shift(); c.begleiter = b; b.begleiter = c; const s = Math.sin(c.facing), k = Math.cos(c.facing); o.neben(b, c, c.pos.x + k * .7, c.pos.z - s * .7); G.zaehler.umgesetzt++; G.zaehler.paare = (G.zaehler.paare || 0) + 1; } }
    };
    /* Ziel jenseits des Helden: so laeuft er an ihm vorbei statt um die naechste Ecke weg */
    function gegenueber(p, i) {
      const K = o.knoten(), a = K[i], w = Math.atan2(p.x - a.x, p.z - a.z); let b = -1, g = 1e9;
      for (let v = 0; v < 60; v++) { const j = Math.floor(zf() * K.length), n = K[j]; if (n.tot || n.art === 'ubahn' || n.insel !== o.insel() || j === i) continue; const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz); if (d < 12 || d > 85) continue; const q = Math.abs(wickel(Math.atan2(dx, dz) - w)) + Math.abs(d - 45) * .02 + (Math.min(Math.abs(dx), Math.abs(dz)) > 16 ? .8 : 0); if (q < g) { g = q; b = j; } }
      return b;
    }
    /* ---- Leben auf den Plaetzen ---- Die Wege fuehren aussen herum, die grossen
       Plaetze blieben leer. Hier stehen jetzt kleine Runden, die sich
       unterhalten, Leute, die sich fotografieren, und welche mit Kaffee. */
    const ARTEN = { runde: 1, bild: 1, solo: 1 };
    function runde(p, fern, nacht) {
      let da = 0; for (const c of o.leute) if (c.vorhaben && ARTEN[c.vorhaben.art] && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 72) da++; if (da >= 22 * nacht * o.bezirk(p.x, p.z)) return false;
      for (let v = 0; v < 16; v++) {
        const w = zf() * 6.283, d = 16 + 50 * Math.sqrt(zf()), x = p.x + Math.sin(w) * d, z = p.z + Math.cos(w) * d; if (o.asphalt(x, z) || sicht(x, z) || !o.offen(x, z, 2.3)) continue; let voll = false; for (const c of o.leute) if (Math.abs(c.pos.x - x) < 5 && Math.abs(c.pos.z - z) < 5 && Math.abs(c.pos.y - p.y) < 6) { voll = true; break; } if (voll) continue;
        const r = zf(), art = r < .62 ? 'runde' : r < .82 ? 'bild' : 'solo', n = art === 'runde' ? 2 + Math.floor(zf() * 2.6) : art === 'bild' ? 2 + (zf() < .4 ? 1 : 0) : 1, L = []; if (fern.length < n) return false;
        for (let i = 0; i < n; i++) { const c = fern.shift()[1]; let a = zf() * .5 + i / n * 6.283, R = n === 2 ? .52 : .60 + .09 * n, bx = x + Math.sin(a) * R, bz = z + Math.cos(a) * R, blick = a + Math.PI; if (art === 'bild') { bx = x + (i ? (i - 1.5) * .62 * Math.cos(w) : Math.sin(w) * 2.5); bz = z + (i ? -(i - 1.5) * .62 * Math.sin(w) : Math.cos(w) * 2.5); blick = i ? w : w + Math.PI; } else if (art === 'solo') { bx = x; bz = z; blick = w + 3.14 * zf(); }
          o.stelle(c, bx, bz, blick); L.push(c); }
        const dauer = 35 + 60 * zf(); L.forEach((c, i) => { o.leben.beginne(c, art, { mit: L, nr: i, dauer: dauer + 3 * zf(), blick: c.facing, neu: 1 }); if (art === 'solo' && zf() < .6) o.leben.kaffee(c); }); G.zaehler.umgesetzt += n; G.zaehler[art] = (G.zaehler[art] || 0) + 1; return true;
      }
      return false;
    }
    G.fuehrt = function (c, w, dt, zeig) {
      if (!ARTEN[w.art]) return undefined; c.wG = c.wG || {}; c.wG.dirX = c.wG.dirZ = c.wG.speed = 0; c.ruhePose = 'idle'; c.poseT = 9; const g = wer(c), M = w.mit.filter((q) => q.vorhaben && q.vorhaben.mit === w.mit);
      if (w.t > w.dauer || w.mit.length > 1 && M.length < 2 || Math.hypot(P.pos.x - c.pos.x, P.pos.z - c.pos.z) > 105) { o.leben.weiter(c); return false; }
      c.facing += wickel(w.blick - c.facing) * (1 - Math.exp(-dt * 5));
      if (w.art === 'runde') { if (w.nr === 0 && (w.redeT = (w.redeT === undefined ? .5 : w.redeT) - dt) <= 0) { w.redeT = 1.8 + 2.6 * zf(); const s = M[Math.floor(zf() * M.length)], a = wer(s); a.rede = 1.2 + 1.3 * zf(); G.zaehler.gesten++; for (const q of M) { const h = wer(q); h.blick = q === s ? M[(M.indexOf(q) + 1) % M.length] : s; h.bT = 1.6 + zf(); } } }
      else if (w.art === 'bild') { const f = w.nr === 0; if (f) { const z = w.t % 13; if (z > 1 && z < 8.5) { zeig('foto'); w.handy = true; } else w.handy = false; } else { const z = (w.t + w.nr * 1.7) % 13; g.blick = w.mit[0]; g.bT = 1; if (z > 1.5 && z < 8) zeig(w.nr % 2 ? 'winken' : 'daumen'); } }
      return true;
    };

    /* Einen Verschwundenen (im Taxi weggefahren) irgendwo ausser Sicht wieder absetzen */
    G.woanders = function (c) { const n = platz(P.pos); if (n < 0) return false; o.setze(c, n, gegenueber(P.pos, n)); return true; };
    function platz(p) {
      const K = o.knoten(); if (!K || !K.length) return -1;
      for (let v = 0; v < 40; v++) { const i = Math.floor(zf() * K.length), n = K[i]; if (n.tot || n.art === 'ubahn' || n.insel !== o.insel()) continue; const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < 24 || d > 74 || v < 26 && Math.min(Math.abs(n.x - p.x), Math.abs(n.z - p.z)) > 15 || sicht(n.x, n.z)) continue; if (o.leute.some((c) => Math.abs(c.pos.x - n.x) < 2.5 && Math.abs(c.pos.z - n.z) < 2.5)) continue; return i; }
      return -1;
    }
    return G;
  };
})();
